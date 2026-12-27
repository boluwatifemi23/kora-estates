import { Footer } from "@/components/site/Footer";
import { DemoBar, Header } from "@/components/site/Header";

export const metadata = { title: "Privacy note" };

export default function Privacy() {
  const H = ({ children }: { children: React.ReactNode }) => <h2 className="display mt-10 text-2xl font-semibold text-plum-800">{children}</h2>;
  return (
    <>
      <DemoBar />
      <Header />
      <main id="main" className="mx-auto max-w-3xl px-4 py-16 text-[17px] leading-relaxed text-ink/80 sm:px-6">
        <h1 className="display text-5xl font-semibold text-plum-800">Privacy note</h1>
        <p className="mt-4">Kora Estates is a fictional developer, and this website is a demo. This note explains what happens to details you type into the enquiry form, in line with the Nigeria Data Protection Act 2023.</p>
        <H>What we collect</H>
        <p>Your name, phone number, email (if you give it), the estate you're interested in, your budget, timeline and payment preference, and any message. We also note how you found us, such as an advert link.</p>
        <H>Why</H>
        <p>Only to answer your enquiry: an agent calls you, sends information about the estate, and books and reminds you about inspections. We never sell your details.</p>
        <H>Where it goes</H>
        <p>Your enquiry is stored in this app's database and in a HubSpot CRM account. Emails are sent through Resend. In this demo, real emails go only to the site owner's own address; all other emails are shown on screen instead of being sent.</p>
        <H>How long we keep it</H>
        <p>The demo resets every night, which deletes enquiries from the app and from HubSpot.</p>
        <H>Your choices</H>
        <p>You can unsubscribe from emails with the link in any email, and ask for your details to be deleted at any time.</p>
      </main>
      <Footer />
    </>
  );
}
