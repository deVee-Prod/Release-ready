import type { Metadata } from "next";
import { Inter, Instrument_Serif, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { ToolHeader } from "./components/ToolHeader";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const instrumentSerif = Instrument_Serif({
  subsets: ["latin"],
  weight: "400",
  style: ["normal", "italic"],
  variable: "--font-editorial",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains-mono",
  display: "swap",
});

const SITE_URL = "https://release-ready.devee-music.com";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: "Release Ready — 3000×3000 Album Cover Art Cropper | deVee",
  description:
    "Crop and resize album cover art to exact 3000×3000 for Spotify, Apple Music & DistroKid. Live streaming preview and 9:16 Out Now story export, 100% private.",
  keywords: [
    "3000x3000 album cover",
    "album cover resizer",
    "spotify cover art maker",
    "distrokid cover art size",
    "apple music cover art cropper",
    "square cover art 3000x3000",
    "out now story maker",
    "heic to 3000x3000 jpg",
    "deVee tools",
  ],
  alternates: {
    canonical: "/",
  },
  openGraph: {
    type: "website",
    url: SITE_URL,
    siteName: "Release Ready by deVee",
    title: "Release Ready — 3000×3000 Album Cover Maker & Spotify Preview",
    description:
      "Crop cover art to exact 3000×3000 sRGB for Spotify, Apple Music & DistroKid, preview on streaming apps, and export 9:16 Out Now stories instantly in your browser.",
    images: [
      {
        url: "/opengraph-image.png",
        width: 1200,
        height: 630,
        alt: "Release Ready — 3000×3000 Album Cover Cropper & Streaming Preview",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Release Ready — 3000×3000 Album Cover Maker & Spotify Preview",
    description:
      "Free 3000×3000 cover art cropper for Spotify, Apple Music & DistroKid + instant 9:16 Out Now story card export.",
    images: ["/twitter-image.png"],
  },
  manifest: "/site.webmanifest",
  appleWebApp: {
    capable: true,
    title: "Release",
    statusBarStyle: "black-translucent",
  },
  icons: [
    { rel: "icon", url: "/favicon-32-v4.png", sizes: "32x32", type: "image/png" },
    { rel: "icon", url: "/favicon-16-v4.png", sizes: "16x16", type: "image/png" },
    { rel: "icon", url: "/favicon-v4.ico", sizes: "32x32" },
    { rel: "icon", url: "/favicon-48-v5.png", sizes: "48x48", type: "image/png" },
    { rel: "icon", url: "/favicon-96-v5.png", sizes: "96x96", type: "image/png" },
    { rel: "icon", url: "/favicon-144-v5.png", sizes: "144x144", type: "image/png" },
    { rel: "icon", url: "/favicon-192-v5.png", sizes: "192x192", type: "image/png" },
    { rel: "icon", url: "/favicon-512-v5.png", sizes: "512x512", type: "image/png" },
    { rel: "apple-touch-icon", url: "/apple-touch-icon-v3.png", sizes: "180x180", type: "image/png" },
  ],
};

const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebSite",
      "@id": "https://release-ready.devee-music.com/#website",
      "name": "deVee Music",
      "alternateName": "Release Ready by deVee",
      "url": "https://release-ready.devee-music.com/"
    },
    {
      "@type": "SoftwareApplication",
      "@id": "https://release-ready.devee-music.com/#app",
      "name": "Release Ready",
      "url": "https://release-ready.devee-music.com/",
      "applicationCategory": "MultimediaApplication",
      "operatingSystem": "Any (Web Browser)",
      "browserRequirements": "Requires modern HTML5 browser",
      "isAccessibleForFree": true,
      "offers": {
        "@type": "Offer",
        "price": "0",
        "priceCurrency": "USD"
      },
      "description": "Crop and resize album cover art to exact 3000×3000 for Spotify, Apple Music & DistroKid. Live streaming preview and 9:16 Out Now story export, 100% private.",
      "featureList": [
        "Exact 3000x3000 px sRGB square cover art export for Spotify, Apple Music, and DistroKid",
        "Live streaming player, playlist thumbnail, and mobile lock-screen mockups",
        "Instant 9:16 Out Now Instagram & TikTok story card generator",
        "Supports JPG, PNG, WebP, and iPhone HEIC images",
        "100% private in-browser canvas processing with zero uploads"
      ],
      "isPartOf": {
        "@type": "WebSite",
        "name": "deVee Music",
        "url": "https://www.devee-music.com/"
      },
      "creator": {
        "@type": "Organization",
        "name": "deVee Studio",
        "url": "https://www.devee-music.com"
      }
    },
    {
      "@type": "FAQPage",
      "@id": "https://release-ready.devee-music.com/#faq",
      "mainEntity": [
        {
          "@type": "Question",
          "name": "What album cover art size do Spotify, Apple Music, and DistroKid require?",
          "acceptedAnswer": {
            "@type": "Answer",
            "text": "Major streaming distributors recommend a perfect 1:1 square image at 3000x3000 pixels in sRGB JPEG or PNG format. Release Ready exports exact 3000x3000 artwork automatically."
          }
        },
        {
          "@type": "Question",
          "name": "Can I preview how my cover art will look on Spotify before releasing?",
          "acceptedAnswer": {
            "@type": "Answer",
            "text": "Yes. Release Ready shows live Spotify, Apple Music, and playlist previews and lets you export a matching 9:16 Out Now story card in one click."
          }
        }
      ]
    }
  ]
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      className={`h-full ${inter.variable} ${instrumentSerif.variable} ${jetbrainsMono.variable}`}
    >
      <body className="relative min-h-full flex flex-col bg-black text-white antialiased">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
        <div className="relative z-10 flex flex-col min-h-full">
          <ToolHeader />
          {children}
        </div>
      </body>
    </html>
  );
}
