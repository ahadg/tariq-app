// Adds to app.json what depends on this computer or build.
//
// - Firebase's Android file. It is not in git, so a build on Expo's servers gets it from the
//   EAS file variable GOOGLE_SERVICES_JSON (a path); builds on this computer use the copy next
//   to this file.
// - Google sign-in on iPhone, which needs the iOS client id while building. Without
//   EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID the app still builds, just without a Google button there.
const iosClientId = process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID;

module.exports = ({ config }) => ({
  ...config,
  android: { ...config.android, googleServicesFile: process.env.GOOGLE_SERVICES_JSON ?? './google-services.json' },
  plugins: [
    ...config.plugins,
    ...(iosClientId
      ? [['@react-native-google-signin/google-signin', { iosUrlScheme: `com.googleusercontent.apps.${iosClientId.replace('.apps.googleusercontent.com', '')}` }]]
      : []),
  ],
});
