import ExpoModulesCore
import CoreLocation
import MapKit

// Apple Maps search: the same landmarks, businesses and addresses as the Maps app.
// No API key; the typed words go only to Apple.
public class PlaceSearchModule: Module {
  public func definition() -> ModuleDefinition {
    Name("PlaceSearch")

    AsyncFunction("search") { (query: String, lat: Double?, lon: Double?, promise: Promise) in
      DispatchQueue.main.async {
        let request = MKLocalSearch.Request()
        request.naturalLanguageQuery = query
        request.resultTypes = [.address, .pointOfInterest]
        if let lat = lat, let lon = lon {
          request.region = MKCoordinateRegion(
            center: CLLocationCoordinate2D(latitude: lat, longitude: lon),
            latitudinalMeters: 80_000,
            longitudinalMeters: 80_000
          )
        }
        MKLocalSearch(request: request).start { response, _ in
          let items = response?.mapItems.prefix(6) ?? []
          let out: [[String: Any]] = items.map { item in
            let p = item.placemark
            let street = [p.subThoroughfare, p.thoroughfare].compactMap { $0 }.joined(separator: " ")
            return [
              "name": item.name ?? "",
              "street": street,
              "city": p.locality ?? p.subAdministrativeArea ?? "",
              "state": p.administrativeArea ?? "",
              "area": p.subLocality ?? "",
              "zip": p.postalCode ?? "",
              "lat": p.coordinate.latitude,
              "lon": p.coordinate.longitude,
            ]
          }
          promise.resolve(out)
        }
      }
    }

    // The street address at a spot, for "Is this your home?". The spot goes only to Apple.
    AsyncFunction("addressAt") { (lat: Double, lon: Double, promise: Promise) in
      CLGeocoder().reverseGeocodeLocation(CLLocation(latitude: lat, longitude: lon)) { marks, _ in
        guard let p = marks?.first else { return promise.resolve(nil) }
        let street = [p.subThoroughfare, p.thoroughfare].compactMap { $0 }.joined(separator: " ")
        let out: [String: Any] = [
          "name": "",
          "street": street,
          "city": p.locality ?? p.subAdministrativeArea ?? "",
          "state": p.administrativeArea ?? "",
          "area": p.subLocality ?? "",
          "zip": p.postalCode ?? "",
          "lat": lat,
          "lon": lon,
        ]
        promise.resolve(out)
      }
    }
  }
}
