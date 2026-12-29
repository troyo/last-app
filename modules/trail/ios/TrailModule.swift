import CoreLocation
import ExpoModulesCore

// Records the path of a walk for "Retrace my steps". It has to keep going with the screen locked
// and the phone in a pocket, which JavaScript can't be trusted to do, so each point goes straight
// from the GPS into a file. No signal needed, and nothing leaves the phone.
public class TrailModule: Module {
  public func definition() -> ModuleDefinition {
    Name("Trail")
    Events("onPoint")

    OnCreate {
      TrailRecorder.shared.onPoint = { [weak self] in self?.sendEvent("onPoint", [:]) }
    }

    Function("start") { (fileUri: String) -> Bool in
      guard let url = URL(string: fileUri), url.isFileURL else { return false }
      let status = CLLocationManager().authorizationStatus
      guard status == .authorizedWhenInUse || status == .authorizedAlways else { return false }
      DispatchQueue.main.async { TrailRecorder.shared.start(url) }
      return true
    }

    Function("stop") { () in
      DispatchQueue.main.async { TrailRecorder.shared.stop() }
    }

    Function("isRunning") { () -> Bool in
      TrailRecorder.shared.running
    }
  }
}

/// One for the whole app, so a walk carries on if the app's screens are reloaded.
final class TrailRecorder: NSObject, CLLocationManagerDelegate {
  static let shared = TrailRecorder()
  var onPoint: (() -> Void)?
  private(set) var running = false
  private var manager: CLLocationManager?
  private var file: FileHandle?
  // Tells iOS a walk is being recorded, so it doesn't put the app to sleep.
  private var activity: Any?
  private var service: Any?

  func start(_ url: URL) {
    if running { return }
    if !FileManager.default.fileExists(atPath: url.path) {
      // Readable and writable while the phone is locked.
      FileManager.default.createFile(
        atPath: url.path, contents: nil,
        attributes: [.protectionKey: FileProtectionType.completeUntilFirstUserAuthentication])
    }
    guard let handle = try? FileHandle(forWritingTo: url) else { return }
    _ = try? handle.seekToEnd()
    file = handle

    let m = CLLocationManager()
    m.delegate = self
    m.desiredAccuracy = kCLLocationAccuracyBest
    m.distanceFilter = 8
    m.activityType = .fitness
    m.pausesLocationUpdatesAutomatically = false
    // Setting this without the background mode in the app's settings is a crash.
    let modes = Bundle.main.object(forInfoDictionaryKey: "UIBackgroundModes") as? [String] ?? []
    if modes.contains("location") {
      m.allowsBackgroundLocationUpdates = true
      m.showsBackgroundLocationIndicator = true
      if #available(iOS 17.0, *) { activity = CLBackgroundActivitySession() }
      if #available(iOS 18.0, *) { service = CLServiceSession(authorization: .whenInUse) }
    }
    m.startUpdatingLocation()
    manager = m
    running = true
  }

  func stop() {
    manager?.stopUpdatingLocation()
    manager?.delegate = nil
    manager = nil
    if #available(iOS 17.0, *) { (activity as? CLBackgroundActivitySession)?.invalidate() }
    if #available(iOS 18.0, *) { (service as? CLServiceSession)?.invalidate() }
    activity = nil
    service = nil
    try? file?.close()
    file = nil
    running = false
  }

  func locationManager(_ manager: CLLocationManager, didUpdateLocations locations: [CLLocation]) {
    var wrote = false
    for l in locations {
      // Rough or old points would bend the path back somewhere they never walked.
      guard l.horizontalAccuracy > 0, l.horizontalAccuracy <= 40,
        abs(l.timestamp.timeIntervalSinceNow) < 60
      else { continue }
      let line = String(
        format: "%.6f,%.6f,%.0f,%.0f\n", locale: Locale(identifier: "en_US_POSIX"),
        l.coordinate.latitude, l.coordinate.longitude, l.horizontalAccuracy,
        l.timestamp.timeIntervalSince1970 * 1000)
      if (try? file?.write(contentsOf: Data(line.utf8))) != nil { wrote = true }
    }
    if wrote { onPoint?() }
  }

  // Losing the sky for a while (a tunnel, a deep valley) is normal: keep listening.
  func locationManager(_ manager: CLLocationManager, didFailWithError error: Error) {}
}
