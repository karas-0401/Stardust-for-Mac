#import <ScreenSaver/ScreenSaver.h>
#import <WebKit/WebKit.h>
#import <QuartzCore/QuartzCore.h>

static const double FPS = 30;
@class KarasStardustScene;

@interface KarasStardustView : ScreenSaverView
@property(nonatomic, strong) NSView *mirror;
@property(nonatomic) BOOL unavailable;
@end

// One fullscreen scene per host process. Settings previews never join it.
@interface KarasStardustScene : NSObject <WKNavigationDelegate>
- (void)attach:(KarasStardustView *)view;
- (void)detach:(KarasStardustView *)view;
@end

@implementation KarasStardustScene {
    NSHashTable<KarasStardustView *> *_views;
    WKWebView *_web;
    dispatch_source_t _timer;
    BOOL _loaded, _pending, _retried;
    NSUInteger _generation, _tier, _samples, _late, _early;
    CFTimeInterval _sentAt;
    id _nextImage;
}

- (instancetype)init {
    if ((self = [super init])) _views = [NSHashTable weakObjectsHashTable];
    return self;
}

- (void)attach:(KarasStardustView *)view {
    [_views addObject:view];
    if (!_web) [self openScene];
    else [self arrange];
}

- (void)detach:(KarasStardustView *)view {
    [_views removeObject:view];
    view.mirror.layer.contents = nil;
    view.mirror.hidden = YES;
    if (!_views.count) [self closeScene];
    else if (_web) [self arrange];
}

- (void)arrange {
    // Discard completions from the previous screen layout.
    _generation++;
    _pending = NO;
    _nextImage = nil;
    _tier = _samples = _late = _early = 0;
    KarasStardustView *host = (KarasStardustView *)_web.superview;
    if (!host || ![_views containsObject:host]) {
        host = _views.anyObject;
        [_web removeFromSuperview];
        [host addSubview:_web positioned:NSWindowBelow relativeTo:host.mirror];
    }
    _web.hidden = YES;
    if (_views.count > 1) {
        _web.autoresizingMask = NSViewNotSizable;
        [self sizeMirror];
    } else {
        _web.frame = host.bounds;
        _web.autoresizingMask = NSViewWidthSizable | NSViewHeightSizable;
    }
}

- (void)sizeMirror {
    // One 16:9 canvas. Its pixel budget is independent of the number of screens.
    CGFloat width = 1920 - _tier * 320;
    CGFloat scale = MAX(1, _web.window.backingScaleFactor);
    _web.frame = NSMakeRect(0, 0, width / scale, width * 9 / (16 * scale));
}

- (void)openScene {
    NSURL *url = [[NSBundle bundleForClass:self.class] URLForResource:@"scene" withExtension:@"html"];
    NSString *html = url ? [NSString stringWithContentsOfURL:url encoding:NSUTF8StringEncoding error:nil] : nil;
    if (!html) { [self fallback]; return; }
    WKWebViewConfiguration *config = [WKWebViewConfiguration new];
    config.websiteDataStore = WKWebsiteDataStore.nonPersistentDataStore;
    config.preferences.inactiveSchedulingPolicy = WKInactiveSchedulingPolicyNone;
    _web = [[WKWebView alloc] initWithFrame:_views.anyObject.bounds configuration:config];
    _web.underPageBackgroundColor = NSColor.blackColor;
    _web.navigationDelegate = self;
    [self arrange];
    [_web loadHTMLString:html baseURL:nil];
}

- (void)closeScene {
    if (_timer) { dispatch_source_cancel(_timer); _timer = nil; }
    _generation++;
    _nextImage = nil;
    _loaded = _pending = NO;
    _web.navigationDelegate = nil;
    [_web stopLoading];
    [_web evaluateJavaScript:@"window.stardust?.dispose()" completionHandler:nil];
    [_web removeFromSuperview];
    _web = nil;
}

- (void)dealloc {
    if (_timer) dispatch_source_cancel(_timer);
}

- (void)fallback {
    for (KarasStardustView *view in _views) {
        view.mirror.hidden = YES;
        view.mirror.layer.contents = nil;
        view.unavailable = YES;
        view.needsDisplay = YES;
    }
}

- (void)recover {
    [self closeScene];
    if (!_retried && _views.count) {
        _retried = YES;
        [self openScene];
    } else [self fallback];
}

- (void)webViewWebContentProcessDidTerminate:(WKWebView *)web {
    if (web == _web) [self recover];
}

- (void)webView:(WKWebView *)web didFailNavigation:(WKNavigation *)navigation withError:(NSError *)error {
    if (web == _web) [self recover];
}

- (void)webView:(WKWebView *)web didFailProvisionalNavigation:(WKNavigation *)navigation withError:(NSError *)error {
    if (web == _web) [self recover];
}

- (void)webView:(WKWebView *)web didFinishNavigation:(WKNavigation *)navigation {
    if (web != _web || _timer) return;
    _loaded = YES;
    // One periodic deadline for the group, independent of either screen's callbacks.
    _timer = dispatch_source_create(DISPATCH_SOURCE_TYPE_TIMER, 0, 0, dispatch_get_main_queue());
    __weak KarasStardustScene *owner = self;
    dispatch_source_set_event_handler(_timer, ^{ [owner tick]; });
    dispatch_source_set_timer(_timer, DISPATCH_TIME_NOW, NSEC_PER_SEC / FPS, NSEC_PER_MSEC);
    dispatch_resume(_timer);
}

- (void)recordCost {
    // Require sustained pressure before resizing. Leave more headroom for recovery.
    double cost = CACurrentMediaTime() - _sentAt;
    if (cost > .90 / FPS) _late++;
    if (cost < .55 / FPS) _early++; else _early = 0;
    if (++_samples < 60) return;
    NSUInteger old = _tier;
    if (_late >= 6 && _tier < 2) _tier++;
    else if (_early >= 600 && _tier) _tier--;
    if (_tier != old) { _early = 0; [self sizeMirror]; }
    _samples = _late = 0;
}

- (void)capture:(NSUInteger)generation {
    WKSnapshotConfiguration *config = [WKSnapshotConfiguration new];
    config.afterScreenUpdates = YES;
    __weak KarasStardustScene *owner = self;
    [_web takeSnapshotWithConfiguration:config completionHandler:^(NSImage *image, NSError *error) {
        KarasStardustScene *scene = owner;
        if (!scene || generation != scene->_generation) return;
        scene->_pending = NO;
        CGImageRef pixels = [image CGImageForProposedRect:NULL context:nil hints:nil];
        if (error || !pixels) { [scene recover]; return; }
        scene->_nextImage = (__bridge id)pixels;
        [scene recordCost];
    }];
}

- (void)tick {
    if (!_loaded || !_views.count) return;
    // Commit the completed frame to every output in the same transaction. A slow
    // frame repeats the previous image without queuing extra snapshots or JS calls.
    if (_nextImage) {
        [CATransaction begin];
        [CATransaction setDisableActions:YES];
        for (KarasStardustView *view in _views) {
            view.mirror.layer.contents = _nextImage;
            view.mirror.hidden = NO;
        }
        [CATransaction commit];
        _nextImage = nil;
    }
    if (_pending) return;
    _pending = YES;
    _sentAt = CACurrentMediaTime();
    NSUInteger generation = _generation;
    __weak KarasStardustScene *owner = self;
    [_web evaluateJavaScript:@"window.stardust.frame()" completionHandler:^(id result, NSError *error) {
        KarasStardustScene *scene = owner;
        if (!scene || generation != scene->_generation) return;
        if (error || [result integerValue] < 0) { [scene recover]; return; }
        if ([result integerValue] > 0) {
            if (scene->_views.count > 1) { [scene capture:generation]; return; }
            // No snapshot/copy overhead on a single display or preview.
            scene->_web.hidden = NO;
            NSView *mirror = scene->_views.anyObject.mirror;
            mirror.hidden = YES;
            mirror.layer.contents = nil;
        }
        scene->_pending = NO;
    }];
}
@end

static __weak KarasStardustScene *fullscreen;

@implementation KarasStardustView {
    KarasStardustScene *_scene;
    BOOL _sleeping;
    NSImage *_poster;
}

- (instancetype)initWithFrame:(NSRect)frame isPreview:(BOOL)preview {
    self = [super initWithFrame:frame isPreview:preview];
    if (self) {
        // The inherited timer only manages the host lifecycle. The scene owns drawing.
        self.animationTimeInterval = 1;
        _mirror = [[NSView alloc] initWithFrame:self.bounds];
        _mirror.autoresizingMask = NSViewWidthSizable | NSViewHeightSizable;
        // Host our own layer so AppKit drawing never replaces its contents.
        _mirror.layer = [CALayer layer];
        _mirror.wantsLayer = YES;
        _mirror.layer.contentsGravity = kCAGravityResizeAspectFill;
        _mirror.layer.masksToBounds = YES;
        _mirror.hidden = YES;
        [self addSubview:_mirror];
        NSNotificationCenter *center = NSWorkspace.sharedWorkspace.notificationCenter;
        [center addObserver:self selector:@selector(sleep:) name:NSWorkspaceScreensDidSleepNotification object:nil];
        [center addObserver:self selector:@selector(wake:) name:NSWorkspaceScreensDidWakeNotification object:nil];
        if (!preview) {
            [NSDistributedNotificationCenter.defaultCenter addObserver:self selector:@selector(dismiss:)
                name:@"com.apple.screensaver.willstop" object:nil
                suspensionBehavior:NSNotificationSuspensionBehaviorDeliverImmediately];
        }
    }
    return self;
}

- (void)dealloc {
    [NSWorkspace.sharedWorkspace.notificationCenter removeObserver:self];
    [NSDistributedNotificationCenter.defaultCenter removeObserver:self];
}

- (void)drawRect:(NSRect)rect {
    [super drawRect:rect];
    if (!_unavailable && !self.isPreview) return;
    if (!_poster) {
        NSURL *url = [[NSBundle bundleForClass:self.class] URLForResource:@"thumbnail" withExtension:@"tiff"];
        if (url) _poster = [[NSImage alloc] initWithContentsOfURL:url];
    }
    if (!_poster.isValid) return;
    NSRect b = self.bounds;
    CGFloat scale = MAX(b.size.width / _poster.size.width, b.size.height / _poster.size.height);
    CGFloat w = _poster.size.width * scale, h = _poster.size.height * scale;
    [_poster drawInRect:NSMakeRect(NSMidX(b)-w/2, NSMidY(b)-h/2, w, h)];
}

- (void)join {
    if (_scene || _sleeping) return;
    _unavailable = NO;
    _scene = self.isPreview ? nil : fullscreen;
    if (!_scene) {
        _scene = [KarasStardustScene new];
        if (!self.isPreview) fullscreen = _scene;
    }
    [_scene attach:self];
}

- (void)leave {
    [_scene detach:self];
    _scene = nil;
}

- (void)startAnimation {
    if (self.isAnimating) return;
    [super startAnimation];
    [self join];
}

- (void)sleep:(NSNotification *)note {
    _sleeping = YES;
    [self leave];
}

- (void)wake:(NSNotification *)note {
    _sleeping = NO;
    if (self.isAnimating) [self join];
}

- (void)viewDidMoveToWindow {
    [super viewDidMoveToWindow];
    if (!self.window) [self leave];
    else if (self.isAnimating) [self join];
}

- (void)dismiss:(NSNotification *)note {
    if (self.isAnimating) [self stopAnimation];
}

- (void)stopAnimation {
    if (self.isAnimating) [super stopAnimation];
    [self leave];
    _poster = nil;
}
@end
