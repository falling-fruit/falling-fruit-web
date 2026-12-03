# Setup

- Clone the repo and change into the new directory.

  ```sh
  git clone https://github.com/falling-fruit/falling-fruit-web
  cd falling-fruit-web
  ```

- Install the [`node`](https://nodejs.org) version specified in the `.nvmrc` file. This is easiest using [`nvm`](https://github.com/nvm-sh/nvm#installing-and-updating).

  ```sh
  # Install node version specified in .nvmrc
  nvm install
  # Use node version specified in .nvmrc
  nvm use
  ```

- [`yarn`](https://classic.yarnpkg.com/en/docs/install) is already provided (see [`.yarn/releases`](.yarn/releases)). Use it to install dependencies.

  ```sh
  yarn
  ```

- Initialize your private `.env` file.

  ```sh
  cp example.env .env
  ```

- Set environment variables in `.env`.
  - `REACT_APP_API_URL`: URL for [falling-fruit-api](https://github.com/falling-fruit/falling-fruit-api). Use https://fallingfruit.org/api/0.3 for the production API if you only want to make frontend changes, or http://localhost:3300/api/0.3 (by default) if you are contributing to both backend and frontend.

  - `REACT_APP_API_KEY`: API key for [falling-fruit-api](https://github.com/falling-fruit/falling-fruit-api). Use `AKDJGHSD` for the production API or any value in column `api_keys.api_key` if running [falling-fruit](https://github.com/falling-fruit/falling-fruit) locally (see [database seeds](https://github.com/falling-fruit/falling-fruit/blob/main/db/seeds.rb)).

  - `REACT_APP_RECAPTCHA_SITE_KEY`: Site key for [reCAPTCHA v3](https://developers.google.com/recaptcha/intro). Use `6Ld99kUdAAAAAAB5nCofKrQB6Vp-e5wR42u5TNZZ` for the production API or the site key matching the secret key if running [falling-fruit-api](https://github.com/falling-fruit/falling-fruit-api) locally. reCAPTCHA is only required for adding and editing content as an anonymous (unauthenticated) user.

  - `REACT_APP_GOOGLE_MAPS_API_KEY`: Your own API key for [Google Maps Platform](https://developers.google.com/maps/documentation/javascript/get-api-key).

  - `REACT_APP_GOOGLE_ANALYTICS_TRACKING_ID`: Tracking ID for Google Analytics. Optional.

- Additional (top secret) environment variables in `.env` are needed to sign and release the mobile apps.
  - `ANDROID_KEYSTORE_PATH`
  - `ANDROID_KEYSTORE_PASSWORD`
  - `ANDROID_KEYSTORE_ALIAS`
  - `ANDROID_KEYSTORE_ALIAS_PASSWORD`

- Additional `.env.android` and `.env.ios` files are used to set platform-specific environment variables that override or supplement those in `.env` when building for that platform.

# Web app

- Start the application.

To run the app in a browser:

```sh
yarn start
```

Then browse to http://localhost:3000. The app is also available on your local network to test (http-only) on other devices, typically at http://192.168.1.206:3000.

To create a production build (in the `build` directory):

```sh
yarn build
```

To serve the production build locally:

```sh
yarn preview
```

If the build fails due to dependency issues, try starting with a clean install:

```sh
rm -rf node_modules
yarn cache clean
yarn
```

# Mobile apps

We use [Capacitor](https://capacitorjs.com) to package the web app as Android and iOS apps. Although most of the mobile app can be tested by opening the web app in a narrow browser window, this is inadequate for testing device-specific functionality like permissions, curved layouts, and onboard functions (camera, compass, and GPS).

## Bump app versions

Use [`capacitor-set-version`](https://github.com/HausennTechnologies/capacitor-set-version) to set the `version` (e.g., 0.3.0) and integer `build` number.

```sh
npx capacitor-set-version . --version version --build build
```

## Android

_[`android`](../android) directory · [setup](https://capacitorjs.com/docs/v8/getting-started/environment-setup#android-requirements) · [get started](https://capacitorjs.com/docs/v8/android)_

First install the [requirements](https://capacitorjs.com/docs/v8/getting-started/environment-setup#android-requirements).

- [Android Studio](https://developer.android.com/studio) 2025.2.1+
- SDK Platforms:
  - Android 16 (API Level 36.1)
- SDK Tools:
  - Android SDK Build-Tools [36.1.0]
  - Android SDK Command-line Tools [latest]
  - Android SDK Platform-Tools [latest]

Sync the app with any changes to [`package.json`](../package.json) and `build` output:

```sh
yarn build:android
npx cap sync android
```

Run the app on an emulator or device (see below) and debug with Chrome at [chrome://inspect/#devices](chrome://inspect/#devices).

```bash
npx cap run android
```

Alternatively, open as a project in Android Studio:

```sh
npx cap open android
```

### Emulators

Follow [these instructions](https://developer.android.com/studio/run/managing-avds) to create and manage Android Virtual Devices (AVD) in Android Studio, or use `avdmanager` from the command line.

### Devices

First, enable [USB debugging](https://developer.android.com/studio/debug/dev-options) on your device.
Then plug the device into your computer, start the `adb` (Android Debug Bridge) server, and check that the device is listed:

```sh
adb start-server
adb devices
```

### Release

Build a signed APK to `android/app/build/outputs/apk/release/app-release-signed.apk`.

```sh
npx cap build android
```

It can be installed to a device manually as follows (uninstalling any unsigned version may be needed):

```sh
adb start-server
adb install android/app/build/outputs/apk/release/app-release-signed.apk
```

## iOS

_[`ios`](../ios) directory · [setup](https://capacitorjs.com/docs/v8/getting-started/environment-setup#ios-requirements) · [get started](https://capacitorjs.com/docs/v8/ios)_

First install the [requirements](https://capacitorjs.com/docs/v8/getting-started/environment-setup#ios-requirements).

- [MacOS](https://www.apple.com/os/macos/) 15.6+ ([download](https://support.apple.com/en-us/102662))
- [Xcode](https://developer.apple.com/xcode/) 26.0+ ([download](https://xcodereleases.com))
- [Cocoapods](https://guides.cocoapods.org/using/getting-started.html) with ruby 3.1.3

And prepare Xcode for first use:

```sh
# Install Xcode Command Line Tools
xcode-select --install
# Accept Xcode license
sudo xcodebuild -license
# Run Xcode first launch tasks
xcodebuild -runFirstLaunch
```

Sync the app with any changes to [`package.json`](../package.json) and `build` output:

```sh
yarn build:ios
npx cap sync ios
```

Run the app on an emulator or device:

```sh
npx cap run ios
```

Alternatively, open [`ios/App/App.xcworkspace`](../ios/App/App.xcworkspace) in Xcode:

```sh
npx cap open ios
```

To build a release, select "Any iOS Device (arm64)" as the build target, then Product > Archive. Follow the prompts to "Validate App" and then "Distribute App" to App Store Connect.

# Release

* Write release notes with `*` bullet points, staying below 500 characters (the limit on Google Play). See https://github.com/falling-fruit/falling-fruit-web/compare/v{last}...main, where `last` is the previous [release](https://github.com/falling-fruit/falling-fruit-web/releases).
* GitHub
  * [GitHub Releases](https://github.com/falling-fruit/falling-fruit-web/releases)
  * Draft a new release
  * Tag: `v{version}` and create new tag
  * Title: `v{version}`
  * Description: Release notes from above and a list of contributors
* [Google Play Console](https://play.google.com/console)
  * Select app
  * Test and release > Production > Create new release
  * Upload android/app/build/outputs/apk/release/app-release-signed.apk
  * Release notes: Release notes from above (not including any specific to web or ios)
  * Submit for review
* [App Store Connect](https://appstoreconnect.apple.com/)
  * Validate and submit for review from Xcode (see above)
  * Click "+" with name `{version}`
  * What's new in this version: Release notes from above (not including any specific to web or android)
  * Build > Add Build > Select build uploaded above
  * Submit for review
* Server
  * Pull latest changes for both API and frontend and reload as follows:

  ```sh
  nvm use 22.16
  cd /var/www/falling-fruit-api
  git pull
  yarn
  pm2 reload api
  cd /var/www/falling-fruit-web
  git pull
  yarn
  yarn rebuild
  ```
