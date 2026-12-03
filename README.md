# A Little Something for Avi ♡

A responsive static website with a private, shared photo gallery powered by Supabase.

## Important security notes
- The gallery uses a **private** Supabase Storage bucket.
- Only the two email addresses explicitly allowed in `supabase-setup.sql` can list, upload or delete photos.
- Images are displayed through short-lived signed URLs.
- The website uses only the Supabase project URL and publishable key. **Never put a Supabase secret/service_role key in frontend code.**
- Anyone can see the non-private parts of the website, but the gallery requires an approved account.

## Supabase setup

### 1. Create a project
1. Visit https://supabase.com and sign in.
2. Create a new project and choose a strong database password.
3. Once it is ready, open **Project Settings → API** (or **API Keys**).
4. Copy the **Project URL** and the **publishable key** (or legacy `anon` key). Do not copy a `service_role` or secret key.

### 2. Configure the two approved email addresses
1. Open `supabase-setup.sql`.
2. Replace `YOUR_EMAIL@example.com` with your email address.
3. Replace `AVI_EMAIL@example.com` with Avi's email address.
4. Keep these addresses private; they are used to restrict gallery access.
5. In Supabase, open **SQL Editor → New query**, paste the edited SQL, and click **Run**.

### 3. Create the two accounts
1. In Supabase, open **Authentication → Providers → Email** and make sure Email is enabled.
2. In **Authentication → URL Configuration**, add your final GitHub Pages website URL to the allowed redirect URLs.
3. Open the website, enter your approved email and a strong password, then click **Create account**.
4. Repeat for Avi's approved email on her device.
5. If email confirmation is enabled, each person must confirm their email before signing in.

Do not share passwords with each other or send them to anyone. Each person should create their own account.

### 4. Connect the website
Open `index.html` and find:
```js
const SUPABASE_URL = 'YOUR_SUPABASE_PROJECT_URL';
const SUPABASE_PUBLISHABLE_KEY = 'YOUR_SUPABASE_PUBLISHABLE_KEY';
```
Replace those placeholders with the Project URL and publishable key from your Supabase dashboard. These are intended for browser use; access is restricted by the Storage policies you created.

### 5. Publish to GitHub Pages
Upload these files to the root of your GitHub repository:
- `index.html`
- `README.md`
- `supabase-setup.sql`

Then open **Settings → Pages**, choose **Deploy from a branch**, select `main` and `/(root)`, and save.

### 6. Test privacy
- Sign in with one of the two approved accounts: gallery should load.
- Sign in with any other email: the gallery should not be able to list or upload photos.
- Test upload and delete from both approved accounts.
- Keep the bucket private.

## Gallery limits
The SQL config limits each image to 8 MB and accepts JPG, PNG, WEBP and GIF. The website allows multiple images. The free Supabase plan has storage and bandwidth quotas, so check the current plan limits in your dashboard.
