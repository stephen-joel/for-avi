AHVI LITTLE SPACE — INSTAGRAM-STYLE UPDATE

This project keeps the existing Supabase project, shared-code gateway, private storage buckets, messages, music, Capacitor app setup, app icon, and launch animation.

DESIGN UPDATE
- Instagram-inspired mobile layout with a fixed bottom navigation bar: Home, Memories, Add, Messages, Music.
- Home has a feed and story-style memory circles.
- Memories has separate Photos and Videos tabs.
- Photos open in a full-screen viewer when tapped.
- Videos can be uploaded and played in a full-screen viewer.
- The existing About This Little Space page remains available from the footer link.
- The old pink/lavender/fantasy page background is no longer used as the main visual theme.

MUSIC TITLE CLEANUP
The website now displays a cleaned-up, readable title while retaining the original stored filename for playback. It removes common extensions, generated UUID prefixes, numeric prefixes, underscores, and common upload suffixes. Existing audio files do not need to be uploaded again.

IMPORTANT DEPLOYMENT NOTES
1. Upload the contents of this ZIP into the existing GitHub repository, preserving folder paths. Do not delete the existing Supabase project or storage buckets.
2. Deploy the updated function source at supabase/functions/avi-gateway/index.ts to the existing Supabase project. Keep the existing function secrets and verify_jwt setting; do not replace or expose the service-role key.
3. After the website files and gateway are updated, run the existing GitHub Actions workflow "Build Ahvi Little Space Android APK" to build a fresh APK.

The ZIP is project source, not a prebuilt APK. It has been checked for ZIP integrity and JavaScript syntax, but it has not yet been deployed or tested on a live phone.

----------------------------------------------------------------
V3 VISUAL REDESIGN (only index.html changed; no backend changes)
- New dreamy blush/lilac background with soft glows and faint hearts/sparkles; automatic dark mode (burgundy) on phones set to dark.
- Instagram-style frosted top bar and bottom navigation (Home, Memories, Create, Messages, Music) with SVG icons and active indicator.
- "Create" (+) opens a bottom sheet: Photo, Video, Song or Message.
- Desktop/tablet (900px+): left sidebar like Instagram's web app.
- Home: story rings, welcome card, feed posts with like heart (double-tap to like; likes are stored on the device only), comment shortcut, full-size view.
- Memories: profile header with live counts, Photos/Videos tabs, 3-column grid.
- Messages: chat-style cards with coloured initial avatars. Music: now-playing card, playlist rows with animated equaliser, and a mini player that stays above the nav bar on other tabs.
- Login screen restyled. Lock and About moved into the header (sidebar on desktop).
- Fixed: tapping a song right after first touch could show a "play() request was interrupted" error.
- Fonts (Grand Hotel, Inter) load from Google Fonts when online and fall back to system fonts offline.

----------------------------------------------------------------
V4 FEATURES (index.html + small gateway update)
- Likes and comments now sync between both phones (stored in the shared content row; each device is an anonymous id, so you see "Liked by you / by them").
- Captions: type a caption before adding a photo or video. Dates ("2d ago") appear on posts and in the viewer.
- Full-screen viewer: swipe left/right (arrow keys and buttons on computers), counter, like and delete buttons.
- Videos now appear in the Home feed alongside photos. "Show more memories" loads older ones.
- Settings (sliders icon): your name (used on comments and messages) and 4 themes: Auto, Blush, Night, Plum.
- Delete photos, videos, songs and messages (with a confirm step).
- Two phones saving at once no longer overwrite each other (each save merges with the latest copy first).

DEPLOY NOTE (one extra step this time)
Re-deploy supabase/functions/avi-gateway/index.ts. It adds a "delete" action and returns upload dates.
Without the redeploy everything else works; deleting photos/songs shows a message asking for the update, and dates only appear for items added from now on.

----------------------------------------------------------------
V5 PUSH NOTIFICATIONS (installed Android app)
When one of you adds a message, photo, video, song, comment or like, the OTHER phone gets a push notification.
Tapping it opens the right page (Messages / Memories / Music / Home).

One-time setup:
1. Firebase console -> your project (ahvi-little-space) -> Project settings -> Service accounts -> "Generate new private key". A .json file downloads.
   (Cloud Messaging API (V1) must be enabled; it is by default on new projects.)
2. Supabase -> Edge Functions -> Secrets -> add:  FIREBASE_SERVICE_ACCOUNT = the ENTIRE contents of that .json file.
   Never put this file in GitHub or index.html.
3. Re-deploy supabase/functions/avi-gateway/index.ts (adds register-device, unregister-device and notify).
4. Upload the project files to GitHub, run the "Build Ahvi Little Space Android APK" workflow, install the new APK on BOTH phones.
   (The workflow now also adds the Android 13+ notification permission.)
5. Open the app on each phone and tap "Allow" on the notification prompt.

Notes
- No SQL changes: device tokens are stored in the existing avi_shared_content table (row id "devices").
- You never get a notification for your own actions.
- Settings -> "Push notifications" switch turns them off/on for that phone. Locking the space also stops them on that phone.
- If FIREBASE_SERVICE_ACCOUNT is not set, the app works normally and simply sends no pushes.
- Web/browser use does not receive pushes (only the installed app does), but actions made in a browser still notify the app.

----------------------------------------------------------------
V6 APP-UPDATE NOTICE + PERMANENT SIGNING KEY
- Every GitHub build now also publishes a GitHub Release (tag v<run number>) containing ahvi-little-space.apk.
- The installed app checks that release when opened (at most every 6 hours). If it is newer than the installed build, a banner says "New version available" with an Update button that downloads the APK.
  Settings -> "App version" shows the current build and has a Check button.
- The build number and repository name are stamped in automatically by the workflow; nothing to edit.

ONE-TIME: permanent signing key (needed so a new APK installs OVER the old one, keeping your data)
Android refuses updates signed with a different key, and GitHub makes a random key on every build unless you give it a fixed one.
1. GitHub repo -> Settings -> Secrets and variables -> Actions -> New repository secret
2. Name: ANDROID_DEBUG_KEYSTORE_B64    Value: the contents of ahvi-signing-key-secret.txt (sent to you separately; never put it in the repo)
3. Run the workflow. From then on every build updates cleanly.
The FIRST time, uninstall the app you have now (it was signed with a random key), then install the new APK.
If you forget the secret, the build still works but shows a warning and can't update over a previous install.
