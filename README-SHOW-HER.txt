AHVI LITTLE SPACE — SOFT ROMANTIC + VIDEO GALLERY

Includes the existing site and features, soft romantic mobile styling,
Instagram-inspired Memories gallery, Photos/Videos tabs, video upload/playback,
wallpaper, icon, launch animation, Capacitor configuration and Android workflow.

Video uploads use the existing private avi-private-gallery bucket and therefore
inherit its current 25 MB per-file limit. Existing photos/music in Supabase are
not included in this ZIP and are not changed.

To use: upload/commit the project contents into the existing GitHub repository
with the same folder structure. Deploy the updated
supabase/functions/avi-gateway/index.ts to the existing Supabase project while
keeping existing secrets/settings. Then run the existing GitHub Actions APK
workflow. This is source code, not a prebuilt APK.
