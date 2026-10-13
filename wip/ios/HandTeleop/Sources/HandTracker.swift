import ARKit
import Network
import Vision

/// 3D hand tracking on the phone: ARKit world tracking + LiDAR depth + Vision hand pose.
///
/// Every processed frame is sent as one UDP datagram of JSON to the simulator computer:
///   t      ARKit timestamp (s), seq: frame counter
///   K      [fx, fy, cx, cy] of the captured image (pixels), size [W, H]
///   T      camera-to-world 4x4, column-major (ARKit: camera x right, y up, z backward; world y up)
///   hands  [{chirality, conf, uv: 21 x [u, v, c] (pixels), xyz: 21 x [x, y, z] or null}]
///          xyz in an OpenCV camera frame (x right, y down, z forward, metres) from LiDAR depth
/// Joint order: wrist, thumb CMC/MP/IP/tip, then index, middle, ring, little MCP/PIP/DIP/tip.
final class HandTracker: NSObject, ObservableObject, ARSessionDelegate {
    static let jointNames: [VNHumanHandPoseObservation.JointName] = [
        .wrist, .thumbCMC, .thumbMP, .thumbIP, .thumbTip,
        .indexMCP, .indexPIP, .indexDIP, .indexTip,
        .middleMCP, .middlePIP, .middleDIP, .middleTip,
        .ringMCP, .ringPIP, .ringDIP, .ringTip,
        .littleMCP, .littlePIP, .littleDIP, .littleTip,
    ]

    let session = ARSession()
    @Published var hands: [[CGPoint?]] = []      // normalized image points (origin top-left) for the overlay
    @Published var status = "Not started"
    @Published var fps = 0.0
    @Published var running = false

    private let queue = DispatchQueue(label: "hand-tracking", qos: .userInteractive)
    private var busy = false
    private var connection: NWConnection?
    private var seq = 0
    private var lastFrameTime = CACurrentMediaTime()
    private let request: VNDetectHumanHandPoseRequest = {
        let r = VNDetectHumanHandPoseRequest()
        r.maximumHandCount = 2
        return r
    }()

    func start(host: String, port: UInt16) {
        let config = ARWorldTrackingConfiguration()
        guard ARWorldTrackingConfiguration.supportsFrameSemantics(.sceneDepth) else {
            status = "This iPhone has no LiDAR depth"
            return
        }
        config.frameSemantics = [.sceneDepth]
        session.delegate = self
        session.run(config, options: [.resetTracking])
        connection?.cancel()
        let c = NWConnection(host: NWEndpoint.Host(host), port: NWEndpoint.Port(rawValue: port)!, using: .udp)
        c.stateUpdateHandler = { [weak self] state in
            DispatchQueue.main.async { self?.status = "Sending to \(host):\(port) (\(state))" }
        }
        c.start(queue: queue)
        connection = c
        running = true
    }

    func stop() {
        session.pause()
        connection?.cancel()
        connection = nil
        running = false
        status = "Stopped"
    }

    // MARK: ARSessionDelegate

    func session(_ session: ARSession, didUpdate frame: ARFrame) {
        // Drop frames while the previous one is still being processed.
        if busy { return }
        busy = true
        let image = frame.capturedImage
        let depth = frame.sceneDepth
        let camera = frame.camera
        let timestamp = frame.timestamp
        queue.async { [weak self] in
            defer { self?.busy = false }
            self?.process(image: image, depth: depth, camera: camera, timestamp: timestamp)
        }
    }

    private func process(image: CVPixelBuffer, depth: ARDepthData?, camera: ARCamera, timestamp: TimeInterval) {
        let handler = VNImageRequestHandler(cvPixelBuffer: image, orientation: .up)
        try? handler.perform([request])
        let observations = request.results ?? []
        let W = Double(CVPixelBufferGetWidth(image)), H = Double(CVPixelBufferGetHeight(image))
        let k = camera.intrinsics
        let fx = Double(k[0][0]), fy = Double(k[1][1]), cx = Double(k[2][0]), cy = Double(k[2][1])

        var overlay: [[CGPoint?]] = []
        var handsOut: [[String: Any]] = []
        for obs in observations {
            guard let points = try? obs.recognizedPoints(.all) else { continue }
            var uv: [[Double]] = [], xyz: [Any] = [], norm: [CGPoint?] = []
            for name in Self.jointNames {
                guard let p = points[name], p.confidence > 0.1 else {
                    uv.append([0, 0, 0]); xyz.append(NSNull()); norm.append(nil); continue
                }
                // Vision: normalized, origin bottom-left. Image pixels: origin top-left.
                let nx = Double(p.location.x), ny = 1 - Double(p.location.y)
                let u = nx*W, v = ny*H
                uv.append([round4(u), round4(v), round4(Double(p.confidence))])
                norm.append(CGPoint(x: nx, y: ny))
                if let z = depthAt(nx: nx, ny: ny, depth: depth) {
                    xyz.append([round4((u - cx)*z/fx), round4((v - cy)*z/fy), round4(z)])
                } else {
                    xyz.append(NSNull())
                }
            }
            let chirality: String
            switch obs.chirality {
            case .left: chirality = "left"
            case .right: chirality = "right"
            default: chirality = "unknown"
            }
            handsOut.append(["chirality": chirality, "conf": round4(Double(obs.confidence)), "uv": uv, "xyz": xyz])
            overlay.append(norm)
        }

        let T = camera.transform
        let cols = [T.columns.0, T.columns.1, T.columns.2, T.columns.3]
        let packet: [String: Any] = [
            "t": timestamp, "seq": seq, "K": [fx, fy, cx, cy], "size": [W, H],
            "T": cols.flatMap { [Double($0.x), Double($0.y), Double($0.z), Double($0.w)] },
            "tracking": "\(camera.trackingState)", "hands": handsOut,
        ]
        seq += 1
        if let data = try? JSONSerialization.data(withJSONObject: packet) {
            connection?.send(content: data, completion: .contentProcessed { _ in })
        }
        let now = CACurrentMediaTime()
        let rate = 1/max(now - lastFrameTime, 1e-3)
        lastFrameTime = now
        DispatchQueue.main.async {
            self.hands = overlay
            self.fps = 0.9*self.fps + 0.1*rate
        }
    }

    /// Median LiDAR depth (m) in a 5x5 patch around a normalized image point, using
    /// only medium- and high-confidence pixels.
    private func depthAt(nx: Double, ny: Double, depth: ARDepthData?) -> Double? {
        guard let depth = depth else { return nil }
        let map = depth.depthMap
        CVPixelBufferLockBaseAddress(map, .readOnly)
        defer { CVPixelBufferUnlockBaseAddress(map, .readOnly) }
        let w = CVPixelBufferGetWidth(map), h = CVPixelBufferGetHeight(map)
        let row = CVPixelBufferGetBytesPerRow(map)
        guard let base = CVPixelBufferGetBaseAddress(map) else { return nil }
        var conf: UnsafeMutableRawPointer?, confRow = 0
        if let c = depth.confidenceMap {
            CVPixelBufferLockBaseAddress(c, .readOnly)
            conf = CVPixelBufferGetBaseAddress(c)
            confRow = CVPixelBufferGetBytesPerRow(c)
        }
        defer { if let c = depth.confidenceMap { CVPixelBufferUnlockBaseAddress(c, .readOnly) } }
        let px = Int(nx*Double(w)), py = Int(ny*Double(h))
        var values: [Float] = []
        for y in max(0, py - 2)...min(h - 1, py + 2) {
            for x in max(0, px - 2)...min(w - 1, px + 2) {
                if let conf = conf, conf.load(fromByteOffset: y*confRow + x, as: UInt8.self) < 1 { continue }
                let d = base.load(fromByteOffset: y*row + x*4, as: Float32.self)
                if d.isFinite && d > 0.05 { values.append(d) }
            }
        }
        guard !values.isEmpty else { return nil }
        values.sort()
        return Double(values[values.count/2])
    }
}

private func round4(_ x: Double) -> Double { (x*10000).rounded()/10000 }
