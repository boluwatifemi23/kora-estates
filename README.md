# Kora Estates: lead-to-sale system

A demo property developer website whose enquiries are scored, assigned to sales agents and followed up automatically, with a real HubSpot CRM connection (from Stage 2).

**Current zip:** `kora-estates-stage1.zip`

## Run it on your laptop (Windows cmd)

```
cd /d C:\Users\Hello
tar -xf "%USERPROFILE%\Downloads\kora-estates-stage1.zip" -C .
cd kora-estates
npm install
npm run db:setup
npm run dev
```

Open http://localhost:3000. `npm run db:setup` builds the local database (`local.db`) with demo data and can be run any time to reset it.

## Stage 1: the website

- **Home:** animated hero, the four estates, payment plan calculator, how buying works, and the enquiry form.
- **Estate pages** (`/estates/kora-gardens`, `kora-bay`, `kora-heights`, `kora-court`): drawn site plans, prices, features, drive times, a calculator and a form for that estate.
- **Enquiry form:** checks every field, cleans up Nigerian phone numbers, records where the buyer came from (UTM tags, referral codes), asks for consent, and can book an inspection slot (Saturdays 10am and 1pm, Wednesdays 11am, 8 people per slot).
- **Behind the form:** each enquiry is scored out of 100, graded Hot, Warm or Cold, given to the next agent in turn, and gets a deal and a first-call timer. A repeat enquiry updates the same buyer and keeps their agent.
- **Sales console preview** (`/console`): the latest enquiries with score, agent, stage and first-call timer. The full console comes in Stage 3.
- **Demo clock:** the app runs on Saturday 9 January 2027, 9:00am.

## Stack

Next.js 16, React 19, TypeScript, Tailwind CSS 4, Drizzle ORM with libSQL (a local file, Turso when live), Motion, Fraunces and Manrope fonts.

Kora Estates, its estates, staff and buyers are fictional. Prices are illustrative.
