# A Little Space for Avi — version 2

This version has five sections: Home, Memories, Little Messages, Music, and About This Little Space.

## Important security design

The site uses one shared secret code (not two user accounts). The code is checked by a Supabase Edge Function. The service-role key stays on Supabase and must NEVER be placed in `index.html` or GitHub.

The browser remembers the code in local storage after successful verification. Anyone using a device where the code has been remembered can open the site until they press **Lock this space** or clear that browser's site data.

## 1. Supabase setup

1. In Supabase, open **SQL Editor → New query**.
2. Paste and run `supabase-setup.sql`.
3. Create a Supabase Edge Function named `avi-gateway`.
4. Put `supabase/functions/avi-gateway/index.ts` into that function.
5. In the project, add the function configuration from `supabase/config.toml` (or set `verify_jwt = false` for `avi-gateway`).
6. Set these Edge Function secrets:
   - `SHARED_ACCESS_CODE` = the secret code you choose and share only with Avi.
   - `SUPABASE_URL` = your project URL.
   - `SUPABASE_SERVICE_ROLE_KEY` = your service-role key (Edge Function secret only; never expose it in the website).
7. Deploy the function.

You can deploy from the Supabase Dashboard's Edge Functions editor or with the Supabase CLI. Do not put the service-role key in GitHub.

## 2. Website configuration

Open `index.html` in GitHub and replace:
- `PASTE_YOUR_SUPABASE_PROJECT_URL`
- `PASTE_YOUR_SUPABASE_PUBLISHABLE_KEY`

Use the Project URL and the **publishable** key. Never use the service-role/secret key here.

Commit the change. GitHub Pages will publish it.

## 3. Storage

The SQL creates two private buckets:
- `avi-private-gallery` for images
- `avi-private-music` for audio

Both have a 25 MB per-file limit. The Edge Function creates short-lived upload/download links after checking the shared code.

## 4. Browser music behaviour

Browsers generally block autoplay with sound until a visitor interacts with the page. This site attempts to start the selected song after a user interaction on Home. The Music page lets either person upload audio files and select songs. Playback can continue between the site's sections while the page remains open.

## 5. Notes

- This shared-code design is more private than an unlisted link, but it is not a replacement for individual user accounts or a high-security system. Anyone who knows the shared code can access the space.
- The browser stores the code locally for convenience. Use **Lock this space** on shared/public devices.
- Photo and audio uploads are limited to 25 MB each.
