import type { Metadata, Viewport } from "next";
import { SolanaProvider } from "@/components/wallet-provider";
import { TopNav } from "@/components/nav";
import { Footer } from "@/components/footer";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "Wink Open Registry — Community Security & Blink Jail Portal",
    template: "%s · Wink Open Registry",
  },
  description:
    "Report malicious Solana Actions and Blinks. 14-point inspection, optimistic L2 challenge windows, community jail list and a Dialect-compatible allowlist — by The Sovereign Protocol Group.",
  applicationName: "Wink Open Registry",
  authors: [{ name: "The Sovereign Protocol Group" }],
  keywords: [
    "Solana",
    "Blink",
    "Solana Actions",
    "security registry",
    "drainer",
    "allowlist",
    "blocklist",
  ],
  openGraph: {
    title: "Wink Open Registry — Community Security & Blink Jail Portal",
    description:
      "14-point Blink inspector, optimistic rollup staging, community jail list. Zero-database GitOps security registry.",
    siteName: "Wink Open Registry",
    type: "website",
  },
  icons: {
    icon: [
      {
        url:
          "data:image/svg+xml," +
          encodeURIComponent(
            `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><rect width="24" height="24" rx="6" fill="#04070E"/><path d="M3 9.5C6.5 9.5 9 12 12 12s5.5-2.5 9-2.5" stroke="#00F0FF" stroke-width="1.8" stroke-linecap="round"/><path d="M7 16c2.5 0 3.6-1.4 5-1.4s2.5 1.4 5 1.4" stroke="#14F195" stroke-width="1.8" stroke-linecap="round"/></svg>`,
          ),
        type: "image/svg+xml",
      },
    ],
  },
};

export const viewport: Viewport = {
  themeColor: "#04070E",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="wink-vignette min-h-screen bg-[#04070E] antialiased">
        <div className="wink-grid-bg wink-noise relative min-h-screen">
          <SolanaProvider>
            <TopNav />
            <main className="relative z-10 mx-auto max-w-[1400px] px-3 pb-20 pt-6 sm:px-6 sm:pt-8">
              {children}
            </main>
            <Footer />
          </SolanaProvider>
        </div>
      </body>
    </html>
  );
}
