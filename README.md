# PoseKaro

PoseKaro is a mobile pose library and camera guide with 367 built-in outlines, 18 collections, 16 suggested settings, 9 visual styles and a private Favorites collection.

The library includes 115 guides for women, 113 for men, 41 for kids, 73 for pairs and 25 for groups. Filter by collection, background, style and position. Background tags describe where to shoot. The artwork stays transparent over the live view. Search works in both the gallery and the camera picker.

## Use the app

1. Tap the heart on a pose to add it to **Favorites**. Tap it again to remove it.
2. Tap **Try pose** to use an outline. **Fit guide** estimates the position and scale from one frame. Drag, pinch or twist to adjust. For difficult shots, open the sliders and choose **Fit manually**. Use **Lock** to prevent accidental movement.
3. The **Camera** tab opens a plain viewfinder. **Poses** lets you switch to a guide, Favorites or a temporary photo overlay.
4. Tap the shutter, then open the thumbnail to save the photo. The guide and grid stay out of the exported image. Unsaved shots are kept in session memory.

## Privacy and limits

Fit guide uses the bundled MediaPipe Pose Landmarker Lite model on the device. It estimates alignment once per tap. Pairs, groups and outlines without reliable landmarks use two-point manual fitting. Imported photo overlays are temporary. Favorites are stored locally. There is no account sync between devices, browsers or installs.

## Run the web app and tests

Use Node 22 or newer, npm, Python 3 and Chrome. The app itself is static. Serve the web directory on localhost or HTTPS for camera support. Open the root URL once online to cache it for offline use.

```sh
npm ci
npm run build
npm test
python -m http.server 8080 --bind 127.0.0.1 --directory web
```

## iOS

On a Mac with Xcode installed, run the following from the repository root.

```sh
npm ci
npm run ios
open ios/App/App.xcodeproj
```

Select your signing team in the App target and choose an available bundle ID if needed. Run on an iPhone. The project uses Swift Package Manager and includes native photo saving. Repeat `npm run ios` after web changes. The project was synced on Windows and still needs an Xcode build and physical testing.

## Android preview

The Android wrapper bundles the web directory and the model locally. It uses Android 10 or newer. The Windows preview build requires JDK 21, Python 3 and these files in the project root.

* [aapt.jar](https://dl.google.com/dl/android/maven2/com/android/tools/build/aapt2/8.5.2-11315950/aapt2-8.5.2-11315950-windows.jar)
* [sign.jar](https://dl.google.com/dl/android/maven2/com/android/tools/build/apksig/8.5.2/apksig-8.5.2.jar)
* [r8.jar](https://storage.googleapis.com/r8-releases/raw/8.5.35/r8.jar)
* [android.jar](https://repo.maven.apache.org/maven2/org/robolectric/android-all/14-robolectric-10818077/android-all-14-robolectric-10818077.jar)

```powershell
npm run build
./android/build.ps1
```

The script generates a local preview key and writes `../outputs/PoseKaro.apk`. The preview key uses a public test password. Use separate protected release signing and review store requirements before distribution. The Android package is `app.posekaro.guide` and installs separately from the earlier prototype.

## Project structure

* **web** contains the shared UI, the camera and Favorites in app.js, and the built-in guides.
* **web/poses.js** stores metadata. IDs 0 through 62 use artwork in media.js and fit coordinates in app.js. IDs 63 through 366 use transparent PNGs in guides.js and optional normalized face and shoulder coordinates in poses.js. Preserve row order to keep Favorites working. Display order is independent of IDs.
* **web/NOTICES.txt** contains third-party notices for the bundled assets and model runtime.
* **scripts/cache.js** refreshes the offline cache version after changes.
* **android** and **ios** contain the platform projects.

Check permissions, front and back cameras, photo selection, pose fitting and saving on both physical platforms before a store release.
