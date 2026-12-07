Pod::Spec.new do |s|
  s.name           = 'TariqAlarm'
  s.version        = '1.0.0'
  s.summary        = 'Full-screen Tahajjud alarm'
  s.description    = 'Tahajjud alarms using AlarmKit on iOS 26 and newer.'
  s.author         = ''
  s.homepage       = 'https://docs.expo.dev/modules/'
  s.platforms      = { :ios => '16.4' }
  s.source         = { git: '' }
  s.static_framework = true

  s.dependency 'ExpoModulesCore'

  s.pod_target_xcconfig = { 'DEFINES_MODULE' => 'YES' }
  # AlarmKit only exists from iOS 26; link it weakly so older iPhones still run the app.
  s.weak_frameworks = 'AlarmKit'

  s.source_files = "**/*.{h,m,mm,swift,hpp,cpp}"
  # The gentle alarm sounds go into the app bundle, where AlarmKit looks for them.
  s.resources = ['Sounds/*.wav']
end
