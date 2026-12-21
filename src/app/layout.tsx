import type { Metadata, Viewport } from "next";
import "./globals.css";
import { SessionProvider } from "@/components/Session";
import { Header } from "@/components/Header";
import { SiteFooter } from "@/components/SiteFooter";
import { DemoNotifications } from "@/components/DemoNotifications";
import { ReviewGate } from "@/components/ReviewGate";
import { HelpButton } from "@/components/HelpButton";
import { siteUrl } from "@/lib/server/env";
import { THEME_SCRIPT } from "@/lib/theme";
import { ThemeToggle } from "@/components/ThemeToggle";
import { body, display } from "@/lib/fonts";
import { JsonLd } from "@/components/JsonLd";
import { organizationSchema, websiteSchema } from "@/lib/schema";
import { METADATA_LOGO_URL } from "@/lib/logo";

const SITE = "Srijan";
const TAGLINE = "Srijan — the creator economy of India";
const DESCRIPTION = "Hire verified Indian creators, book a same-day video shoot, or run an influencer campaign — at a fixed price, with payouts in 48–72 hours.";

/** Falls back to the production domain so canonical and social URLs still resolve in preview builds. */
const baseUrl = siteUrl() || "https://srijanclub.in";

export const metadata: Metadata = {
  metadataBase: new URL(baseUrl),
  // Every page sets a short title; this wraps it, so "Book a service" renders as "Book a service — Srijan".
  title: { default: TAGLINE, template: `%s — ${SITE}` },
  description: DESCRIPTION,
  applicationName: SITE,
  icons: {
    icon: { url: METADATA_LOGO_URL, type: "image/jpeg", sizes: "1600x1600" },
    apple: { url: "/apple-icon.png", type: "image/png", sizes: "180x180" },
  },
  alternates: { canonical: "/" },
  openGraph: { type: "website", siteName: SITE, title: TAGLINE, description: DESCRIPTION, url: "/", locale: "en_IN" },
  twitter: { card: "summary_large_image", title: TAGLINE, description: DESCRIPTION },
};

export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#8000ff" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" data-theme="light" suppressHydrationWarning className={`${display.variable} ${body.variable}`}>
      <head>
        {/* Applies the saved theme before first paint, so there's no flash of the wrong one. */}
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
        {/* Who Srijan is, on every page. "Srijan" is a name several other organisations use, so
            this is what tells a search engine which one a page belongs to. */}
        <JsonLd data={organizationSchema(baseUrl)} />
        <JsonLd data={websiteSchema(baseUrl)} />
      </head>
      <body>
        <SessionProvider>
          <Header />
          <ThemeToggle floating />
          <DemoNotifications />
          <main>{children}</main>
          <SiteFooter />
          <HelpButton />
          <ReviewGate />
        </SessionProvider>
      </body>
    </html>
  );
}
