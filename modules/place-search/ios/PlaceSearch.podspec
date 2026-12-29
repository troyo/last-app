Pod::Spec.new do |s|
  s.name           = 'PlaceSearch'
  s.version        = '1.0.0'
  s.summary        = 'Apple Maps search for places and addresses'
  s.description    = 'Looks up landmarks, businesses and addresses with MapKit, no API key.'
  s.author         = ''
  s.homepage       = 'https://trylastapp.com'
  s.license        = 'MIT'
  s.platforms      = { :ios => '15.1' }
  s.source         = { git: '' }
  s.static_framework = true
  s.dependency 'ExpoModulesCore'
  s.frameworks     = 'MapKit'
  s.source_files   = '**/*.{h,m,swift}'
end
