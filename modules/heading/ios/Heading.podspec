Pod::Spec.new do |s|
  s.name           = 'Heading'
  s.version        = '1.0.0'
  s.summary        = 'Compass heading from Core Location'
  s.description    = 'The same calibrated, tilt-proof heading as the Compass app. Works with no signal.'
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
