# APARNA COLLECTIONS – Online Store

Premium ladies' & kids' wear e-commerce site for **APARNA COLLECTIONS**, Bhaskara H Wing, Shop No. 15, DSK Vishwa, Dhayari, Pune.

Built with **Next.js 16 · React 19 · Tailwind CSS 4 · TypeScript**. Works out of the box with demo data; each external service (AI try-on, payments, image storage, database, notifications) switches on when you add its key.

---

## 1. Run it locally

Requires Node.js 20+.

```bash
npm install
npm run dev          # http://localhost:3000
```

A `.env.local` file holds local settings, including the admin login. Open it to see the admin password.

| Who | Login |
|---|---|
| Store owner (admin) | `ADMIN_EMAIL` / `ADMIN_PASSWORD` from `.env.local` → then open **/admin** |
| Demo customer | `demo@example.com` / `Demo@12345` (local demo data only) |

Demo data is saved in `.data/db.json`. Run `npm run reset-demo` to start fresh.
The admin account is created from `ADMIN_EMAIL` / `ADMIN_PASSWORD` the **first** time the database is set up.

---

## 2. What's included

**Storefront**
- Home page: hero slider, categories, seasonal banners, New Arrivals, Trending, Best Sellers, a festive offer with a countdown, coupons, personalised picks, recently viewed, testimonials, Instagram gallery, newsletter and the first-order popup.
- Ladies (12 categories) and Kids (7 categories) pages, with filters for price, size, colour, category, availability and sale, plus sorting by popularity, newest, price, rating and discount.
- Product page:
  - photo gallery with zoom and full-screen view; colour and size selection with live stock
  - size guide
  - Add to Bag, Buy Now and Wishlist
  - **Try It On**
  - WhatsApp "Ask about this" and "Share"
  - "Notify me when available"
  - frequently bought together, reviews with photos, similar products and recently viewed
- Search with live suggestions, category shortcuts, recent searches and popular searches.
- Collections: Navratri, Diwali, Wedding, Festive, Summer, Monsoon, Special Discounts and Clearance.
- Cart drawer and cart page with a free-shipping progress bar.
- Checkout:
  - works for guests or logged-in customers, with saved addresses
  - coupons and loyalty points
  - payment by Razorpay (UPI, cards, wallets) or Cash on Delivery
- Order confirmation, a tracking timeline, guest order tracking (order number + phone) and order history.
- WhatsApp everywhere: floating chat button, product enquiries, sharing, sending the whole bag as an order, order help and the contact page.
- Contact page with Google Map, Get Directions, click-to-call, WhatsApp, Instagram, Facebook, business hours and a contact form.
- Marketing: first-order discount, referral programme (100 points each), loyalty points, birthday and anniversary offers, abandoned-cart reminders, back-in-stock alerts and campaigns. Messages go only to customers who opted in.
- SEO: clean URLs, per-page titles and descriptions, product structured data, sitemap.xml and robots.txt.

**Admin panel (`/admin`)**: no coding needed
- Dashboard: revenue, average order value, orders to fulfil, a daily revenue chart, revenue by category, best sellers, low stock and recent orders.
- Products: add, edit and delete; upload photos; choose the try-on photo; sizes with stock per size; colours; prices and discounts; collections; frequently-bought-together.
- Inventory & Prices: quick stock and price editing.
- Categories, banners (hero, offer with countdown, seasonal) and coupons.
- Orders: change status and add a courier tracking link. The customer is notified automatically.
- Customers: spend, loyalty points and consent, plus contact messages.
- Reviews: approve or remove.
- Marketing: abandoned carts, back-in-stock requests, campaigns, birthdays and a message log.
- Store Settings: phone, WhatsApp, email, Instagram, Facebook, hours, shipping, announcement bar and the Instagram gallery.

---

## 3. First things to do (store owner)

1. **Admin → Store Settings:** check the **phone number, email, Facebook link and business hours**. These were left blank on purpose rather than guessed. The **WhatsApp business number is set to +91 84689 90636** (saved as `918468990636`), and every WhatsApp button on the site uses it. Instagram is already set to [@aparna_collections__](https://www.instagram.com/aparna_collections__/).
2. **Add prices, sizes and stock to your products.** The catalogue now holds only the 25 real products from `Photos/Shop` (bags & clutches, kurti sets, suits and girls' frocks). The sample products were removed; a backup of the old data is in `.data/db.backup-before-shop-import-*.json`.
   - These products show **"Price on request"** with an **"Ask price & availability"** WhatsApp button, because no prices or stock were given. Customers can't add them to the bag yet.
   - Open each one in **Admin → Manage Products → Edit**, enter the prices, sizes and stock, and **Save**. Saving a price switches off "Price on request" for that product, and it becomes orderable. **Inventory & Prices** can do many at once.
   - Check the names, colours and descriptions. They were written from the photos only.
3. **Replace the remaining sample photos.** The homepage slides (**Admin → Banners**) and category pictures are still stock photos. Upload your Instagram favourites in **Store Settings → Instagram gallery**.
4. **Store Settings → Admin login email:** change it from `admin@example.com` to an email you can open, because "Forgot password" links go there. Then change the admin password.

**Logo.** The site uses the official logo artwork (`photos/APARNA 3+9 1.pdf`), cut into transparent images in `public/brand/`:
- `peacock.png`: the emblem;
- `wordmark.png` and `wordmark-light.png`: the name, in purple and in white for dark backgrounds;
- `tagline.png` and `tagline-light.png`: "LADIES & KIDS WEAR";
- `aparna-signboard.jpg`: the full artwork, shown when a link to the site is shared.

The browser-tab icons are `app/icon.png` and `app/apple-icon.png`. To change the logo later, replace these files and keep the same names.

---

## 3a. Admin Portal: adding and managing products

Open **`/admin/login`** (for example https://YOUR-SITE/admin/login). It works on a phone as well as a computer. Only admin accounts can sign in, and customer accounts are refused.

**Add a product (Admin → Add New Product):**
1. **Photos:** choose photos from the gallery or computer, or take one with the phone camera, up to 12. Large phone photos are shrunk automatically before upload.
   - The first photo is the main photo.
   - The arrows (or drag on a computer) change the order. **Make main photo** moves a photo to the front.
   - ⟳ replaces a photo and 🗑 deletes it.
2. **Details:** name, Category (Ladies Wear / Kids Wear), Subcategory (Kurtis, Sarees, Short Tops, Co-ord Sets, Gowns…), product code (press **Suggest** for one), description and fabric & care.
3. **Price:**
   - Original price (MRP), Selling price, and optionally a Discount price.
   - Customers pay the discount price if set, otherwise the selling price, with the MRP shown crossed out.
   - A preview shows exactly what customers will see.
4. **Sizes and colours:** tap them. You can add your own size or colour.
5. **Stock:** enter the pieces for every colour + size, e.g. Pink S = 5, Pink M = 8, Blue M = 6. **Quick fill** sets every box at once.
6. **Status:** Active shows the product on the website, Inactive hides it.
7. Press **PUBLISH**. The product appears straight away under its category and subcategory. No code changes or redeploy are needed.

Customers see the product's photos, price and discount, colours and sizes, and the stock for the colour + size they select. They can only order what is in stock. Every order reduces the stock of that exact colour + size, and a cancellation puts it back.

**Manage Products:**
- Search by name or product code, and filter by category, subcategory, Active/Inactive and stock.
- **Edit**, **Preview** (admins can preview Inactive products too), **Activate / Deactivate** and **Delete**.
- **Inventory & Prices** changes stock per colour + size and prices for many products on one page.

**Bulk Upload (Excel / CSV):**
1. Download the Excel template. It has 2 sample products, an Instructions sheet and a Lists sheet with your subcategories, colours and sizes.
2. Fill in one row per colour + size, with the same Product Code on every row of a product.
3. Optionally select photos named by product code, e.g. `AC-KUR-101.jpg`, `AC-KUR-101-2.jpg`.
4. The file is checked first. Every mistake is listed with its row number, and you can download the list as an error report.
5. Only products without mistakes are imported. A product code that already exists **updates** that product.

**Dashboard:** total, active and inactive products, Kurtis, Sarees, out-of-stock and low-stock counts (1–5 pieces), and recently added products. Each number opens the matching list.

**Forgot password:**
- The login page emails a reset link that works once, for 30 minutes. Only a fingerprint (hash) of the link is stored.
- Resetting or changing the password signs out every other device.
- Emails need `RESEND_API_KEY` and `EMAIL_FROM` (below). Without them, the link is printed in the server terminal in development only.

**Changing the admin login from `.env.local`:** `ADMIN_EMAIL` and `ADMIN_PASSWORD` are only read when the database is first created. To apply new values to an existing site, run `npm run set-admin`. With the local database, stop the website first, then start it again. This is also the way back in if you forget the password and email isn't set up. It signs out every device.

**For a hosted site, set up Cloudinary and the database first.** Product photos and data must live in cloud storage (`CLOUDINARY_*`) and the database (`DATABASE_URL`). Both the website and the admin portal use that one database, so changes show at once. On a local computer, photos are saved in `public/uploads` and data in `.data/db.json`.

---

## 4. Turning on each service

Copy `.env.example` to `.env.local` (local) or add the same variables in your hosting dashboard.

| Feature | Variables | Without it |
|---|---|---|
| **AI Virtual Try-On** ([FASHN](https://fashn.ai) → Developer API) | `NEXT_PUBLIC_TRYON_ENABLED=true` (off by default), `FASHN_API_KEY`, optional `FASHN_MODEL` (`tryon-max` default or `tryon-v1.6`) | Demo mode: the full flow works, and the result is clearly labelled *"Demo mode – not an AI result"* |
| **AI shopping assistant** ([Groq](https://console.groq.com/keys)) | `GROQ_API_KEY` | The "Help me choose" chat still works with tap-through questions and keyword search, but can't understand free-typed messages |
| **Online payments** ([Razorpay](https://dashboard.razorpay.com)) | `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET` | Cash on Delivery only |
| **Database** (Supabase / PostgreSQL) | `DATABASE_URL` | Local file `.data/db.json` (fine for a demo, **not for hosting**) |
| **Image storage** ([Cloudinary](https://cloudinary.com)) | `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | Saved to `public/uploads` (local only) |
| **Email** ([Resend](https://resend.com)): order updates and admin **Forgot password** links | `RESEND_API_KEY`, `EMAIL_FROM` | Logged in Admin → Marketing as "skipped". Password-reset emails can't be sent |
| **WhatsApp notifications** (Meta WhatsApp Cloud API) | `WHATSAPP_CLOUD_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID` | Logged as "skipped". The manual wa.me links still work |
| **Security** | `AUTH_SECRET` (long random string), `NEXT_PUBLIC_SITE_URL` | **Required in production** |

**Razorpay webhook:** Dashboard → Settings → Webhooks → URL `https://YOUR-SITE/api/payments/webhook`, events `payment.captured` and `payment.failed`, with the same secret as `RAZORPAY_WEBHOOK_SECRET`.

**WhatsApp Cloud API note:** Meta only lets businesses start a conversation with a customer through **pre-approved templates**. Adapt `sendWhatsApp` in `lib/notify.ts` to your template names before relying on it for marketing.

---

## 5. Live site (Netlify + Supabase)

**Live address:** https://aparna-collections.netlify.app  ·  **Code:** https://github.com/psalunke333-collab/Shop-Website

- **Publishing changes:** every push to the `main` branch on GitHub makes Netlify build and publish the site automatically (3–5 minutes). Netlify can't build this site from a Windows computer, so always deploy through GitHub, not `netlify deploy`.
- **Database:** Supabase project `vvqnautzdnzoqktloytq` (Singapore). `DATABASE_URL` must be the **Transaction pooler** address (port **6543**) with the password URL-encoded (`@` → `%40`). The code sends at most one query per connection at a time, because the pooler stalls otherwise.
- **Photos:** product photos already in `public/uploads/products` are deployed with the code. Photos uploaded later in Admin are saved in the database (table `ac_files`), so Cloudinary isn't needed. Cloudinary or Supabase Storage keys are used instead if you add them.
- **Netlify environment variables:** `AUTH_SECRET`, `NEXT_PUBLIC_SITE_URL`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `DATABASE_URL`, `GROQ_API_KEY`. They're set in Netlify → Project configuration → Environment variables. After changing one, trigger a new deploy.
- **This computer uses a separate test copy** (`.data/db.json`), because `DATABASE_URL` is empty in `.env.local`. Nothing done at http://localhost:3000 changes the live shop. The live database address is kept as `LIVE_DATABASE_URL`. Enter real prices and stock in the **live** admin.
- **Phone preview (this computer only):** http://localhost:3000/phone.html shows the local site in a phone frame. The file `public/phone.html` is not published.
- **Copying the local test copy to the live database:** `npm run push-db` overwrites live records with the same id, so use it only on purpose.

---

## 5a. AI Personal Shopping Assistant ("Help me choose")

A chat button on every store page (hidden at checkout) helps customers find products in **English, हिंदी and मराठी**.

- **Tapping the suggested answers** (Ladies / Kids → boy or girl → age → occasion; Kurtis → type → size → colour; Sarees → occasion; budget; offers; store contact) runs instantly and needs no AI.
- **Typed messages** go to Groq's AI (`openai/gpt-oss-120b`, falling back to `openai/gpt-oss-20b`). It only recommends real, active products from your database. It never makes up prices, sizes, stock or store details, and never confirms an order.
- **Groq free tier:** about 8,000 tokens per minute per model, which is roughly 3–4 typed messages a minute across the whole site. When the limit is reached, the chat says it is busy and shows the WhatsApp and call buttons. Tapped answers keep working. For busy days, upgrade to Groq's paid Developer tier. No code change is needed.
- **Admin → AI Assistant:**
  - **Settings:** switch it on or off, welcome message, current offers, FAQs, store notes, how many products to show, whether to hide out-of-stock items, and which products to favour.
  - **Insights:** what customers searched for that you don't stock.
  - **Conversations:** read and delete chats. Saving chats can be switched off, and old ones are deleted after the number of days you choose. Phone numbers and emails are hidden before anything is saved.
- **Customer privacy:** preferences are remembered only if the customer agrees in the chat menu, and they can clear them at any time. A child's age and gender are never remembered.

---

## 6. How the AI Virtual Try-On works (and protects privacy)

> **Currently switched OFF** (FASHN has no free plan). Every try-on button, badge, homepage section and policy text is hidden, and `/api/tryon` returns 404. To turn it back on, add `NEXT_PUBLIC_TRYON_ENABLED=true` and `FASHN_API_KEY` to `.env.local`, then run `npm run build` again. The switch is in `lib/features.ts`. Also restore the try-on section of the Privacy page, which was removed.

1. The customer taps **Try It On** on a product.
2. They upload or take a full-length photo and tick the consent box. A privacy notice is always shown.
3. In the browser, the photo is resized to 1280 px and re-encoded, which **removes EXIF/GPS metadata**.
4. `POST /api/tryon` validates the request (type, size, consent, rate limit 15/hour per IP). It then forwards the photo **once** to FASHN together with the product's chosen try-on photo.
5. Our server **never writes the photo to disk or the database**. The result is requested as base64, so no public link is created. The browser polls `/api/tryon` using a signed, 30-minute job token.
6. The customer sees a before/after slider or side-by-side view, and can download the result, try another outfit with the same photo, add to bag, or **delete the photo**.
7. "Remember my photo" stores it only in that customer's own browser (IndexedDB) and can be deleted anytime.

Each product has a **garment type** (full outfit for sarees, gowns and anarkalis; top; bottom; or auto) and a **try-on photo**, both set in Admin → Products. For best results, choose a clear, front-facing photo of the garment.

To switch AI provider, replace `startTryOn` / `getTryOnStatus` in `lib/tryon.ts`. The rest of the app doesn't change.

---

## 7. Security notes
- Passwords are hashed with bcrypt. Sessions are signed with `AUTH_SECRET` (HttpOnly, SameSite=Lax, Secure in production).
- Admin pages and every admin action check the admin role on the server. The proxy also blocks `/admin` and `/account` for visitors who aren't logged in.
- Prices, stock, coupons and points are **recalculated on the server** when an order is placed; prices sent from the browser are ignored.
- Razorpay payments are verified with HMAC signatures (browser callback and webhook).
- All inputs are validated with zod. Uploads are checked by their actual file contents (JPG, PNG and WEBP only, max 6 MB). Login, sign-up, coupon, review, contact and try-on endpoints are rate-limited.

---

## 8. Project map

```
app/(store)/…        storefront pages     app/admin/…       admin panel (+ actions.ts)
app/api/…            API routes           components/…      UI components
lib/db/              data layer + seed    lib/tryon.ts      AI try-on integration
lib/pricing.ts       cart maths           lib/orders.ts     order lifecycle & notifications
lib/razorpay.ts      payments             lib/notify.ts     email / WhatsApp
```
