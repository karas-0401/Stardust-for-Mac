// Load the actual signed bundle without installing it or changing macOS settings.
import AppKit
import ScreenSaver
import WebKit

@main
struct Smoke {
    @MainActor
    static func main() async throws {
        let app = NSApplication.shared
        app.setActivationPolicy(.prohibited)
        let bundle = Bundle(url: URL(fileURLWithPath: CommandLine.arguments[1]))!
        let type = bundle.principalClass as! ScreenSaverView.Type
        for preview in [true, false] {
            let size = preview ? NSSize(width: 320, height: 200) : NSSize(width: 1728, height: 1117)
            let frame = NSRect(origin: .zero, size: size)
            let window = NSWindow(contentRect: frame, styleMask: .borderless, backing: .buffered, defer: false)
            let view = type.init(frame: frame, isPreview: preview)!
            window.contentView = view
            func webView() -> WKWebView? { view.subviews.compactMap { $0 as? WKWebView }.first }
            func waitForScene(replacing previous: WKWebView? = nil) async throws -> WKWebView {
                for _ in 0..<240 {
                    if let web = webView(), web !== previous, !web.isHidden { return web }
                    try await Task.sleep(for: .milliseconds(50))
                }
                throw NSError(domain: "Stardust scene did not start", code: 1)
            }
            // Interrupt one initial load, then exercise two complete lifetimes.
            for pass in 0...2 {
                view.startAnimation()
                precondition(view.isAnimating && webView() != nil)
                if pass != 0 {
                    let web = try await waitForScene()
                    if pass == 2 {
                        window.setContentSize(preview ? NSSize(width: 400, height: 300) : NSSize(width: 768, height: 1024))
                        _ = try await web.evaluateJavaScript("Object.defineProperty(window, 'devicePixelRatio', { value: 1 }); true")
                    }
                    // Sample during the real native ticks before WebGL clears its drawing buffer.
                    _ = try await web.evaluateJavaScript("""
                        const original = stardust.frame, samples = [], c = document.querySelector('canvas')
                        const gl = c.getContext('webgl2')
                        let snapshot = ''
                        stardust.frame = () => {
                          const state = original()
                          if (state === 1) {
                            const pixels = new Uint8Array(4 * 128 * 64)
                            gl.readPixels((c.width-128)/2, (c.height-64)/2, 128, 64, gl.RGBA, gl.UNSIGNED_BYTE, pixels)
                            samples.push(pixels.reduce((s,v,i) => i%4 === 3 ? s : s+v, 0))
                            if (samples.length === 40) snapshot = c.toDataURL('image/png').split(',')[1]
                          }
                          return state
                        }
                        true
                        """)
                    try await Task.sleep(for: .seconds(2))
                    let info = try await web.evaluateJavaScript("""
                        [c.width,c.height,devicePixelRatio,samples.length,new Set(samples).size,
                         Math.max(...samples),gl.getError(),performance.getEntriesByType('resource').length]
                        """) as! [NSNumber]
                    print("preview=\(preview) pass=\(pass) [width,height,dpr,frames,distinct,brightest,glError,requests]", info)
                    precondition(info[3].intValue > 15 && info[4].intValue > 5 && info[5].intValue > 0)
                    precondition(info[6].intValue == 0 && info[7].intValue == 0)
                    if pass == 2 {
                        precondition(info[0].intValue == (preview ? 400 : 768) && info[1].intValue == (preview ? 300 : 1024))
                    }
                    let png = try await web.evaluateJavaScript("snapshot") as! String
                    if !png.isEmpty {
                        let destination = bundle.bundleURL.deletingLastPathComponent()
                            .appendingPathComponent("sample-\(preview)-\(pass).png")
                        try Data(base64Encoded: png)!.write(to: destination)
                    }
                    if pass == 1 {
                        let center = NSWorkspace.shared.notificationCenter
                        center.post(name: NSWorkspace.screensDidSleepNotification, object: nil)
                        precondition(webView() == nil)
                        center.post(name: NSWorkspace.screensDidWakeNotification, object: nil)
                        let fresh = try await waitForScene()
                        precondition(fresh !== web)
                    } else {
                        _ = try await web.evaluateJavaScript("gl.getExtension('WEBGL_lose_context').loseContext(); true")
                        _ = try await waitForScene(replacing: web)
                    }
                }
                view.stopAnimation()
                precondition(!view.isAnimating && webView() == nil)
            }
            window.contentView = nil
        }
        try await dual(type)
        print("PASS")
    }

    @MainActor
    static func dual(_ type: ScreenSaverView.Type) async throws {
        let screens = NSScreen.screens
        let sizes = [NSSize(width: 1800, height: 1169), NSSize(width: 2560, height: 1440)]
        let windows = sizes.enumerated().map { i, size in
            NSWindow(contentRect: NSRect(origin: .zero, size: size), styleMask: .borderless,
                     backing: .buffered, defer: false, screen: screens[i % screens.count])
        }
        let views = windows.map { window -> ScreenSaverView in
            let view = type.init(frame: window.contentView!.bounds, isPreview: false)!
            window.contentView = view
            return view
        }
        func webViews() -> [WKWebView] { views.flatMap { $0.subviews.compactMap { $0 as? WKWebView } } }
        func mirror(_ index: Int) -> CALayer? {
            views[index].subviews.first { !($0 is WKWebView) && !$0.isHidden }?.layer
        }
        func sample(_ seconds: Double) async throws {
            let start = CACurrentMediaTime()
            var last: CGImage?
            var ticks: [Double] = []
            var hashes = Set<Int>()
            var captured: CGImage?
            while CACurrentMediaTime() - start < seconds {
                if let a = mirror(0)?.contents, let b = mirror(1)?.contents {
                    precondition(a as AnyObject === b as AnyObject)
                    let pixels = a as! CGImage
                    if pixels !== last {
                        ticks.append(CACurrentMediaTime())
                        last = pixels
                        if ticks.count == 37 { captured = pixels }
                        let bytes = pixels.dataProvider!.data!
                        let p = CFDataGetBytePtr(bytes)!
                        var sum = 0
                        for i in stride(from: 0, to: CFDataGetLength(bytes)-4, by: 992) {
                            sum = sum &* 31 &+ Int(p[i]) &+ Int(p[i+1]) &+ Int(p[i+2])
                        }
                        hashes.insert(sum)
                    }
                }
                try await Task.sleep(for: .milliseconds(2))
            }
            print("dual samples", ticks.count, "hashes",hashes.count,"size",last?.width ?? 0,last?.height ?? 0,"webviews",webViews().count)
            if ticks.count > 2 {
                let dt = zip(ticks.dropFirst(),ticks).map { ($0 - $1) * 1000 }.sorted()
                print("fps",Double(dt.count)/(ticks.last!-ticks.first!),"ms p50/p95/max",dt[dt.count/2],dt[dt.count*95/100],dt.last!)
            }
            fflush(stdout)
            precondition(ticks.count > 20 && hashes.count > ticks.count * 9 / 10 && webViews().count == 1)
            if let pixels = captured {
                // PNG encoding on the main thread would stall the frame timer.
                let png = NSBitmapImageRep(cgImage: pixels).representation(using: .png, properties: [:])!
                try png.write(to: URL(fileURLWithPath:CommandLine.arguments[1]).deletingLastPathComponent().appendingPathComponent("shared.png"))
            }
        }
        views[0].startAnimation()
        try await Task.sleep(for: .milliseconds(600))
        views[1].startAnimation()
        try await sample(6)
        views[0].stopAnimation()
        try await Task.sleep(for: .milliseconds(500))
        precondition(webViews().count == 1 && webViews()[0].superview === views[1] && !webViews()[0].isHidden)
        views[0].startAnimation()
        try await sample(3)
        let center = NSWorkspace.shared.notificationCenter
        center.post(name: NSWorkspace.screensDidSleepNotification, object: nil)
        precondition(webViews().isEmpty)
        center.post(name: NSWorkspace.screensDidWakeNotification, object: nil)
        try await sample(4)
        let original = webViews()[0]
        _ = try await original.evaluateJavaScript("document.querySelector('canvas').getContext('webgl2').getExtension('WEBGL_lose_context').loseContext(); true")
        try await Task.sleep(for: .seconds(1))
        precondition(webViews().first !== original)
        try await sample(4)
        // Force a missed budget only in this test, and verify both displays
        // stay on the same frame when the shared canvas drops a resolution tier.
        _ = try await webViews()[0].evaluateJavaScript("""
            const draw = stardust.frame
            stardust.frame = () => {
                const start = performance.now()
                const result = draw()
                while (performance.now() - start < 33) {}
                return result
            }
            true
            """)
        for _ in 0..<120 {
            try await Task.sleep(for: .milliseconds(75))
            if let pixels = mirror(0)?.contents, (pixels as! CGImage).width < 1920 { break }
        }
        let reduced = mirror(0)!.contents as! CGImage
        print("under load", reduced.width, reduced.height)
        precondition(reduced.width < 1920 && reduced === mirror(1)?.contents as AnyObject?)
        for view in views { view.stopAnimation() }
        precondition(webViews().isEmpty && mirror(0) == nil && mirror(1) == nil)
    }
}
