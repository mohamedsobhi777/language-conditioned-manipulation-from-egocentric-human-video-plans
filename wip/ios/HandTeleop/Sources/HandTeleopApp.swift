import ARKit
import SwiftUI
import WebKit

@main
struct HandTeleopApp: App {
    var body: some Scene {
        WindowGroup { ContentView() }
    }
}

struct ContentView: View {
    @StateObject private var tracker = HandTracker()
    @AppStorage("host") private var host = "100.80.225.58"
    @AppStorage("port") private var port = "9876"
    @AppStorage("simURL") private var simURL = "http://100.80.225.58:8080/view"
    @State private var showSim = false

    var body: some View {
        ZStack(alignment: .topLeading) {
            ARPreview(session: tracker.session)
                .overlay(SkeletonOverlay(hands: tracker.hands, session: tracker.session))
                .ignoresSafeArea()
            if showSim, let url = URL(string: simURL) {
                WebView(url: url).ignoresSafeArea()
            }
            controls
        }
        .onAppear { UIApplication.shared.isIdleTimerDisabled = true }
    }

    private var controls: some View {
        VStack(alignment: .leading, spacing: 8) {
            HStack {
                TextField("Server", text: $host).frame(width: 170)
                TextField("Port", text: $port).frame(width: 64).keyboardType(.numberPad)
                Button(tracker.running ? "Stop" : "Start") {
                    if tracker.running { tracker.stop() } else { tracker.start(host: host, port: UInt16(port) ?? 9876) }
                }
                .buttonStyle(.borderedProminent)
                Toggle("Sim view", isOn: $showSim).frame(width: 140)
            }
            .textFieldStyle(.roundedBorder)
            Text("\(tracker.status) · \(Int(tracker.fps.rounded())) fps · hands: \(tracker.hands.count)")
                .font(.caption.monospacedDigit())
        }
        .padding(10)
        .background(.ultraThinMaterial, in: RoundedRectangle(cornerRadius: 10))
        .padding()
    }
}

/// Camera preview sharing the tracker's AR session.
struct ARPreview: UIViewRepresentable {
    let session: ARSession
    func makeUIView(context: Context) -> ARSCNView {
        let v = ARSCNView()
        v.session = session
        v.automaticallyUpdatesLighting = false
        return v
    }
    func updateUIView(_ uiView: ARSCNView, context: Context) {}
}

/// Hand joints drawn over the preview, mapped from image to screen with ARKit's display transform.
struct SkeletonOverlay: View {
    let hands: [[CGPoint?]]
    let session: ARSession
    private static let bones: [(Int, Int)] = [
        (0, 1), (1, 2), (2, 3), (3, 4), (0, 5), (5, 6), (6, 7), (7, 8), (0, 9), (9, 10), (10, 11), (11, 12),
        (0, 13), (13, 14), (14, 15), (15, 16), (0, 17), (17, 18), (18, 19), (19, 20), (5, 9), (9, 13), (13, 17),
    ]

    var body: some View {
        GeometryReader { geo in
            Canvas { ctx, size in
                guard let frame = session.currentFrame else { return }
                let t = frame.displayTransform(for: .landscapeRight, viewportSize: size)
                let toView = { (p: CGPoint) -> CGPoint in
                    let q = p.applying(t)
                    return CGPoint(x: q.x*size.width, y: q.y*size.height)
                }
                for hand in hands {
                    var path = Path()
                    for (a, b) in Self.bones {
                        if let pa = hand[a], let pb = hand[b] {
                            path.move(to: toView(pa)); path.addLine(to: toView(pb))
                        }
                    }
                    ctx.stroke(path, with: .color(.yellow), lineWidth: 3)
                    for p in hand.compactMap({ $0 }) {
                        let q = toView(p)
                        ctx.fill(Path(ellipseIn: CGRect(x: q.x - 4, y: q.y - 4, width: 8, height: 8)), with: .color(.orange))
                    }
                }
            }
            .frame(width: geo.size.width, height: geo.size.height)
        }
        .allowsHitTesting(false)
    }
}

/// The simulator's live view, served by the teleop server.
struct WebView: UIViewRepresentable {
    let url: URL
    func makeUIView(context: Context) -> WKWebView {
        let v = WKWebView()
        v.load(URLRequest(url: url))
        return v
    }
    func updateUIView(_ uiView: WKWebView, context: Context) {}
}
