Pod::Spec.new do |s|
  s.name           = 'Trail'
  s.version        = '1.0.0'
  s.summary        = 'Records a walk'
  s.description    = 'Keeps the path of a walk, also with the screen locked, so the app can lead you back.'
  s.author         = ''
  s.homepage       = 'https://trylastapp.com'
  s.license        = 'MIT'
  s.platforms      = { :ios => '15.1' }
  s.source         = { git: '' }
  s.static_framework = true
  s.dependency 'ExpoModulesCore'
  s.frameworks     = 'CoreLocation'
  s.source_files   = '**/*.{h,m,swift}'
end
