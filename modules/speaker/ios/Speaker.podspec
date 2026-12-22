Pod::Spec.new do |s|
  s.name           = 'Speaker'
  s.version        = '1.0.0'
  s.summary        = 'Volume level, and buzzing while listening'
  s.description    = 'What the read-aloud, hands-free guides need from the iPhone audio session.'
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
