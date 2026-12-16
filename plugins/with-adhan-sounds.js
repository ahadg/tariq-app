// Adhan sounds for notifications. Android gets only the full .m4a recordings and
// iPhone only the short .caf ones: Android names resources without the extension,
// so adhan_x.caf next to adhan_x.m4a in res/raw stops the build.
const { withNotificationsAndroid } = require('expo-notifications/plugin/build/withNotificationsAndroid');
const { withNotificationsIOS } = require('expo-notifications/plugin/build/withNotificationsIOS');

module.exports = (config, { voices, icon, color }) => {
  const files = (ext) => voices.map((v) => `./assets/adhan/adhan_${v}.${ext}`);
  config = withNotificationsAndroid(config, { icon, color, sounds: files('m4a') });
  return withNotificationsIOS(config, { sounds: files('caf') });
};
