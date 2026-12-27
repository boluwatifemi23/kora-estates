import type { Metadata, Viewport } from "next";
import "@fontsource-variable/fraunces";
import "@fontsource-variable/manrope";
import "./globals.css";
import { Providers } from "@/components/Providers";

export const metadata: Metadata = {
  title: { default: "Kora Estates · Land and homes in Lagos", template: "%s · Kora Estates" },
  description: "Plots and homes in Ibeju-Lekki, Epe, Ajah and Sangotedo. A demo lead-to-sale system: enquiries go into HubSpot and are followed up automatically.",
};
export const viewport: Viewport = { themeColor: "#2b1640", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-NG" suppressHydrationWarning>
      <body className="min-h-dvh" suppressHydrationWarning>
        <a href="#main" className="sr-only z-[100] rounded-xl bg-lime-400 px-4 py-3 font-semibold text-plum-950 focus:not-sr-only focus:fixed focus:left-3 focus:top-3">Skip to main content</a>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
