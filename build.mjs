import { execFileSync } from 'node:child_process'
import { copyFileSync, mkdirSync, mkdtempSync, renameSync, writeFileSync, existsSync } from 'node:fs'
import { join } from 'node:path'
import { build } from 'vite'

process.chdir(import.meta.dirname)
const run = (file, ...args) => execFileSync(file, args, { stdio: 'inherit' })
run('./node_modules/.bin/tsc', '-p', '.')
run('plutil', '-lint', 'native/Info.plist')
const [{ output }] = await build({
  configFile: false, publicDir: false, logLevel: 'error',
  build: {
    write: false, target: 'safari17', minify: true,
    lib: { entry: 'src/scene.ts', name: 'Stardust', formats: ['iife'] },
  },
})
const [chunk] = output
if (output.length !== 1 || chunk.type !== 'chunk' || /AudioContext|fetch\(|<\/script/i.test(chunk.code)) {
  throw new Error('Expected one inline, audio-free scene')
}
const page = `<!doctype html><meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'">
<style>body{margin:0;background:black;overflow:hidden}canvas{display:block;width:100vw;height:100vh}</style>
<canvas></canvas><script>${chunk.code}</script>`

mkdirSync('out', { recursive: true })
const staging = mkdtempSync('out/.build-')
const folder = join(staging, 'Stardust for Mac')
const saver = join(folder, 'Stardust.saver')
const contents = join(saver, 'Contents')
const resources = join(contents, 'Resources')
mkdirSync(resources, { recursive: true })
mkdirSync(join(contents, 'MacOS'))
copyFileSync('native/Info.plist', join(contents, 'Info.plist'))
for (const name of ['LICENSE', 'NOTICE']) {
  copyFileSync(name, join(resources, name + '.txt'))
  copyFileSync(name, join(folder, name + '.txt'))
}
copyFileSync('INSTALL.txt', join(folder, 'INSTALL.txt'))
writeFileSync(join(resources, 'scene.html'), page)
run('sips', '-s', 'format', 'tiff', 'assets/poster.webp', '--out', join(resources, 'thumbnail.tiff'))
run('xcrun', 'clang', '-arch', 'arm64', '-mmacosx-version-min=14.0', '-fobjc-arc', '-Wall',
  '-O2', '-bundle', '-framework', 'Cocoa', '-framework', 'ScreenSaver', '-framework', 'WebKit', '-framework', 'QuartzCore',
  'native/ScreenSaver.m', '-o', join(contents, 'MacOS', 'Stardust'))
run('codesign', '--force', '--sign', '-', '--timestamp=none', saver)
run('codesign', '--verify', '--strict', '--verbose=2', saver)
run('ditto', '-c', '-k', '--keepParent', '--norsrc', folder, join(staging, 'Stardust-0.2.0.zip'))
const target = 'out/Stardust.saver'
if (existsSync(target)) renameSync(target, join(staging, 'previous.saver'))
renameSync(saver, target)
renameSync(join(staging, 'Stardust-0.2.0.zip'), 'out/Stardust-0.2.0.zip')
console.log(join(process.cwd(), target))
