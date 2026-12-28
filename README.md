# Kora Estates: lead-to-sale system

A demo property developer website whose enquiries are scored, assigned to sales agents and followed up automatically, with a real HubSpot CRM connection (from Stage 2).

**Current zip:** `kora-estates-stage7.zip`

## Run it on your laptop (Windows cmd)

```
cd /d C:\Users\Hello
tar -xf "%USERPROFILE%\Downloads\kora-estates-stage7.zip" -C .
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

## Stage 2: HubSpot

- **Every enquiry goes to HubSpot** as a contact with a linked deal: name, phone, email, score, grade, agent, estate, source, amount, stage, payment plan and inspection time. A returning buyer updates the same contact instead of creating a duplicate.
- **Saved first, sent second.** The enquiry is stored in our database, the buyer sees the thank-you page, then the app sends it to HubSpot. If HubSpot is busy (429) or down, it waits and retries after 1, 5 and 30 minutes. A bad request is marked failed with HubSpot's own error message.
- **HubSpot page** (`/console/hubspot`): connection status, a log of every API call with timings and links into HubSpot, the free-plan contact count, and buttons to:
  - **Sync now:** send anything waiting and read back stage changes made directly in HubSpot
  - **Send 25 demo buyers:** fill HubSpot with realistic records to look at
  - **Retry:** resend anything that failed or was saved before the token was added
  - **Remove Kora records:** delete every contact and deal the app created
- **Free plan rules:** 8 custom properties (of 10), agents stored as a property (the plan has 2 users), and our stages mapped onto HubSpot's one deal pipeline.
- Works without a token: enquiries are kept and marked "Not sent", ready to retry.

### Connect your HubSpot account

1. In HubSpot, go to Settings, then Integrations, then **Private apps** (it may be called **Legacy apps**). Create an app called Kora Estates.
2. Give it these scopes: `crm.objects.contacts.read`, `crm.objects.contacts.write`, `crm.objects.deals.read`, `crm.objects.deals.write`, `crm.schemas.contacts.write`, `crm.schemas.deals.write`.
3. Copy the access token into `.env.local` in this folder:
   ```
   HUBSPOT_TOKEN=pat-eu1-...
   ```
4. Run the one-time setup, then start the app:
   ```
   npm run hubspot:setup
   npm run dev
   ```
5. Open http://localhost:3000/console/hubspot and press **Send 25 demo buyers**, then make an enquiry on the website and watch it arrive.

## Stage 3: the sales console

Open http://localhost:3000/console. Use **Viewing as** (top right) to switch between:

- **Zainab Bello, Head of Sales:** the whole team's queue, every lead and deal, and can reassign leads.
- **Kunle Adeyemi or Ifeoma Nwosu, agents:** only their own buyers. Opening another agent's lead is blocked.
- **Tobi Akande, Marketing:** sees everything, changes nothing.

What's in it:

- **Today:** the to-do list, most urgent first. "Do now" holds late first calls, first calls due, inspections today, inspections waiting to be marked and offers to send. "Follow up" holds offers to chase, quiet leads and upcoming inspections. Stat cards sit on top, and the manager also gets a team panel and the open pipeline value. Two first calls are late when the demo starts.
- **Leads:** search by name, phone or email, and filter by grade, stage, estate, source and agent. It shows as a table on a laptop and as cards on a phone.
- **Lead page:**
  - contact details, budget, timeline, source and the score with its reasons
  - the deal's stage bar (click to move it; closing as lost needs a reason)
  - inspections, with "They came" and "They didn't come" buttons
  - the full timeline
- **Actions on the lead page:**
  - **Call:** tap to call, then log how it went. A reached call stops the first-call timer and moves the deal to Contacted.
  - **WhatsApp:** six ready messages, filled in with the buyer's name, estate, price and next inspection. One tap opens WhatsApp with the text ready, and the timeline records it.
  - **Inspection:** book a slot. The deal moves to Inspection booked.
  - **Note**, and **Reassign** (manager only, with a reason).
- **Pipeline:** a board by stage with totals and win chances, plus open value, forecast and won in the last 30 days. Drag cards between stages, or drop one on Lost and pick a reason. On a phone, each card has a "Move to" menu. Filter by estate.
- Every change is written to the timeline and queued for HubSpot.

## Stage 4: automation

- **Demo clock** (bottom of the sidebar; on phones, the 1h and 1d buttons at the top): **+1 hour** and **+1 day** move time forward in working time (Monday to Saturday, 8am to 6pm, skipping Sundays and holidays), and every rule that falls due runs. A message tells you what the system did. **Reset demo** puts everything back to Saturday 9 January, 9am. Two first calls are already late when the demo starts.
- **First-call rule:** Hot leads must be called within 1 working hour, Warm within 4, Cold within 1 working day.
  - When the time passes, the agent gets a reminder.
  - At twice the time, the lead moves to the next agent.
  - After two moves, it goes to Zainab, the sales manager.
  - A reached call, a booked inspection or a closed deal stops the timers.
- **Email sequences:**
  - Hot: day 0, 1, 3 and 7
  - Warm: day 0, 2, 5 and 10
  - Cold: day 0, 7 and 21
  - The welcome email goes out the moment someone enquires.
  - A sequence stops when the agent reaches them, they book an inspection, the deal closes or they unsubscribe.
- **Inspections:** a confirmation when booked, a reminder at 4pm the day before and another at 7am on the day, by email and WhatsApp. Marking "They didn't come" sends a missed-inspection email and moves the deal back to Contacted.
- **Messages page:** every email and WhatsApp message with a preview exactly as the buyer sees it, alerts to staff, and an **Automation log** of every rule that ran.
- **Unsubscribe** link in every buyer email (signed, so it can't be faked).
- **Real email, to you only:** emails are shown on screen unless you add a Resend key. With it, emails to your own address arrive for real. Resend's free test sender can only email its account owner, and the app keeps to that too. There is a cap of 90 a day.

### Turn on real email

1. Sign up free at https://resend.com with your Gmail, then create an API key (API Keys, then Create).
2. Add to `.env.local`:
   ```
   RESEND_API_KEY=re_...
   OWNER_EMAIL=the-gmail-you-signed-up-with@gmail.com
   ```
3. Restart `npm run dev`, then enquire on the website using that Gmail. The welcome email arrives in seconds. Book an inspection too, then move the clock to get the reminders.

## Stack

Next.js 16, React 19, TypeScript, Tailwind CSS 4, Drizzle ORM with libSQL (a local file, Turso when live), Motion, Fraunces and Manrope fonts.

Kora Estates, its estates, staff and buyers are fictional. Prices are illustrative.

## Stage 5: dashboard, exports and settings

- **Dashboard** (`/console/dashboard`, manager and marketing): enquiries, enquiry-to-deposit rate, median speed to first call, no-show rate and a weighted forecast. Charts for enquiries per week by source, how far buyers get, forecast by stage and lost reasons. Tables for sources, agents and estates, each with **Export to Excel**. Switch between 30 and 60 days.
- **Leads export**: the Leads page exports whatever the current filters show.
- **Settings** (`/console/settings`): first-call time limits, lead scoring (with a live "try it on a buyer" preview and an option to rescore every open lead), agent availability (away agents are skipped for new leads) and the wording of every automatic email, with merge fields `{first} {agent} {estate} {area} {price} {slot}`.
- **Audit log**: every settings change is recorded with who, what and when, and can be exported.
- Only Zainab (manager) can change settings. Tobi (marketing) can read them. Agents don't see Dashboard or Settings.

## Stage 6: tour, accessibility and going live

- **Guided tour**: nine steps through Today, the demo clock, a lead, the pipeline, messages, the dashboard, settings, HubSpot and View as. It opens from **Tour** in the console header, from the website's demo bar, or from the invitation on the first visit. It works on phones, closes with Esc, and switches to the manager's view.
- **Accessibility**: every page passes axe-core (WCAG 2.1 A and AA plus best practice) at desktop and phone sizes. Focus rings show on light and dark backgrounds, there is a skip link, every button has a name, and animations respect "reduce motion".
- **Nightly reset**: `/api/cron/reset` (protected by `CRON_SECRET`) clears the demo's HubSpot records and reloads the demo data. `vercel.json` runs it at 3am Lagos time and runs the app in Frankfurt, next to the Turso database.
- **Going live**: see [DEPLOY.md](DEPLOY.md).

## Showcase page

`/case-study` is a public "How it was built" page for employers: the problem, what was built, the stack, and 15 screenshots from the live system (buyer journey, real emails, sales console, HubSpot CRM setup and dashboard), each opening full size. It links to the live site, the console tour, the case study PDF (`/cs/Kora_Estates_Case_Study.pdf`), LinkedIn and email. The demo bar and footer link to it.
