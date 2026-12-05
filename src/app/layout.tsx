import type { Metadata, Viewport } from "next";
import { Suspense, type ReactNode } from "react";
import { Preloader, preloaderBootScript } from "@/components/loader/Preloader";
import { SITE } from "@/config/site";
import { IntlRoot } from "@/i18n/IntlRoot";
import { fontVariables } from "@/lib/fonts";
import "@/assets/fonts/onest.css";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  title: {
    default: `${SITE.name} — ${SITE.tagline}`,
    template: `%s · ${SITE.name}`,
  },
  description: SITE.description,
  applicationName: SITE.name,
  openGraph: {
    type: "website",
    locale: SITE.locale,
    siteName: SITE.name,
    title: `${SITE.name} — ${SITE.tagline}`,
    description: SITE.description,
    url: "/",
  },
  twitter: { card: "summary_large_image", title: `${SITE.name} — ${SITE.tagline}`, description: SITE.description },
};

export const viewport: Viewport = {
  themeColor: "#f1eee4",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="uz" className={fontVariables} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: preloaderBootScript }} />
      </head>
      <body>
        <Preloader />
        {/* Til so'rovdan (cookie/Accept-Language) aniqlanadi — Cache Components'da shu sababli Suspense ichida. */}
        <Suspense fallback={null}>
          <IntlRoot>{children}</IntlRoot>
        </Suspense>
      </body>
    </html>
  );
}
