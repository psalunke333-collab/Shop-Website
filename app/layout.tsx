import type { Metadata, Viewport } from "next";
import { Cormorant_Garamond, Jost } from "next/font/google";
import "./globals.css";
import { ShopProvider } from "@/components/providers/ShopProvider";
import { currentUser } from "@/lib/auth";
import { SITE_URL, SLOGAN } from "@/lib/site";
import { THEME_INIT } from "@/components/layout/ThemeToggle";

const display = Cormorant_Garamond({ subsets: ["latin"], weight: ["400", "500", "600", "700"], style: ["normal", "italic"], variable: "--font-cormorant" });
const sans = Jost({ subsets: ["latin"], weight: ["300", "400", "500", "600"], variable: "--font-jost" });

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: "APARNA COLLECTIONS – Ladies & Kids Wear Boutique, Pune", template: "%s | APARNA COLLECTIONS" },
  description: `${SLOGAN} Shop sarees, kurtis, kurta sets, gowns, co-ords and kids' wear online. Boutique in Dhayari, Pune.`,
  keywords: ["Aparna Collections", "ladies wear Pune", "kurtis", "sarees", "kids wear", "boutique Dhayari"],
  openGraph: { type: "website", siteName: "APARNA COLLECTIONS", locale: "en_IN", images: [{ url: "/brand/aparna-signboard.jpg", width: 1600, height: 534, alt: "APARNA COLLECTIONS – Ladies & Kids Wear" }] },
};

export const viewport: Viewport = { themeColor: "#3d1e5c", width: "device-width", initialScale: 1 };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const user = await currentUser();
  const sessionInfo = user ? { id: user.id, name: user.name, email: user.email, role: user.role, loyaltyPoints: user.loyaltyPoints } : null;
  return (
    // suppressHydrationWarning: the dark-mode class is added before React loads
    <html lang="en-IN" className={`${display.variable} ${sans.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT }} />
      </head>
      <body>
        <ShopProvider initialUser={sessionInfo}>{children}</ShopProvider>
      </body>
    </html>
  );
}
