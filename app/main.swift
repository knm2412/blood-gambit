// Blood Gambit as a Mac app: one window around the packed game, with its own mouse capture.
import AppKit
import WebKit

let args = CommandLine.arguments, testing = args.contains("--test") // --test runs with an invisible window
final class GameWindow: NSWindow { override var canBecomeKey: Bool { true }; override var canBecomeMain: Bool { true } }

final class App: NSObject, NSApplicationDelegate, NSWindowDelegate, WKScriptMessageHandler, WKNavigationDelegate, WKUIDelegate {
    var win: NSWindow!, web: WKWebView!, held = false, dx = 0.0, dy = 0.0, sending = false
    static let bridge = """
    (() => { let el = null; const post = m => webkit.messageHandlers.app.postMessage(m), tell = () => document.dispatchEvent(new Event('pointerlockchange'));
      Object.defineProperty(document, 'pointerLockElement', { get: () => el, configurable: true });
      Element.prototype.requestPointerLock = function () { if (el !== this) { el = this; post('hold'); tell(); } return Promise.resolve(); };
      document.exitPointerLock = () => { if (el) { el = null; post('free'); tell(); } };
      window.__free = () => { if (el) { el = null; tell(); } };
      window.__move = (x, y) => { if (!el) return; const e = new MouseEvent('mousemove', { bubbles: true }); Object.defineProperty(e, 'movementX', { value: x }); Object.defineProperty(e, 'movementY', { value: y }); document.dispatchEvent(e); };
      addEventListener('keydown', e => { if (e.target.tagName !== 'INPUT' && !e.metaKey && !e.ctrlKey && !['Enter', 'Tab'].includes(e.key) && !(e.code === 'Space' && e.target.tagName === 'BUTTON')) e.preventDefault(); });
      addEventListener('error', e => post('error ' + e.message)); addEventListener('unhandledrejection', e => post('error ' + e.reason)); })();
    """
    func applicationDidFinishLaunching(_ n: Notification) {
        menus(); let c = WKWebViewConfiguration(); c.mediaTypesRequiringUserActionForPlayback = []; c.userContentController.add(self, name: "app")
        c.userContentController.addUserScript(WKUserScript(source: Self.bridge, injectionTime: .atDocumentStart, forMainFrameOnly: true))
        let area = NSScreen.main?.visibleFrame ?? NSRect(x: 0, y: 0, width: 1280, height: 800), w = testing ? 1000 : min(area.width * 0.92, 1600), h = testing ? 640 : min(area.height * 0.92, w * 0.64)
        win = GameWindow(contentRect: NSRect(x: 0, y: 0, width: w, height: h), styleMask: [.titled, .closable, .miniaturizable, .resizable], backing: .buffered, defer: false)
        win.title = "Blood Gambit"; win.titlebarAppearsTransparent = true; win.appearance = NSAppearance(named: .darkAqua); win.backgroundColor = NSColor(red: 0.05, green: 0.043, blue: 0.063, alpha: 1); win.minSize = NSSize(width: 760, height: 480); win.collectionBehavior = [.fullScreenPrimary]; win.isReleasedWhenClosed = false; win.delegate = self; win.center()
        web = WKWebView(frame: win.contentView!.bounds, configuration: c); web.autoresizingMask = [.width, .height]; web.navigationDelegate = self; web.uiDelegate = self; web.underPageBackgroundColor = win.backgroundColor; win.contentView!.addSubview(web)
        guard let u = Bundle.main.url(forResource: "game", withExtension: "html"), let s = try? String(contentsOf: u, encoding: .utf8) else { NSApp.terminate(nil); return }
        web.loadHTMLString(s, baseURL: URL(string: "https://bloodgambit.localhost/" + (testing ? "?q=4" : ""))!)
        if testing { win.alphaValue = 0; win.ignoresMouseEvents = true; win.orderFrontRegardless(); return }
        win.makeKeyAndOrderFront(nil); win.makeFirstResponder(web); NSApp.activate(ignoringOtherApps: true)
        NSEvent.addLocalMonitorForEvents(matching: [.mouseMoved, .leftMouseDragged, .rightMouseDragged, .otherMouseDragged, .keyDown]) { [weak self] e in
            guard let self, self.held else { return e }
            if e.type == .keyDown { if e.keyCode == 53 { self.free(); return nil }; return e }
            self.moved(Double(e.deltaX), Double(e.deltaY)); return nil
        }
    }
    /// Trackpad movement goes to the game together, never faster than it can take it.
    func moved(_ x: Double, _ y: Double) { dx += x; dy += y; if !sending { flush() } }
    func flush() { if dx == 0 && dy == 0 { return }; sending = true; let x = dx, y = dy; dx = 0; dy = 0; web.evaluateJavaScript("__move(\(x),\(y));0") { [weak self] _, _ in self?.sending = false; self?.flush() } }
    func hold() {
        guard !held, testing || (win.isKeyWindow && NSApp.isActive) else { if !held { web.evaluateJavaScript("__free();0") }; return }; held = true; dx = 0; dy = 0; if testing { return }
        let f = win.frame, top = NSScreen.screens.first?.frame.maxY ?? 0; CGWarpMouseCursorPosition(CGPoint(x: f.midX, y: top - f.midY)); CGAssociateMouseAndMouseCursorPosition(0); NSCursor.hide() // in the middle, so clicks land on the game
    }
    func free() { guard held else { return }; held = false; if !testing { CGAssociateMouseAndMouseCursorPosition(1); NSCursor.unhide() }; web.evaluateJavaScript("__free();0") }
    func userContentController(_ c: WKUserContentController, didReceive m: WKScriptMessage) { guard let s = m.body as? String else { return }; if s == "hold" { hold() } else if s == "free" { free() } else { print(s) } }
    func windowDidResignKey(_ n: Notification) { free() }
    func applicationDidResignActive(_ n: Notification) { free() }
    func applicationShouldTerminateAfterLastWindowClosed(_ a: NSApplication) -> Bool { true }
    var leaving = false
    func applicationShouldTerminate(_ a: NSApplication) -> NSApplication.TerminateReply { // tell the other player first
        if leaving || web == nil { return .terminateNow }; leaving = true; free(); web.evaluateJavaScript("window.G&&G.link&&G.link.close();0"); DispatchQueue.main.asyncAfter(deadline: .now() + 0.35) { a.reply(toApplicationShouldTerminate: true) }; return .terminateLater
    }
    func webViewWebContentProcessDidTerminate(_ w: WKWebView) { free(); print("error page stopped"); w.reload() }
    func menus() {
        let bar = NSMenu(); func add(_ t: String, _ l: [(String, Selector?, String, NSEvent.ModifierFlags)]) { let i = NSMenuItem(), m = NSMenu(title: t); for (n, s, k, f) in l { if n == "-" { m.addItem(.separator()) } else { let q = NSMenuItem(title: n, action: s, keyEquivalent: k); q.keyEquivalentModifierMask = f; m.addItem(q) } }; i.submenu = m; bar.addItem(i) }
        add("Blood Gambit", [("About Blood Gambit", #selector(NSApplication.orderFrontStandardAboutPanel(_:)), "", []), ("-", nil, "", []), ("Hide Blood Gambit", #selector(NSApplication.hide(_:)), "h", .command), ("Quit Blood Gambit", #selector(NSApplication.terminate(_:)), "q", .command)])
        add("Edit", [("Copy", #selector(NSText.copy(_:)), "c", .command), ("Paste", #selector(NSText.paste(_:)), "v", .command), ("Select All", #selector(NSText.selectAll(_:)), "a", .command)])
        add("Window", [("Full Screen", #selector(NSWindow.toggleFullScreen(_:)), "f", [.command, .control]), ("Minimize", #selector(NSWindow.performMiniaturize(_:)), "m", .command), ("Close", #selector(NSWindow.performClose(_:)), "w", .command)]); NSApp.mainMenu = bar
    }
    // ---- test steps: js:CODE  wait:SECONDS  move:X,Y  shot:FILE ----
    func webView(_ w: WKWebView, didFinish n: WKNavigation!) { if testing { Task { @MainActor in await steps() } } }
    @MainActor func steps() async {
        for _ in 0..<60 { if let ok = try? await web.evaluateJavaScript("!!window.G") as? Bool, ok { break }; try? await Task.sleep(nanoseconds: 250_000_000) }
        for a in args.dropFirst(2) { let p = a.split(separator: ":", maxSplits: 1).map(String.init); guard p.count == 2 else { continue }
            switch p[0] {
            case "wait": try? await Task.sleep(nanoseconds: UInt64((Double(p[1]) ?? 0) * 1e9))
            case "js": do { print(">", try await web.callAsyncJavaScript("return await (\(p[1]))", contentWorld: .page) ?? "nil") } catch { print("JS ERROR", error) }
            case "move": let v = p[1].split(separator: ",").compactMap { Double($0) }; moved(v[0], v[1])
            case "shot": if let i = try? await web.takeSnapshot(configuration: nil), let t = i.tiffRepresentation, let b = NSBitmapImageRep(data: t)?.representation(using: .jpeg, properties: [.compressionFactor: 0.85]) { try? b.write(to: URL(fileURLWithPath: p[1])) }
            default: break } }
        exit(0)
    }
}
setvbuf(stdout, nil, _IOLBF, 0)
let app = NSApplication.shared, me = App(); app.setActivationPolicy(testing ? .accessory : .regular); app.delegate = me; app.run()
