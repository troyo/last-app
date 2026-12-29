Pod::Spec.new do |s|
  s.name           = 'Typing'
  s.version        = '1.0.0'
  s.summary        = 'Keeps every letter in a typing box'
  s.description    = 'Stops React Native from writing an old copy of the text over letters it has not heard about yet.'
  s.author         = ''
  s.homepage       = 'https://trylastapp.com'
  s.license        = 'MIT'
  s.platforms      = { :ios => '15.1' }
  s.source         = { git: '' }
  s.static_framework = true
  s.dependency 'ExpoModulesCore'
  s.source_files   = '**/*.{h,m,swift}'
end
