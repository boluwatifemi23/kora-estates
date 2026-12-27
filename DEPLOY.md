# Put Kora Estates live (free)

About 20 minutes. You need the GitHub repo you already push to, plus free Turso and Vercel accounts. Commands are for Windows cmd.

## 1. Create the Turso database

1. Open https://app.turso.tech and sign in with GitHub.
2. Press **Create Database**. Name it `kora-estates` and pick **AWS EU Central (Frankfurt)**. That's where the app will run on Vercel, so it stays fast.
3. Open the database. Copy its **URL** (it starts with `libsql://`).
4. Press **Create Token**. Choose **Never expire** and **Read & Write**, then copy the token. You only see it once.

## 2. Fill the live database from your laptop

Open `.env.local` and add the two Turso lines. Keep the rest:

```
DATABASE_URL=libsql://kora-estates-yourname.aws-eu-central-1.turso.io
DATABASE_AUTH_TOKEN=eyJhbGciOi...
```

Then run:

```
cd /d C:\Users\Hello\kora-estates
npm run db:setup
```

You should see `Database: Turso (live)`, then `205 leads, 205 deals`. It takes about a minute from Lagos.

To work on the local copy again later, put a `#` in front of those two lines.

## 3. Make the secret for the nightly reset

```
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Copy what it prints. That's your `CRON_SECRET`.

## 4. Deploy on Vercel

1. Open https://vercel.com/new and import `boluwatifemi23/kora-estates`.
2. Leave the build settings as they are. Name the project `kora-estates`, which gives you https://kora-estates.vercel.app if that name is free.
3. Open **Environment Variables** and add these, each copied from your `.env.local`:

   | Name | Value |
   |---|---|
   | `DATABASE_URL` | the Turso URL |
   | `DATABASE_AUTH_TOKEN` | the Turso token |
   | `HUBSPOT_TOKEN` | your HubSpot private app token |
   | `RESEND_API_KEY` | your Resend key |
   | `OWNER_EMAIL` | the email you signed up to Resend with |
   | `CRON_SECRET` | the text from step 3 |

4. Press **Deploy**.

Links in emails (confirm, unsubscribe) use the live address on their own. You don't need to set it.

## 5. Check the nightly reset

`vercel.json` asks Vercel to call `/api/cron/reset` every night at 02:00 UTC (3am in Lagos). Each run:

- removes the demo's contacts and deals from HubSpot
- puts every lead, deal, message and setting back to Saturday 9 January, 9am

To check it: in Vercel, open the project, then **Settings**, then **Cron Jobs**. You should see `/api/cron/reset`; press **Run** once.

The free plan runs crons once a day, and only roughly on the hour, which is fine for a nightly reset.

## 6. Try it live

1. Open the live site, make an enquiry with **your own email**, and watch the confirmation arrive.
2. Open `/console`. The tour invitation appears on the first visit.
3. In HubSpot, the new contact and deal appear within a few seconds.

## If something goes wrong

| What you see | What to do |
|---|---|
| The build fails on Vercel | Open the build log. Then run `npm run build` on your laptop; the same error will show there. |
| The site loads but the console is empty | `DATABASE_URL` or `DATABASE_AUTH_TOKEN` is missing or mistyped in Vercel. Fix it, then **Redeploy**. |
| The HubSpot page says "not connected" | `HUBSPOT_TOKEN` isn't set in Vercel. |
| Emails show "Shown here" instead of sending | `RESEND_API_KEY` or `OWNER_EMAIL` is missing in Vercel. |
| The cron run says "Unauthorised" | `CRON_SECRET` in Vercel is missing. Vercel sends it for you; you don't call the route yourself. |

Never paste tokens or keys into chat or commit them to GitHub. `.env.local` is ignored by git.
