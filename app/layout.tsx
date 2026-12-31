import type { Metadata } from "next";
import "./globals.css";
import "swiper/css";
import "swiper/css/navigation";
import { StoreProvider } from "@/context/StoreContent";
import Script from "next/script";

export const metadata: Metadata = {
  title:
    process.env.NEXT_PUBLIC_SITE_TITLE ||
    "FROSTLINE | Apex Thermal Winter Parka — Men's Premium Jacket",
  description:
    process.env.NEXT_PUBLIC_SITE_DESCRIPTION ||
    "Engineered for extreme winter protection. Water-repellent ripstop shell, 380 GSM thermal insulation, polar fleece lining, and Cash on Delivery nationwide.",
  icons: {
    icon: [
      { url: "/icon.svg", type: "image/svg+xml" },
      { url: "/favicon.svg", type: "image/svg+xml" },
    ],
    shortcut: "/icon.svg",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const gtmId = process.env.NEXT_PUBLIC_GTM_ID || "GTM-MQZHT5MV";

  return (
    <html lang="en" suppressHydrationWarning>
      <body className="bg-frost-50 text-ink antialiased">
        {gtmId && (
          <>
            <Script
              id="gtm"
              strategy="afterInteractive"
              dangerouslySetInnerHTML={{
                __html: `
                  (function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':
                  new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],
                  j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src=
                  'https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);
                  })(window,document,'script','data-layer','${gtmId}');
                `.replace("'data-layer'", "'dataLayer'"),
              }}
            />
            <noscript>
              <iframe
                src={`https://www.googletagmanager.com/ns.html?id=${gtmId}`}
                height="0"
                width="0"
                style={{ display: "none", visibility: "hidden" }}
              />
            </noscript>
          </>
        )}
        <StoreProvider>{children}</StoreProvider>
      </body>
    </html>
  );
}
