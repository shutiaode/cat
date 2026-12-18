import AppKit
import WebKit
import Carbon

let args = CommandLine.arguments
if args.contains("--self-test") || args.contains("--test") {
    inputSelfTest()
    precondition(PetAppearance(saved:nil) == .standard)
    precondition(PetAppearance(saved:"unknown") == .standard)
    precondition(PetAppearance.allCases.map(\.rawValue) == ["default", "cartoon", "photo"])
    precondition(PetAppearance.allCases.map(\.title) == ["默认薯条", "蓬松薯条", "真实薯条"])
    for selection in PetAppearance.allCases {
        precondition(PetAppearance(saved:selection.rawValue) == selection)
    }
    precondition(PetAppearance.photo.contains(160, 112))
    precondition(PetAppearance.standard.contains(249, 193))
    precondition(PetAppearance.cartoon.contains(249, 193))
    precondition(PetAppearance.cartoon.contains(57, 272))
    precondition(!PetAppearance.cartoon.contains(41, 103))
    precondition(!PetAppearance.photo.contains(249, 193))
    print("PASS: appearance defaults, restored choice and desktop hit regions")
    if args.contains("--test") {
        let available = StrikeCounter.read() != 0
        print("System aggregate present: \(available), input paused: \(IsSecureEventInputEnabled())")
    }
    exit(0)
}

enum PetAppearance: String, CaseIterable {
    case standard = "default", cartoon, photo
    static let preference = "petAppearanceV5"
    init(saved: String?) { self = saved.flatMap(Self.init(rawValue:)) ?? .standard }
    var title: String {
        switch self {
        case .standard: return "默认薯条"
        case .cartoon: return "蓬松薯条"
        case .photo: return "真实薯条"
        }
    }

    // The pointer uses the 320 × 320 canvas, with y increasing downwards.
    // Keep a few points of slack around the ears and swaying shoulders.
    func contains(_ x: CGFloat, _ y: CGFloat) -> Bool {
        let dx = abs(x - 160)
        let head = (18...169).contains(y) && dx <= (y < 61 ? 79 : 89)
        let chest = (142...237).contains(y) && dx <= 82
        let tail = self != .photo && (224...286).contains(x) && (132...237).contains(y)
        let keyboard = (204...314).contains(y) && dx <= 128
        return head || chest || tail || keyboard
    }
}

final class PetPanel: NSPanel {
    override var canBecomeKey: Bool { false }
    override var canBecomeMain: Bool { false }
}

final class GestureSurface: NSView {
    weak var host: Host?
    private var start: NSPoint?
    private var origin = NSPoint.zero
    private(set) var dragging = false
    override func acceptsFirstMouse(for event: NSEvent?) -> Bool { true }
    override func mouseDown(with event: NSEvent) {
        if event.modifierFlags.contains(.control) { rightMouseDown(with: event); return }
        start = NSEvent.mouseLocation
        origin = window?.frame.origin ?? .zero
        dragging = false
    }
    override func mouseDragged(with event: NSEvent) {
        guard let start else { return }
        let mouse = NSEvent.mouseLocation
        let dx = mouse.x - start.x, dy = mouse.y - start.y
        guard dragging || hypot(dx,dy) >= 3 else { return }
        dragging = true
        window?.setFrameOrigin(NSPoint(x: origin.x + dx, y: origin.y + dy))
    }
    override func mouseUp(with event: NSEvent) {
        guard start != nil else { return }
        start = nil
        if dragging { host?.savePlacement() } else { host?.pet() }
        dragging = false
    }
    override func rightMouseDown(with event: NSEvent) {
        if let menu = host?.petMenu { NSMenu.popUpContextMenu(menu, with: event, for: self) }
    }
}

final class Host: NSObject, NSApplicationDelegate, WKNavigationDelegate, NSMenuDelegate {
    let petMenu = NSMenu()
    let panel = PetPanel(contentRect: .zero, styleMask: [.borderless, .nonactivatingPanel],
                         backing: .buffered, defer: false)
    let surface = GestureSurface()
    let defaults = UserDefaults.standard
    let sizes = [190, 240, 290, 360, 440]
    var item: NSStatusItem!
    var web: WKWebView!
    var counter = StrikeCounter()
    var reconciler = KeyReconciliation()
    var monitor: Any?
    var tickTimer: Timer?
    var lastPoint = NSPoint(x: -99999, y: -99999)
    var isReady = false
    var canUsePosition = false
    var bootToken = 0
    var verifyURL: URL?
    var appearance: PetAppearance {
        PetAppearance(saved: defaults.string(forKey: PetAppearance.preference))
    }
    var side: CGFloat { panel.frame.width }
    var primary: NSScreen { NSScreen.screens.first ?? NSScreen.main! }

    func applicationDidFinishLaunching(_ notification: Notification) {
        if let i = args.firstIndex(of: "--verify"), i+1 < args.count, args[i+1].hasPrefix("/") {
            verifyURL = URL(fileURLWithPath: args[i+1])
        }
        let savedWidth = defaults.integer(forKey: "size")
        let size = CGFloat(sizes.contains(savedWidth) ? savedWidth : 290)
        panel.title = "薯条敲键盘"
        panel.isReleasedWhenClosed = false
        panel.hasShadow = false
        panel.backgroundColor = .clear
        panel.isOpaque = false
        panel.level = .floating
        panel.hidesOnDeactivate = false
        panel.isFloatingPanel = true
        panel.becomesKeyOnlyIfNeeded = true
        panel.collectionBehavior = [.canJoinAllSpaces, .fullScreenAuxiliary, .stationary, .ignoresCycle]
        panel.animationBehavior = .none
        panel.setFrame(NSRect(x: 0, y: 0, width: size, height: size), display: false)
        if let saved = defaults.string(forKey: "origin") {
            panel.setFrameOrigin(NSPointFromString(saved))
            constrainPlacement()
        } else { moveHome() }

        let content = NSView(frame: NSRect(origin: .zero, size: panel.frame.size))
        let configuration = WKWebViewConfiguration()
        configuration.websiteDataStore = .nonPersistent()
        configuration.mediaTypesRequiringUserActionForPlayback = .all
        web = WKWebView(frame: content.bounds, configuration: configuration)
        web.navigationDelegate = self
        web.setValue(false, forKey: "drawsBackground")
        web.underPageBackgroundColor = .clear
        web.autoresizingMask = [.width,.height]
        content.addSubview(web)
        surface.frame = content.bounds
        surface.host = self
        surface.autoresizingMask = [.width,.height]
        content.addSubview(surface)
        panel.contentView = content

        item = NSStatusBar.system.statusItem(withLength: NSStatusItem.squareLength)
        let symbol = NSImage(systemSymbolName: "cat.fill", accessibilityDescription: panel.title)
            ?? NSImage(systemSymbolName: "pawprint.fill", accessibilityDescription: panel.title)
        item.button?.image = symbol
        item.button?.toolTip = panel.title
        petMenu.delegate = self
        item.menu = petMenu
        refreshMonitor()
        panel.orderFrontRegardless()
        loadPage()
        let timer = Timer(timeInterval: 1/40.0, repeats: true) { [weak self] _ in self?.tick() }
        timer.tolerance = 0.003
        RunLoop.main.add(timer, forMode: .common)
        tickTimer = timer
        NotificationCenter.default.addObserver(self, selector: #selector(constrainPlacement),
            name: NSApplication.didChangeScreenParametersNotification, object: nil)
    }

    func loadPage() {
        bootToken += 1
        isReady = false
        canUsePosition = false
        lastPoint.x = -99999
        let token = bootToken
        guard let url = Bundle.main.url(forResource:"index", withExtension:"html"),
              var html = try? String(contentsOf: url, encoding: .utf8) else {
            writeVerification(["ready":false,"reason":"index missing"])
            NSApp.terminate(nil)
            return
        }
        let policy = """
        <meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline' data: blob:; style-src 'unsafe-inline' data:; img-src data: blob:; media-src data: blob:; font-src data:; worker-src blob:; connect-src data: blob:; base-uri 'none'; form-action 'none'">
        """
        if let h = html.range(of: #"<head(?:\s[^>]*)?>"#, options: [.regularExpression, .caseInsensitive])
            ?? html.range(of: #"<html(?:\s[^>]*)?>"#, options: [.regularExpression, .caseInsensitive]) {
            html.insert(contentsOf: policy, at: h.upperBound)
        } else { html = policy + html }
        web.loadHTMLString(html, baseURL:nil)
        if verifyURL != nil {
            DispatchQueue.main.asyncAfter(deadline: .now()+15) { [weak self] in
                guard let self, self.bootToken == token, self.verifyURL != nil else { return }
                self.writeVerification(["ready":self.isReady, "reason":"startup timeout"])
            }
        }
    }
    func webView(_ webView: WKWebView, decidePolicyFor action: WKNavigationAction,
                 decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        decisionHandler(action.request.url?.scheme == "about" ? .allow : .cancel)
    }
    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) { loadPage() }
    func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
        checkReady(token: bootToken, attempts: 75)
    }
    func checkReady(token: Int, attempts: Int) {
        guard !isReady, bootToken == token else { return }
        let expected = appearance
        let script = """
        (()=>{const c=window.shutiao; if(!c||!['tap','look','pet','style','status'].every(k=>typeof c[k]==='function'))return 0;
        const state=c.status(); if(!state?.ready)return 0;
        if(state.style!=='\(expected.rawValue)')c.style('\(expected.rawValue)');
        if(c.status().style!=='\(expected.rawValue)')return 0;
        return typeof c.key==='function'?2:1})()
        """
        web.evaluateJavaScript(script) { [weak self] value, error in
            guard let self, !self.isReady, token == self.bootToken else { return }
            guard let state = value as? Int, state > 0, expected == self.appearance else {
                if attempts > 0 {
                    DispatchQueue.main.asyncAfter(deadline: .now()+0.12) {
                        self.checkReady(token: token, attempts: attempts-1)
                    }
                } else {
                    self.writeVerification(["ready":false,"reason":error?.localizedDescription ?? "bridge unavailable"])
                }
                return
            }
            self.isReady = true
            self.canUsePosition = state == 2
            self.refreshMonitor()
            self.demo()
            if self.verifyURL != nil {
                DispatchQueue.main.asyncAfter(deadline: .now()+2.7) {
                    guard token == self.bootToken else { return }
                    self.web.evaluateJavaScript("JSON.stringify(window.shutiao.status?.() ?? {})") { value,err in
                        var info: [String:Any] = [
                            "ready": self.isReady, "windowID": self.panel.windowNumber,
                            "frame": NSStringFromRect(self.panel.frame), "visible": self.panel.isVisible,
                            "aggregateAvailable": StrikeCounter.read() > 0, "demo": true,
                            "keyPositionEnabled": self.monitor != nil, "pid": ProcessInfo.processInfo.processIdentifier
                        ]
                        if let text = value as? String, let object = try? JSONSerialization.jsonObject(with: Data(text.utf8)) as? [String:Any] {
                            info["status"] = object
                            info["styleVerified"] = object["style"] as? String == self.appearance.rawValue
                        } else { info["reason"] = err?.localizedDescription ?? "invalid status" }
                        self.writeVerification(info)
                    }
                }
            }
        }
    }

    func writeVerification(_ report: [String:Any]) {
        guard let file = verifyURL else { return }
        verifyURL = nil
        do {
            let data = try JSONSerialization.data(withJSONObject: report, options:[.prettyPrinted,.sortedKeys])
            try data.write(to:file, options:.atomic)
        } catch { NSLog("Unable to write self-test report: %@", error.localizedDescription) }
    }

    func call(_ function: String) {
        guard isReady else { return }
        web.evaluateJavaScript("window.shutiao?.\(function)", completionHandler:nil)
    }
    func tick() {
        guard isReady, panel.isVisible else { return }
        let secure = IsSecureEventInputEnabled()
        let count = counter.sample(StrikeCounter.read(), paused:secure)
        if monitor == nil {
            if count > 0 { call("tap(\(count))") }
        } else if secure {
            reconciler = KeyReconciliation()
        } else {
            let unhandled = reconciler.fallback(count:count, now:ProcessInfo.processInfo.systemUptime)
            if unhandled > 0 { call("tap(\(unhandled))") }
        }
        let mouse = NSEvent.mouseLocation
        guard mouse != lastPoint else { return }
        lastPoint = mouse
        let p = panel.frame
        let x = (mouse.x - p.midX) / side, y = (p.midY - mouse.y) / side
        if !surface.dragging {
            let inside = appearance.contains((x+0.5)*320, (y+0.5)*320)
            if panel.ignoresMouseEvents == inside { panel.ignoresMouseEvents = !inside }
        }
        func gaze(_ delta: CGFloat) -> CGFloat { max(-1,min(1,delta * 1.4)) }
        call("look(\(gaze(x)),\(gaze(y)))")
    }

    func refreshMonitor() {
        if let monitor { NSEvent.removeMonitor(monitor); self.monitor = nil }
        counter = StrikeCounter()
        reconciler = KeyReconciliation()
        guard canUsePosition, defaults.bool(forKey: "physicalMode"), CGPreflightListenEventAccess() else { return }
        monitor = NSEvent.addGlobalMonitorForEvents(matching: .keyDown) { [weak self] event in
            guard let self, self.panel.isVisible, self.isReady, !event.isARepeat,
                  !IsSecureEventInputEnabled(), CGPreflightListenEventAccess(),
                  self.reconciler.physical(now:ProcessInfo.processInfo.systemUptime,eventTime:event.timestamp)
            else { return }
            self.call("key(\(event.keyCode))")
        }
    }

    @objc func togglePhysical() {
        if monitor != nil {
            defaults.set(false, forKey:"physicalMode")
        } else {
            // Never ask on launch. Only the user's own menu selection may prompt.
            let granted = CGPreflightListenEventAccess() || CGRequestListenEventAccess()
            defaults.set(granted, forKey:"physicalMode")
        }
        refreshMonitor()
    }
    @objc func pet() { call("pet()") }
    @objc func chooseAppearance(_ sender: NSMenuItem) {
        guard let value = sender.representedObject as? String,
              let selected = PetAppearance(rawValue: value), selected != appearance else { return }
        defaults.set(selected.rawValue, forKey: PetAppearance.preference)
        lastPoint.x = -99999
        call("style('\(selected.rawValue)')")
    }
    @objc func demo() {
        if !panel.isVisible { toggleVisibility() }
        let token = bootToken
        for delay in [0.18,0.35,0.54,0.81,0.94,1.07,1.22,1.63] {
            DispatchQueue.main.asyncAfter(deadline:.now()+delay) { [weak self] in
                guard let self, self.panel.isVisible, self.bootToken == token else { return }
                self.call("tap(1)")
            }
        }
    }
    @objc func toggleVisibility() {
        if panel.isVisible { panel.orderOut(nil) }
        else { panel.orderFrontRegardless(); lastPoint.x = -99999 }
        counter = StrikeCounter()
        reconciler = KeyReconciliation()
    }
    func savePlacement() {
        defaults.set(NSStringFromPoint(panel.frame.origin), forKey:"origin")
        defaults.set(Int(side), forKey:"size")
        lastPoint.x = -99999
    }
    @objc func moveHome() {
        let area = primary.visibleFrame
        panel.setFrameOrigin(NSPoint(x:area.maxX-side-18,y:area.minY+12))
        savePlacement()
    }
    @objc func constrainPlacement() {
        let visible = NSScreen.screens.contains { screen in
            let overlap = screen.visibleFrame.intersection(panel.frame)
            return overlap.width > side * 0.5 && overlap.height > side * 0.5
        }
        if !visible { moveHome() }
    }
    @objc func resize(_ sender: NSMenuItem) {
        let newSize = CGFloat(sender.tag)
        let screen = (panel.screen ?? primary).visibleFrame
        let origin = NSPoint(x:max(screen.minX,min(screen.maxX-newSize,panel.frame.midX-newSize*0.5)),
                             y:max(screen.minY,min(screen.maxY-newSize,panel.frame.minY)))
        panel.setFrame(NSRect(origin:origin,size:NSSize(width:newSize,height:newSize)),display:true)
        savePlacement()
    }

    func menuNeedsUpdate(_ menu: NSMenu) {
        menu.removeAllItems()
        @discardableResult func add(_ name: String, _ target: Selector) -> NSMenuItem {
            let entry = menu.addItem(withTitle:name,action:target,keyEquivalent:"")
            entry.target = self
            return entry
        }
        add("试敲几下", #selector(demo))
        add("摸摸薯条", #selector(pet))
        menu.addItem(.separator())
        for selection in PetAppearance.allCases {
            let entry = add(selection.title, #selector(chooseAppearance(_:)))
            entry.representedObject = selection.rawValue
            entry.state = selection == appearance ? .on : .off
        }
        menu.addItem(.separator())
        if canUsePosition {
            let exact = add("跟随实际键位", #selector(togglePhysical))
            exact.state = monitor == nil ? .off : .on
            exact.toolTip = "需要输入监控权限。仅使用物理键码驱动动画，关闭后只用系统键击次数。"
        }
        let sub = NSMenu()
        for width in sizes {
            let title = width == 290 ? "290 pt（默认）" : "\(width) pt"
            let entry = sub.addItem(withTitle:title,action:#selector(resize(_:)),keyEquivalent:"")
            entry.target = self
            entry.tag = width
            if Int(side) == width { entry.state = .on }
        }
        menu.addItem(withTitle:"挂件大小",action:nil,keyEquivalent:"").submenu = sub
        add("移回主屏右下角", #selector(moveHome))
        add(panel.isVisible ? "暂时隐藏" : "显示薯条", #selector(toggleVisibility))
        menu.addItem(.separator())
        add("退出薯条敲键盘", #selector(quit))
    }
    @objc func quit() { NSApp.terminate(nil) }
    func applicationShouldHandleReopen(_ sender: NSApplication, hasVisibleWindows flag: Bool) -> Bool {
        if !panel.isVisible { toggleVisibility() }
        constrainPlacement()
        demo()
        return false
    }
    func applicationWillTerminate(_ notification: Notification) {
        tickTimer?.invalidate()
        if let monitor { NSEvent.removeMonitor(monitor) }
    }
}

let app = NSApplication.shared
app.setActivationPolicy(.accessory)
let host = Host()
app.delegate = host
app.run()
