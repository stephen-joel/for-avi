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
