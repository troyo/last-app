Pod::Spec.new do |s|
  s.name           = 'Signal'
  s.version        = '1.0.0'
  s.summary        = 'Flashlight and alarm for SOS'
  s.description    = 'Turns the flashlight and a loud tone on and off in time with the SOS signal.'
  s.author         = ''
  s.homepage       = 'https://trylastapp.com'
  s.license        = 'MIT'
  s.platforms      = { :ios => '15.1' }
  s.source         = { git: '' }
  s.static_framework = true
  s.dependency 'ExpoModulesCore'
  s.frameworks     = 'AVFoundation'
  s.source_files   = '**/*.{h,m,swift}'
end
