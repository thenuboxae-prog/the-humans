# Put The Humans online (Vercel + free waitlist database)

About 15 minutes. You need a free GitHub account and a free Vercel account.

## 1. Put the project on GitHub
1. Create a new repository on GitHub (private is fine), for example `the-humans`.
2. Upload the contents of this `humans-community` folder to it (GitHub's "Add file → Upload files" works).

## 2. Create the site on Vercel
1. Go to vercel.com → **Add New → Project** → import your GitHub repository.
2. Set **Root Directory** to `landing`. Leave Framework Preset as **Other**.
3. Click **Deploy**. The site is live on a `*.vercel.app` address.

## 3. Add the waitlist database (free)
1. In your Vercel project, open the **Storage** tab → **Create Database** → choose **Upstash for Redis** (free plan).
2. Connect it to this project. Vercel adds the keys (`KV_REST_API_URL`, `KV_REST_API_TOKEN`) for you.

## 4. Add your private export password
1. In the project, go to **Settings → Environment Variables**.
2. Add `ADMIN_TOKEN` with a long random value (at least 16 characters, like a strong password). Keep it secret.
3. Go to **Deployments** → on the latest one, click **⋯ → Redeploy**, so the new settings are used.

## 5. Test it
- Open your site, enter your email in "Join the waitlist" → you should see "You're on the list. Welcome, human."
- Download everyone who signed up (opens a CSV you can open in Excel or Google Sheets):
  `https://YOUR-SITE/api/export?token=YOUR_ADMIN_TOKEN`
- Once 10 or more people have joined, the page shows "N humans are already on the waitlist." under the form.

## 6. Connect your domain
1. Buy `jointhehumans.com` at a registrar (Namecheap, Cloudflare, GoDaddy, etc.).
2. In Vercel: **Settings → Domains → Add** `jointhehumans.com`, then follow the DNS instructions it shows at your registrar.

## Updating the page
Edit the `CONFIG` block at the bottom of `landing/index.html`:
- `foundersJoined`: set this to your Buy Me a Coffee supporter count after people pay.
- `buyMeACoffeeUrl`: your Buy Me a Coffee page link.
- `contactEmail`: the email people can write to.
Upload the changed file to GitHub and Vercel redeploys automatically.

Note: opening `index.html` directly from your computer can't save to the database. In that case the form opens an email instead. It saves properly once the site is on Vercel.
