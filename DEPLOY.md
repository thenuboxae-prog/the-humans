# Put The Humans online (Hostinger)

Everything runs on your Hostinger Business/Cloud plan:

- **Node.js web app:** the site, built from this GitHub repo (`server.js`).
- **MySQL database:** waitlist, founders and seat numbers. Tables are created automatically.
- **Email account** (`hello@jointhehumans.com`): sends waitlist welcomes, alerts to you, and founders' certificates.
- **PayPal:** takes payments (PayPal or card) and tells the site about refunds.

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
| `ADMIN_TOKEN` | a long random password (16+ characters): your admin dashboard password |
| `LEMONSQUEEZY_WEBHOOK_SECRET` | add it in step 6 |

Optional: `WAITLIST_WELCOME` = `off` to stop sending the "You're on the list" email to people who join.

These values stay private on Hostinger. They're never in the code, which is public on GitHub.

## 5. SSL and test
1. hPanel → **Security → SSL** → install the free SSL certificate for `jointhehumans.com`.
2. Open https://jointhehumans.com and join the waitlist with your own email. You should get:
   - "You're on the list. Welcome, human." at that address
   - "New waitlist sign-up" at your `NOTIFY_EMAIL`
3. Open the admin dashboard: https://jointhehumans.com/admin and sign in with your `ADMIN_TOKEN`.
4. If something fails, check the app's **deployment / runtime logs** in hPanel.

## 6. Payments (PayPal)
You need a **PayPal Business account**. It's free, and you can open it as an individual (sole proprietor): no company needed. If you have a personal account, you can upgrade it in PayPal's settings.

1. Log in at **developer.paypal.com** with that PayPal account → **Apps & Credentials**.
2. **Test first (Sandbox):** at the top, switch to **Sandbox** → **Create App** (name: The Humans, type: Merchant) → copy the **Client ID** and **Secret**. In hPanel, add:

   | Name | Value |
   |---|---|
   | `PAYPAL_ENV` | `sandbox` |
   | `PAYPAL_CLIENT_ID` | the Client ID |
   | `PAYPAL_CLIENT_SECRET` | the Secret |

   Redeploy. The page now shows **PayPal** and **Debit or Credit Card** buttons. Pay with a sandbox test buyer (developer.paypal.com → **Testing Tools → Sandbox Accounts**, use the *Personal* one) and check you get the welcome email and certificate.
3. **Webhook** (for refunds, chargebacks, and as a backup if a buyer closes the page right after paying): in your app → **Webhooks → Add Webhook**
   - URL: `https://jointhehumans.com/api/paypal-webhook`
   - Events: `Payment capture completed`, `Payment capture refunded`, `Payment capture reversed`
   - Save, copy the **Webhook ID**, add it in hPanel as `PAYPAL_WEBHOOK_ID`, then redeploy.
4. **Go live:** switch to **Live** at the top of developer.paypal.com → create the app again → set `PAYPAL_ENV` = `live` and paste the **live** Client ID and Secret → add the webhook again in Live and update `PAYPAL_WEBHOOK_ID` → redeploy.
5. **Clear your test seats** so real founders start at No. 0001: hPanel → Databases → phpMyAdmin → your database → SQL tab:
   ```sql
   DELETE FROM founders; ALTER TABLE founders AUTO_INCREMENT = 1;
   ```

Notes:
- The price is set on the server ($99, or `PRICE_USD` if you set it), so nobody can change it in the browser.
- PayPal charges a fee on each payment, higher for international ones. See PayPal's fees page for your country.
- PayPal doesn't handle sales tax or VAT for you (Lemon Squeezy did). Check what applies to you.
- Card payments without a PayPal account aren't offered in every country. Where they're not, buyers pay with PayPal.
- Refund from your PayPal account (Activity → the payment → Refund). A **full** refund deactivates the certificate automatically. A partial refund keeps the seat.
- Lemon Squeezy still works if you ever set it up (`LEMONSQUEEZY_WEBHOOK_SECRET`), but the page now uses PayPal.

Before paying, buyers type their **full name** (exactly as it appears on the certificate), **email** (where the certificate is sent) and **phone**. These are used instead of the PayPal account's name and email. The PayPal email is kept too, in the founders download.

When someone pays:
- They get the next seat number (#0001, #0002, …) and a unique **Founder ID** like `TH-0001-K7QM-3XRP`.
- They're emailed **"Welcome, Founding Human No. 0001"**, with their badge and a link to their personal certificate page. From there they can print it, save it as a PDF, or download the badge as PNG or SVG.
- The Founder ID is printed on their certificate and badge, with a QR code. Anyone can check a badge is real at **jointhehumans.com/verify**. A made-up or copied ID fails, and refunded seats stop passing.
- You get a **"New Founding Human"** email.
- If an email fails to send, PayPal's webhook retries and sends it later.
- A refund deactivates their certificate.

## 7. Admin dashboard

Go to **https://jointhehumans.com/admin** and sign in with your `ADMIN_TOKEN`. You stay signed in for 12 hours on that browser. Changing `ADMIN_TOKEN` in hPanel signs everyone out.

- **Live numbers**, refreshed every 10 seconds: Founding Humans, revenue, new today, waitlist, unfinished checkouts, refunds. A pop-up appears when someone new pays.
- **New founders per day** chart (last 30 days) and a **latest activity** feed.
- **Founders list**: search by name, email, phone, Founder ID or seat. Each founder has buttons for **Certificate**, **Badge**, **Verify** and **Resend email**.
- **Verify a certificate**: type a Founder ID or seat number to see whether it's real and active, and who it belongs to.
- **Print certificates**: choose a seat range (up to 200). It opens one page with all of them; Print → Save as PDF gives you one file.
- **Download lists** as CSV: founders, waitlist, unfinished checkouts.
- **Include test orders**: tick it to count sandbox purchases. Before going live, PayPal test orders are shown by default.

Too many wrong passwords from one connection locks sign-in for 15 minutes.

You can also download without signing in, using the token in the link:
Download founders: `https://jointhehumans.com/api/export?token=YOUR_ADMIN_TOKEN&list=founders`
Download checkouts (everyone who typed their details before paying, with paid yes/no, useful for following up): `https://jointhehumans.com/api/export?token=YOUR_ADMIN_TOKEN&list=checkouts`

## Running it elsewhere
Any server with Node.js 20+ and MySQL: run `npm install`, then `npm start`. It uses the `PORT` variable (default 3000) and the same environment variables.
