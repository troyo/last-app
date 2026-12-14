import CoreLocation
import ExpoModulesCore

// The Compass app's own heading: calibrated, steady when the phone tilts, and pointing to
// true north once the phone knows roughly where it is. Uses the magnet sensor and GPS only,
// so it works with no signal.
public class HeadingModule: Module {
  private var manager: CLLocationManager?
  private var watcher: HeadingWatcher?

  public func definition() -> ModuleDefinition {
    Name("Heading")
    Events("onHeading")

    Function("isAvailable") { () -> Bool in
      CLLocationManager.headingAvailable()
    }

    OnStartObserving {
      DispatchQueue.main.async { self.start() }
    }

    OnStopObserving {
      DispatchQueue.main.async { self.stop() }
    }
  }

  private func start() {
    guard manager == nil, CLLocationManager.headingAvailable() else { return }
    let m = CLLocationManager()
    let w = HeadingWatcher { [weak self] h in
      self?.sendEvent("onHeading", [
        "magnetic": h.magneticHeading,
        "true": h.trueHeading,
        "accuracy": h.headingAccuracy,
      ])
    }
    m.delegate = w
    m.headingFilter = 1
    m.headingOrientation = .portrait
    m.startUpdatingHeading()
    // True north needs a rough position. Only if location is already allowed: never prompt here.
    let status = m.authorizationStatus
    if status == .authorizedWhenInUse || status == .authorizedAlways {
      m.desiredAccuracy = kCLLocationAccuracyThreeKilometers
      m.startUpdatingLocation()
    }
    manager = m
    watcher = w
  }

  private func stop() {
    manager?.stopUpdatingHeading()
    manager?.stopUpdatingLocation()
    manager = nil
    watcher = nil
  }
}

final class HeadingWatcher: NSObject, CLLocationManagerDelegate {
  private let onHeading: (CLHeading) -> Void

  init(_ onHeading: @escaping (CLHeading) -> Void) {
    self.onHeading = onHeading
  }

  func locationManager(_ manager: CLLocationManager, didUpdateHeading newHeading: CLHeading) {
    onHeading(newHeading)
  }

  // Let iOS show its "move your phone in a figure 8" screen when the sensor needs it.
  func locationManagerShouldDisplayHeadingCalibration(_ manager: CLLocationManager) -> Bool {
    true
  }
}
