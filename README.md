# PoseKaro

PoseKaro is a mobile pose library and camera guide. It includes 63 built-in references, on-device outline creation and a private Favorites collection.

## Use the app

1. Open **Create**, choose a photo of one clearly visible person and check the transparent outline. Name it and tap **Save pose**. It appears in **My poses** and **Explore**.
2. Tap the heart on any built-in or personal guide to add it to **Favorites**. Open a personal guide to delete it.
3. Tap **Try pose** to use an outline. **Fit guide** estimates the position and scale from one frame. Drag, pinch or twist to adjust. For difficult shots, open the sliders and choose **Fit manually**. Use **Lock** to prevent accidental movement.
4. The **Camera** tab opens a plain viewfinder. **Poses** lets you switch to a guide, Favorites or a temporary photo overlay.
5. Tap the shutter, then open the thumbnail to save the photo. The guide and grid stay out of the exported image. Unsaved shots are kept in session memory.

## Privacy and limits

The app processes images locally using the bundled MediaPipe Pose Landmarker Lite model. **Create** extracts one person's outline and high-contrast interior edges. Photos with clutter, overlapping limbs or low contrast may produce gaps or extra lines. Group photos can select the wrong subject. Automatic fit does not continuously track movement.

Personal guides are stored in IndexedDB as transparent PNGs with a title and optional fit coordinates. The original upload is discarded. Favorites are stored locally. Clearing app or site data deletes these records. There is no account sync between devices, browsers or installs.

## Run the web app and tests

Use Node 22 or newer, npm, Python 3 and Chrome. The app itself is static. Serve the web directory on localhost or HTTPS for camera support. Open the root URL once online to cache it for offline use.

```sh
npm ci
npm run build
npm test
python -m http.server 8080 --bind 127.0.0.1 --directory web
```

Set the environment variable `POSE_TEST_IMAGE` to a local single-person photo to also test extraction, persistence, offline reload, camera and deletion. Test photos are not included here.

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

* **web** contains the shared UI, the camera in app.js, local creation and storage in create.js and the image pipeline in outline.js.
* **web/poses.js** stores metadata. Keep its IDs aligned with images in media.js and fit coordinates in app.js.
* **web/NOTICES.txt** contains third-party notices for the bundled assets and model runtime.
* **scripts/cache.js** refreshes the offline cache version after changes.
* **android** and **ios** contain the platform projects.

Check permissions, front and back cameras, photo selection, pose fitting and saving on both physical platforms before a store release.
