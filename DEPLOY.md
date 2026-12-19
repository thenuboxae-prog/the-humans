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

## 3b. Get every sign-up by email (free)
1. Sign up at **resend.com** using the Gmail address you want sign-ups sent to.
2. In Resend, go to **API Keys → Create API key** (permission: *Sending access*) and copy it (starts with `re_`).
3. In Vercel, go to **Settings → Environment Variables** and add:
   - `RESEND_API_KEY` = the key you copied
   - `WAITLIST_NOTIFY_EMAIL` = your Gmail address (must be the same email you signed up to Resend with)
4. Redeploy. Every new sign-up now lands in your inbox with their name, email and country. Hit **Reply** to write to them directly.

Your email is only stored in Vercel's private settings, never in the code, so it stays off your public GitHub repo and away from spam bots.
Emails come from `onboarding@resend.dev` at first. Check your Spam folder the first time and mark it "Not spam".
Once `jointhehumans.com` is set up, you can verify it in Resend and add `WAITLIST_FROM_EMAIL` = `The Humans <hello@jointhehumans.com>`.

The database (step 3) is still worth adding: it blocks duplicates and spam floods, and lets you download everyone as a spreadsheet. If you skip it, sign-ups still reach your email.

## 4. Add your private export password
1. In the project, go to **Settings → Environment Variables**.
2. Add `ADMIN_TOKEN` with a long random value (at least 16 characters, like a strong password). Keep it secret.
3. Go to **Deployments** → on the latest one, click **⋯ → Redeploy**, so the new settings are used.

## 5. Test it
- Open your site, enter your email in "Join the waitlist" → you should see "You're on the list. Welcome, human."
- Download everyone who signed up (opens a CSV you can open in Excel or Google Sheets):
  `https://YOUR-SITE/api/export?token=YOUR_ADMIN_TOKEN`
- Once 10 or more people have joined, the page shows "N humans are already on the waitlist." under the form.

## 6. Take payments with Lemon Squeezy
You can sign up as an individual. No company needed.

1. Sign up at lemonsqueezy.com and create a store (for example `thehumans`). Complete identity verification and add your payout method (bank or PayPal) under **Settings → Payouts**.
2. **Products → New product**: name it "Founding Member: The Humans", price **$99**, single payment. Under *Confirmation modal*, set the button link to `https://YOUR-SITE/?welcome=1`.
3. Open the product, click **Share**, and copy the checkout link (it looks like `https://thehumans.lemonsqueezy.com/buy/...`).
4. In `landing/index.html`, paste it into `checkoutUrl` in the `CONFIG` block. The "Claim my founding seat" button now opens the checkout on top of your page.
5. Give each founder a seat number automatically: **Settings → Webhooks → +**
   - URL: `https://YOUR-SITE/api/lemonsqueezy-webhook`
   - Signing secret: type a long random password
   - Events: tick `order_created` and `order_refunded`
6. In Vercel, **Settings → Environment Variables**, add `LEMONSQUEEZY_WEBHOOK_SECRET` with the same signing secret, then redeploy.
   - Optional: `LEMONSQUEEZY_VARIANT_ID` = your product's variant ID, so other products you sell later aren't counted.
   - To try it with Lemon Squeezy's **test mode**, add `LEMONSQUEEZY_COUNT_TEST_ORDERS` = `true`. Remove it before launch.
     Test orders stay in the database, so clear them before launch (ask Claude, or delete the `founders:*` keys in the Upstash console).

Each paid order gets the next seat number (#0001, #0002, …). Refunds are marked in the list, and their seat number is not reused.
The page never shows how many people have paid. Only you can see that, in the export below.
Download your founders with seat numbers and emails:
`https://YOUR-SITE/api/export?token=YOUR_ADMIN_TOKEN&list=founders`

## 7. Connect your domain
1. Buy `jointhehumans.com` at a registrar (Namecheap, Cloudflare, GoDaddy, etc.).
2. In Vercel: **Settings → Domains → Add** `jointhehumans.com`, then follow the DNS instructions it shows at your registrar.

## Updating the page
Edit the `CONFIG` block at the bottom of `landing/index.html`:
- `checkoutUrl`: your Lemon Squeezy checkout link (empty = the button points to the waitlist).
- `contactEmail`: the email people can write to.
Upload the changed file to GitHub and Vercel redeploys automatically.

Note: opening `index.html` directly from your computer can't save to the database. In that case the form opens an email instead. It saves properly once the site is on Vercel.
