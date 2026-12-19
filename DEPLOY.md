# Put The Humans online (Hostinger)

Everything runs on your Hostinger Business/Cloud plan:

- **Node.js web app:** the site, built from this GitHub repo (`server.js`).
- **MySQL database:** waitlist, founders and seat numbers. Tables are created automatically.
- **Email account** (`hello@jointhehumans.com`): sends waitlist welcomes, alerts to you, and founders' certificates.
- **Lemon Squeezy:** takes payments and tells the site when someone pays.

## 1. Email account
hPanel → **Emails** → choose `jointhehumans.com` → **Create email account** → `hello@jointhehumans.com`, with a strong password.
Keep the password: it's `SMTP_PASS` below.
If the domain is on Hostinger, the email records (MX, SPF, DKIM) are set automatically. Check **Emails → DNS settings** and fix anything marked missing.

## 2. MySQL database
hPanel → **Websites → jointhehumans.com → Databases → MySQL Databases** → create a database and user, for example `humans`.
Hostinger adds a prefix, like `u123456789_humans`. Write down the **database name**, **username**, **password** and the **MySQL host** shown on that page (often `localhost`).

## 3. Node.js web app from GitHub
hPanel → **Websites → Add Website → Node.js web app → Import from GitHub** → repository **thenuboxae-prog/the-humans**, branch **main**.

| Setting | Value |
|---|---|
| Framework | Other (or Express) |
| Root directory | `/` |
| Node.js version | 22 (or 20; not 18) |
| Build / install | default (`npm install`) |
| Entry file | `server.js` |
| Domain | `jointhehumans.com` |

Every push to `main` redeploys automatically.

## 4. Environment variables
In the Node.js app → **Environment variables**, add these, then **redeploy**:

| Name | Value |
|---|---|
| `SITE_URL` | `https://jointhehumans.com` |
| `DB_HOST` | MySQL host from step 2 (often `localhost`) |
| `DB_NAME` | e.g. `u123456789_humans` |
| `DB_USER` | e.g. `u123456789_humans` |
| `DB_PASSWORD` | the database password |
| `SMTP_HOST` | `smtp.hostinger.com` |
| `SMTP_PORT` | `465` |
| `SMTP_USER` | `hello@jointhehumans.com` |
| `SMTP_PASS` | the email account password |
| `NOTIFY_EMAIL` | your personal email (where alerts about sign-ups and founders go) |
| `ADMIN_TOKEN` | a long random password (16+ characters) for downloading your lists |
| `LEMONSQUEEZY_WEBHOOK_SECRET` | add it in step 6 |

Optional: `WAITLIST_WELCOME` = `off` to stop sending the "You're on the list" email to people who join.

These values stay private on Hostinger. They're never in the code, which is public on GitHub.

## 5. SSL and test
1. hPanel → **Security → SSL** → install the free SSL certificate for `jointhehumans.com`.
2. Open https://jointhehumans.com and join the waitlist with your own email. You should get:
   - "You're on the list. Welcome, human." at that address
   - "New waitlist sign-up" at your `NOTIFY_EMAIL`
3. Download the waitlist: `https://jointhehumans.com/api/export?token=YOUR_ADMIN_TOKEN`
4. If something fails, check the app's **deployment / runtime logs** in hPanel.

## 6. Payments (Lemon Squeezy)
1. Create your store and a **$99** product "Founding Member: The Humans". Under *Confirmation modal*, set the button link to `https://jointhehumans.com/?welcome=1`.
2. **Share** → copy the checkout link → put it in `checkoutUrl` in the `CONFIG` block at the bottom of `landing/index.html` (or send it to Claude).
3. **Settings → Webhooks → +**
   - URL: `https://jointhehumans.com/api/lemonsqueezy-webhook`
   - Signing secret: a long random password. Add it as `LEMONSQUEEZY_WEBHOOK_SECRET` and redeploy.
   - Events: `order_created`, `order_refunded`
4. Optional: `LEMONSQUEEZY_VARIANT_ID` (count only this product), and `LEMONSQUEEZY_COUNT_TEST_ORDERS` = `true` while testing in test mode. Remove it before launch, and delete test rows from the `founders` table (hPanel → phpMyAdmin).

When someone pays:
- They get the next seat number (#0001, #0002, …) and a unique **Founder ID** like `TH-0001-K7QM-3XRP`.
- They're emailed **"Welcome, Founding Human No. 0001"**, with their badge and a link to their personal certificate page. From there they can print it, save it as a PDF, or download the badge as PNG or SVG.
- The Founder ID is printed on their certificate and badge, with a QR code. Anyone can check a badge is real at **jointhehumans.com/verify**. A made-up or copied ID fails, and refunded seats stop passing.
- You get a **"New Founding Human"** email.
- If an email fails to send, the next retry from Lemon Squeezy sends it.
- A refund deactivates their certificate.

Download founders: `https://jointhehumans.com/api/export?token=YOUR_ADMIN_TOKEN&list=founders`

## Running it elsewhere
Any server with Node.js 20+ and MySQL: run `npm install`, then `npm start`. It uses the `PORT` variable (default 3000) and the same environment variables.
