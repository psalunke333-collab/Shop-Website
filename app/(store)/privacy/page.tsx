import type { Metadata } from "next";
import { getSettings } from "@/lib/data";

export const metadata: Metadata = { title: "Privacy Policy" };

export default async function PrivacyPage() {
  const s = await getSettings();
  return (
    <article className="container-x prose-like max-w-3xl py-14 text-plum-900/85 [&_h2]:mt-10 [&_h2]:font-display [&_h2]:text-3xl [&_h2]:font-semibold [&_h2]:text-plum-900 [&_li]:ml-5 [&_li]:list-disc [&_p]:mt-3 [&_ul]:mt-3 [&_ul]:space-y-1.5">
      <p className="eyebrow">Policies</p>
      <h1 className="section-title mt-2">Privacy Policy</h1>
      <p>This policy explains how APARNA COLLECTIONS handles your information when you shop with us online.</p>


      <h2>Information we collect</h2>
      <ul>
        <li>Order details: name, phone, email and delivery address, to fulfil and deliver your order.</li>
        <li>Account details if you register: login email, password (stored securely hashed), optional birthday/anniversary for offers.</li>
        <li>Wishlist and bag contents, to sync across devices and (only with your consent) send reminders.</li>
      </ul>

      <h2 id="assistant">AI shopping assistant</h2>
      <ul>
        <li>The chat assistant on our website uses an AI service (Groq) to understand your messages and suggest products from our store. Your messages are sent to that service only to create the reply.</li>
        <li>To improve our service, the store may keep chat conversations for a limited time and then delete them automatically. Phone numbers and email addresses are removed before a conversation is saved. Please don&apos;t share personal details such as your address in the chat.</li>
        <li>If you tick “Remember my preferences”, your style, colour, size and budget choices are kept only in your own browser on this device. Details about children (such as age) are never saved. You can clear them anytime from the chat menu.</li>
        <li>The assistant can make mistakes. Prices and stock shown on product cards come directly from our store, and an order is only placed when you complete checkout.</li>
      </ul>

      <h2>Payments</h2>
      <p>Online payments are processed by Razorpay. We never see or store your card, UPI PIN or banking credentials.</p>

      <h2>Marketing messages</h2>
      <p>We send offers by email or WhatsApp only if you opt in. You can change this anytime in My Account. Order updates for purchases you made are sent as service messages.</p>

      <h2>Photo reviews</h2>
      <p>If you add a photo to a product review, you allow us to display it with your review on this website. Contact us to have it removed anytime.</p>

      {s.googleAnalyticsId && (
        <>
          <h2>Website analytics</h2>
          <p>We use Google Analytics to understand how visitors use this website (pages viewed, device type, approximate location, how you found us). It sets cookies in your browser. It does not receive your name, phone, address or payment details. You can block it with your browser&apos;s privacy settings or Google&apos;s opt-out add-on.</p>
        </>
      )}

      <h2>Contact</h2>
      <p>For any privacy request – including deleting your account data – please contact us via the Contact page or WhatsApp.</p>
    </article>
  );
}
