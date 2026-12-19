# Put The Humans online

The site is already on GitHub (`thenuboxae-prog/the-humans`). Choose where to host it:

- **A. Hostinger** (Business or Cloud web hosting): your own server. Recommended for you.
- **B. Vercel** (free): the other option, at the end of this guide.

You set the same **settings (environment variables)** on either one. They're listed in step 2.

---

## A. Hostinger (Business / Cloud hosting)

### 1. Create the Node.js app from GitHub
1. Log in to **hPanel** → **Websites** → **Add Website** → choose **Node.js web app**.
2. Choose **Import from GitHub**, connect your GitHub account, and pick the repository **the-humans**, branch **main**.
3. Check the settings Hostinger fills in, and set them like this if needed:
   - Framework: **Other** (or Express)
   - Root directory: `/` (the top of the repo, leave as is)
   - Node.js version: **20** or **22**
   - Build command: leave empty
   - Entry file: `server.js`
4. Pick your domain (`jointhehumans.com`, or the temporary address Hostinger offers) and click **Deploy**.

Every time a change is pushed to `main` on GitHub, Hostinger redeploys the site automatically.

### 2. Add the settings (environment variables)
In the app's Node.js dashboard, open **Environment variables** → **Add environment variable**, add these, then **redeploy**:

| Name | Value | What it does |
|---|---|---|
| `RESEND_API_KEY` | your Resend key, starts with `re_` (step 3) | Emails you each sign-up |
| `WAITLIST_NOTIFY_EMAIL` | your Gmail address | Where sign-ups are sent |
| `UPSTASH_REDIS_REST_URL` | from Upstash (step 4) | Saves sign-ups and seat numbers |
| `UPSTASH_REDIS_REST_TOKEN` | from Upstash (step 4) | Same |
| `ADMIN_TOKEN` | a long random password (16+ characters) | Lets you download your lists |
| `LEMONSQUEEZY_WEBHOOK_SECRET` | the signing secret you choose (step 6) | Gives founders seat numbers |

These values stay private on Hostinger. They're never in the code, so your email and keys stay off the public GitHub repo.

### 3. Get every sign-up by email (Resend, free)
1. Sign up at **resend.com** with **your Gmail address**.
2. **API Keys → Create API key** (permission: *Sending access*) → copy it.
3. Add it as `RESEND_API_KEY` (step 2), and set `WAITLIST_NOTIFY_EMAIL` to the same Gmail address.

Emails come from `onboarding@resend.dev` at first. Check Spam the first time and mark it "Not spam".
Later, verify `jointhehumans.com` in Resend and add `WAITLIST_FROM_EMAIL` = `The Humans <hello@jointhehumans.com>`.

### 4. Add the database (Upstash, free)
Strongly recommended: it blocks duplicates and spam floods, gives founders seat numbers, and lets you download everyone as a spreadsheet.
1. Sign up at **upstash.com** → **Create Database** (Redis, free plan, pick the region closest to your Hostinger server).
2. On the database page, find **REST API** and copy **UPSTASH_REDIS_REST_URL** and **UPSTASH_REDIS_REST_TOKEN**.
3. Add both in step 2.

### 5. Test it
- Open your site and join the waitlist with your own email. You should see "You're on the list. Welcome, human." and get an email.
- Download everyone who signed up (a spreadsheet for Excel or Google Sheets):
  `https://YOUR-SITE/api/export?token=YOUR_ADMIN_TOKEN`
- If something doesn't work, open the app's **Deployment logs** in hPanel and send me what it says.

### 6. Take payments with Lemon Squeezy
You can sign up as an individual. No company needed.
1. Sign up at lemonsqueezy.com, create a store, verify your identity, and add your payout method (bank or PayPal) under **Settings → Payouts**.
2. **Products → New product**: "Founding Member: The Humans", **$99**, single payment. Under *Confirmation modal*, set the button link to `https://YOUR-SITE/?welcome=1`.
3. Open the product → **Share** → copy the checkout link (`https://….lemonsqueezy.com/buy/...`) and send it to Claude, or paste it into `checkoutUrl` in the `CONFIG` block of `landing/index.html`.
4. **Settings → Webhooks → +**
   - URL: `https://YOUR-SITE/api/lemonsqueezy-webhook`
   - Signing secret: a long random password. Add the same value as `LEMONSQUEEZY_WEBHOOK_SECRET` (step 2).
   - Events: `order_created` and `order_refunded`
5. Optional settings:
   - `LEMONSQUEEZY_VARIANT_ID` = your product's variant ID, so other products you sell later aren't counted.
   - `LEMONSQUEEZY_COUNT_TEST_ORDERS` = `true` to try it in Lemon Squeezy's test mode. Remove it before launch, and clear the test orders (the `founders:*` keys in the Upstash console).

Each paid order gets the next seat number (#0001, #0002, …). The page never shows how many people have paid. Only you can see that:
`https://YOUR-SITE/api/export?token=YOUR_ADMIN_TOKEN&list=founders`

### 7. Domain and SSL
- If `jointhehumans.com` is bought at Hostinger, pick it in step 1 and it's connected for you.
- If it's bought elsewhere, add it in hPanel and point its nameservers (or A record) to Hostinger as hPanel shows.
- Turn on the free SSL certificate in hPanel (**Security → SSL**) so the site opens with `https://`.

---

## B. Vercel (free option)
1. vercel.com → **Add New → Project** → import **the-humans**.
2. Set **Root Directory** to `landing`, Framework Preset **Other**, then **Deploy**.
3. **Storage** tab → **Create Database** → **Upstash for Redis** (free) → connect it. Vercel adds the database keys for you.
4. **Settings → Environment Variables**: add the other settings from step A2, then redeploy.
5. **Settings → Domains** to connect `jointhehumans.com`.

---

## Updating the page
Edit the `CONFIG` block at the bottom of `landing/index.html`:
- `checkoutUrl`: your Lemon Squeezy checkout link (empty = the button points to the waitlist).
- `contactEmail`: the email people can write to.

Push the change to GitHub and the site redeploys automatically.

Opening `index.html` straight from your computer can't save sign-ups, so the form opens an email instead. It works properly once the site is online.

## Running it yourself (any server with Node.js 18+)
```bash
npm start
```
It listens on the `PORT` environment variable (default 3000) and reads the same settings as above.
