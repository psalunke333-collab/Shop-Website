import { getShopCategories, getSettings } from "@/lib/data";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import WhatsAppFloat from "@/components/layout/WhatsAppFloat";
import FirstOrderPopup from "@/components/layout/FirstOrderPopup";
import CartDrawer from "@/components/cart/CartDrawer";
import ChatAssistant from "@/components/chat/ChatAssistant";
import { getPublicChatConfig } from "@/lib/chatbot/config";
import GoogleAnalytics from "@/components/layout/GoogleAnalytics";
import type { Metadata } from "next";

export async function generateMetadata(): Promise<Metadata> {
  const s = await getSettings();
  return s.googleSiteVerification ? { verification: { google: s.googleSiteVerification } } : {};
}

export default async function StoreLayout({ children }: { children: React.ReactNode }) {
  const [settings, ladies, kids, chat] = await Promise.all([getSettings(), getShopCategories("ladies"), getShopCategories("kids"), getPublicChatConfig()]);
  return (
    <>
      <Header
        announcement={settings.announcement}
        ladies={ladies.map((c) => ({ slug: c.slug, name: c.name }))}
        kids={kids.map((c) => ({ slug: c.slug, name: c.name }))}
      />
      <main data-store className="min-h-[60vh]">{children}</main>
      <Footer settings={settings} />
      <CartDrawer freeShippingThreshold={settings.freeShippingThreshold} shippingFee={settings.shippingFee} />
      <WhatsAppFloat number={settings.whatsapp} />
      <ChatAssistant config={chat} />
      <FirstOrderPopup />
      <GoogleAnalytics id={settings.googleAnalyticsId} />
    </>
  );
}
