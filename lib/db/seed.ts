import bcrypt from "bcryptjs";
import type {
  Audience, Banner, Category, Coupon, Order, Product, ProductColor, Review, StoreSettings, TryOnCategory, User,
} from "@/lib/types";
import { img, STORE_ADDRESS, INSTAGRAM_URL } from "@/lib/site";
import { BASIC_COLORS, upgradeProduct } from "./migrate";

const now = Date.now();
const iso = (offsetDays = 0) => new Date(now + offsetDays * 86400000).toISOString();

export const LADIES_CATEGORIES: [string, string][] = [
  ["kurtis", "Kurtis"], ["short-tops", "Short Tops"], ["cotton-kurtis", "Cotton Kurtis"], ["office-wear", "Office Wear"],
  ["co-ord-sets", "Co-ord Sets"], ["kurta-sets", "Kurta Sets"], ["sarees", "Sarees"], ["gowns", "Gowns"],
  ["palazzo", "Palazzo"], ["feeding-kurtis", "Feeding Kurtis"], ["daily-wear", "Daily Wear"], ["innerwear", "Innerwear"],
];
export const KIDS_CATEGORIES: [string, string][] = [
  ["girls-dresses", "Girls' Dresses"], ["boys-wear", "Boys' Wear"], ["kids-ethnic-wear", "Kids' Ethnic Wear"],
  ["casual-wear", "Casual Wear"], ["party-wear", "Party Wear"], ["kids-sets", "Kids' Sets"], ["seasonal-collections", "Seasonal Collections"],
];

const C: Record<string, ProductColor> = {
  purple: { name: "Royal Purple", hex: "#5B2A86" }, lavender: { name: "Lavender", hex: "#C8B6E2" },
  red: { name: "Crimson Red", hex: "#B3122E" }, maroon: { name: "Maroon", hex: "#6D1A36" },
  white: { name: "Ivory White", hex: "#F7F3EA" }, black: { name: "Black", hex: "#1C1C1C" },
  yellow: { name: "Mustard Yellow", hex: "#E0A526" }, teal: { name: "Teal", hex: "#1F7A7A" },
  peach: { name: "Peach", hex: "#F2A285" }, blue: { name: "Powder Blue", hex: "#A9C4DE" },
  pink: { name: "Blush Pink", hex: "#F0B9C6" }, green: { name: "Emerald Green", hex: "#1E8C5A" },
  beige: { name: "Beige", hex: "#D8C3A5" }, grey: { name: "Grey", hex: "#9A9A9A" }, navy: { name: "Navy", hex: "#1F2A4D" },
  olive: { name: "Olive", hex: "#6B6B3A" }, multi: { name: "Multicolour", hex: "linear-gradient(135deg,#E0A526,#B3122E,#1E8C5A,#5B2A86)" },
};

const LADIES_SIZES = ["XS", "S", "M", "L", "XL", "XXL"];
const KIDS_SIZES = ["2-3Y", "3-4Y", "4-5Y", "6-7Y", "8-9Y", "10-11Y"];
const FREE = ["Free Size"];

type P = {
  name: string; aud: Audience; cat: string; price: number; sale?: number; imgs: string[]; colors: string[];
  sizes?: string[]; tags?: string[]; flags?: ("new" | "trending" | "best")[]; tryOn?: TryOnCategory; noTryOn?: boolean;
  desc: string; details: string[]; out?: boolean; low?: boolean; pop?: number; rating?: number;
};

const RAW: P[] = [
  // ───── Sarees
  { name: "Royal Purple Banarasi Silk Saree", aud: "ladies", cat: "sarees", price: 6499, sale: 4999, imgs: ["1610030469983-98e550d6193c", "1617627143750-d86bc21e42bb"], colors: ["purple"], sizes: FREE, tags: ["wedding", "diwali", "festive"], flags: ["best", "trending"], tryOn: "one-pieces", desc: "A regal Banarasi silk saree in deep royal purple with an intricately woven zari border and rich pallu. Comes with an unstitched contrast blouse piece.", details: ["Fabric: Banarasi art silk", "Length: 5.5 m saree + 0.8 m blouse piece", "Zari woven border & pallu", "Dry clean only"], pop: 98, rating: 4.8 },
  { name: "Crimson Bridal Kanjeevaram Saree", aud: "ladies", cat: "sarees", price: 12999, sale: 10999, imgs: ["1617627143750-d86bc21e42bb", "1610030469983-98e550d6193c"], colors: ["red"], sizes: FREE, tags: ["wedding", "diwali"], flags: ["best"], tryOn: "one-pieces", desc: "Traditional crimson Kanjeevaram-style saree with gold motifs – made for weddings and grand celebrations.", details: ["Fabric: Soft silk blend", "Length: 5.5 m + 0.8 m blouse", "Gold zari motifs throughout", "Dry clean only"], pop: 91, rating: 4.9 },
  { name: "Black & Silver Tissue Saree", aud: "ladies", cat: "sarees", price: 4299, sale: 3499, imgs: ["1610030469668-8e9f641aaf27"], colors: ["black", "grey"], sizes: FREE, tags: ["festive", "diwali"], flags: ["new", "trending"], tryOn: "one-pieces", desc: "Contemporary tissue saree in black with shimmering silver weave – an evening favourite.", details: ["Fabric: Tissue silk", "Length: 5.5 m + 0.8 m blouse", "Lightweight drape", "Dry clean recommended"], pop: 80, rating: 4.6 },
  // ───── Kurtis / Kurta sets / Cotton / Feeding
  { name: "Mustard Floral Embroidered Long Kurti", aud: "ladies", cat: "kurtis", price: 1899, sale: 1399, imgs: ["1605763240000-7e93b172d754"], colors: ["yellow"], sizes: LADIES_SIZES, tags: ["navratri", "festive", "summer"], flags: ["best", "trending"], tryOn: "one-pieces", desc: "Flowy mustard long kurti with delicate floral embroidery and a waist tie – effortless festive charm.", details: ["Fabric: Rayon", "Calf length, A-line", "Three-quarter sleeves", "Machine wash cold"], pop: 95, rating: 4.7 },
  { name: "Emerald Bandhani Kurta Set with Dupatta", aud: "ladies", cat: "kurta-sets", price: 2999, sale: 2299, imgs: ["1597983073493-88cd35cf93b0"], colors: ["green", "multi"], sizes: LADIES_SIZES, tags: ["navratri", "festive", "diwali"], flags: ["new", "trending"], tryOn: "tops", desc: "Vibrant multicolour kurta with a contrast emerald dupatta – a Navratri and festive must-have.", details: ["3-piece set: kurta, pants, dupatta", "Fabric: Cotton blend", "Straight fit", "Hand wash"], pop: 88, rating: 4.6 },
  { name: "Ivory Chikankari Anarkali Kurta Set", aud: "ladies", cat: "kurta-sets", price: 3899, sale: 3199, imgs: ["1583391733956-3750e0ff4e8b"], colors: ["white"], sizes: LADIES_SIZES, tags: ["wedding", "festive", "summer"], flags: ["best"], tryOn: "one-pieces", desc: "Graceful ivory anarkali with chikankari-inspired detailing, sharara and sheer dupatta.", details: ["3-piece set", "Fabric: Georgette with lining", "Flared anarkali silhouette", "Dry clean"], pop: 90, rating: 4.8 },
  { name: "Sunshine Cotton A-Line Kurti", aud: "ladies", cat: "cotton-kurtis", price: 999, sale: 749, imgs: ["1605763240000-7e93b172d754"], colors: ["yellow", "white"], sizes: LADIES_SIZES, tags: ["summer", "daily"], flags: ["new"], tryOn: "one-pieces", desc: "Breathable pure-cotton A-line kurti for everyday comfort in the Pune summer.", details: ["Fabric: 100% cotton", "Knee length", "Side pockets", "Machine wash"], pop: 70, rating: 4.4 },
  { name: "Printed Cotton Straight Kurti", aud: "ladies", cat: "cotton-kurtis", price: 899, imgs: ["1597983073493-88cd35cf93b0"], colors: ["multi"], sizes: LADIES_SIZES, tags: ["daily", "monsoon"], tryOn: "tops", desc: "Colourful printed cotton kurti – pairs with leggings, palazzo or jeans.", details: ["Fabric: Cotton", "Straight fit", "Round neck", "Machine wash"], pop: 62, rating: 4.3 },
  { name: "Zip Feeding Kurti – Easy Nursing", aud: "ladies", cat: "feeding-kurtis", price: 1299, sale: 1049, imgs: ["1605763240000-7e93b172d754"], colors: ["yellow", "lavender"], sizes: LADIES_SIZES, tags: ["daily"], flags: ["best"], tryOn: "one-pieces", desc: "Thoughtfully designed feeding kurti with concealed vertical zips for discreet, easy nursing.", details: ["Two concealed side zips", "Fabric: Soft rayon", "Relaxed fit for comfort", "Machine wash gentle"], pop: 76, rating: 4.7 },
  { name: "Lavender Maternity & Feeding Kurti", aud: "ladies", cat: "feeding-kurtis", price: 1399, imgs: ["1597983073493-88cd35cf93b0"], colors: ["lavender"], sizes: LADIES_SIZES, tags: ["daily"], tryOn: "tops", desc: "Comfortable maternity kurti with front feeding opening – before and after baby.", details: ["Front button feeding placket", "Fabric: Cotton", "A-line", "Machine wash"], pop: 54, rating: 4.5, out: true },
  // ───── Gowns
  { name: "Scarlet Flared Evening Gown", aud: "ladies", cat: "gowns", price: 4999, sale: 3799, imgs: ["1595777457583-95e059d581b8", "1612336307429-8a898d10e223"], colors: ["red"], sizes: LADIES_SIZES, tags: ["wedding", "festive", "special-discounts"], flags: ["trending", "best"], tryOn: "one-pieces", desc: "A sweeping scarlet gown with a fitted bodice and dramatic flare – made to twirl.", details: ["Fabric: Satin crepe", "Floor length", "Back zip", "Dry clean"], pop: 93, rating: 4.8 },
  { name: "Plum Off-Shoulder Gown", aud: "ladies", cat: "gowns", price: 5499, sale: 4499, imgs: ["1566174053879-31528523f8ae"], colors: ["purple", "maroon"], sizes: LADIES_SIZES, tags: ["wedding", "festive"], flags: ["new"], tryOn: "one-pieces", desc: "Elegant plum off-shoulder gown – the perfect reception or party look.", details: ["Fabric: Stretch velvet", "Off-shoulder neckline", "Mermaid hem", "Dry clean"], pop: 77, rating: 4.6 },
  { name: "Ruby High-Slit Party Gown", aud: "ladies", cat: "gowns", price: 5999, imgs: ["1612336307429-8a898d10e223", "1595777457583-95e059d581b8"], colors: ["red"], sizes: LADIES_SIZES, tags: ["festive"], flags: ["trending"], tryOn: "one-pieces", desc: "Statement ruby gown with high neck, full sleeves and a graceful trail.", details: ["Fabric: Georgette", "Full sleeves", "Trail hem", "Dry clean"], pop: 72, rating: 4.5, low: true },
  { name: "Blush Floral Maxi Gown", aud: "ladies", cat: "gowns", price: 3499, sale: 2499, imgs: ["1622122201714-77da0ca8e5d2"], colors: ["pink", "multi"], sizes: LADIES_SIZES, tags: ["summer", "clearance"], tryOn: "one-pieces", desc: "Romantic floral print maxi with a halter neck – a holiday favourite.", details: ["Fabric: Chiffon", "Halter neck", "Flowing maxi length", "Hand wash"], pop: 65, rating: 4.4 },
  // ───── Daily wear / dresses
  { name: "Teal Tiered Maxi Dress", aud: "ladies", cat: "daily-wear", price: 2199, sale: 1699, imgs: ["1609357605129-26f69add5d6e"], colors: ["teal"], sizes: LADIES_SIZES, tags: ["monsoon", "summer"], flags: ["trending"], tryOn: "one-pieces", desc: "Breezy teal maxi with tiered skirt and balloon sleeves.", details: ["Fabric: Viscose", "Tiered skirt", "V-neck with tie", "Machine wash gentle"], pop: 74, rating: 4.5 },
  { name: "Peach Wrap Maxi Dress", aud: "ladies", cat: "daily-wear", price: 1999, sale: 1499, imgs: ["1596783074918-c84cb06531ca"], colors: ["peach"], sizes: LADIES_SIZES, tags: ["summer"], flags: ["new"], tryOn: "one-pieces", desc: "Soft peach wrap-style maxi with flutter sleeves.", details: ["Fabric: Rayon crepe", "Wrap waist tie", "Flutter sleeves", "Machine wash"], pop: 66, rating: 4.4 },
  { name: "Powder Blue Wrap Maxi", aud: "ladies", cat: "daily-wear", price: 2299, imgs: ["1539008835657-9e8e9680c956"], colors: ["blue"], sizes: LADIES_SIZES, tags: ["summer", "monsoon"], tryOn: "one-pieces", desc: "Light and airy powder-blue maxi with a front slit.", details: ["Fabric: Georgette", "Front slit", "Adjustable straps", "Hand wash"], pop: 58, rating: 4.3 },
  { name: "Crimson Printed Fit & Flare Dress", aud: "ladies", cat: "daily-wear", price: 1799, sale: 899, imgs: ["1572804013309-59a88b7e92f1"], colors: ["red"], sizes: LADIES_SIZES, tags: ["clearance", "special-discounts"], tryOn: "one-pieces", desc: "Retro-inspired printed fit & flare dress with a belt.", details: ["Fabric: Cotton blend", "Knee length", "Belt included", "Machine wash"], pop: 61, rating: 4.2 },
  { name: "Polka Dot Midi Dress", aud: "ladies", cat: "daily-wear", price: 1599, sale: 999, imgs: ["1502716119720-b23a93e5fe1b"], colors: ["maroon"], sizes: LADIES_SIZES, tags: ["clearance", "monsoon"], tryOn: "one-pieces", desc: "Classic maroon polka-dot midi with a flowing skirt.", details: ["Fabric: Crepe", "Midi length", "Short sleeves", "Machine wash"], pop: 55, rating: 4.3 },
  { name: "Maroon Corduroy Shirt Dress", aud: "ladies", cat: "daily-wear", price: 2099, imgs: ["1585487000160-6ebcfceb0d03"], colors: ["maroon"], sizes: LADIES_SIZES, tags: ["monsoon"], flags: ["new"], tryOn: "one-pieces", desc: "Cosy maroon corduroy shirt dress with gathered skirt.", details: ["Fabric: Cotton corduroy", "Button placket", "Gathered waist", "Machine wash"], pop: 50, rating: 4.4 },
  // ───── Short tops
  { name: "Ivory Off-Shoulder Ruffle Top", aud: "ladies", cat: "short-tops", price: 1199, sale: 899, imgs: ["1609505848912-b7c3b8b4beda"], colors: ["white"], sizes: LADIES_SIZES, tags: ["summer"], flags: ["trending", "new"], tryOn: "tops", desc: "Romantic off-shoulder ruffle top with puff sleeves.", details: ["Fabric: Cotton poplin", "Elasticated neckline", "Cropped length", "Machine wash"], pop: 82, rating: 4.6 },
  { name: "Floral Embroidered Knot Top", aud: "ladies", cat: "short-tops", price: 999, imgs: ["1564257631407-4deb1f99d992"], colors: ["white"], sizes: LADIES_SIZES, tags: ["summer"], tryOn: "tops", desc: "White shirt-style top with floral embroidery and a front knot.", details: ["Fabric: Cotton", "Front tie knot", "Short sleeves", "Machine wash"], pop: 60, rating: 4.3 },
  { name: "Blush Ruffle Statement Top", aud: "ladies", cat: "short-tops", price: 1399, sale: 1099, imgs: ["1581044777550-4cfa60707c03"], colors: ["pink"], sizes: LADIES_SIZES, tags: ["festive"], tryOn: "tops", desc: "Voluminous blush-pink ruffle top with a soft floral print.", details: ["Fabric: Georgette", "Puff sleeves", "Relaxed fit", "Hand wash"], pop: 57, rating: 4.4 },
  { name: "White Off-Shoulder Frill Dress", aud: "ladies", cat: "short-tops", price: 1499, imgs: ["1515372039744-b8f02a3ae446"], colors: ["white"], sizes: LADIES_SIZES, tags: ["summer"], tryOn: "one-pieces", desc: "Playful white off-shoulder frill mini – summer brunch ready.", details: ["Fabric: Cotton", "Tiered frills", "Mini length", "Machine wash"], pop: 52, rating: 4.2, out: true },
  // ───── Office wear
  { name: "Grey Tailored Sheath Dress", aud: "ladies", cat: "office-wear", price: 2499, sale: 1999, imgs: ["1617922001439-4a2e6562f328"], colors: ["grey"], sizes: LADIES_SIZES, tags: [], flags: ["best"], tryOn: "one-pieces", desc: "Polished grey sheath dress for confident workdays.", details: ["Fabric: Poly-viscose suiting", "Knee length", "Back zip", "Dry clean"], pop: 71, rating: 4.5 },
  { name: "Ivory Oversized Blazer", aud: "ladies", cat: "office-wear", price: 3299, sale: 2799, imgs: ["1632149877166-f75d49000351"], colors: ["white"], sizes: LADIES_SIZES, tags: [], flags: ["new", "trending"], tryOn: "tops", desc: "Oversized ivory blazer – layer over dresses or trousers.", details: ["Fabric: Suiting blend", "Single button", "Padded shoulders", "Dry clean"], pop: 69, rating: 4.6 },
  { name: "Camel Classic Long Coat", aud: "ladies", cat: "office-wear", price: 4499, imgs: ["1619086303291-0ef7699e4b31"], colors: ["beige"], sizes: LADIES_SIZES, tags: [], tryOn: "tops", desc: "Timeless camel long coat for travel and winter office days.", details: ["Fabric: Wool blend", "Notch lapel", "Front pockets", "Dry clean"], pop: 48, rating: 4.4 },
  { name: "Ivory Shirt Dress", aud: "ladies", cat: "office-wear", price: 1899, imgs: ["1617019114583-affb34d1b3cd"], colors: ["white"], sizes: LADIES_SIZES, tags: ["summer"], tryOn: "one-pieces", desc: "Crisp ivory shirt dress with a relaxed silhouette.", details: ["Fabric: Linen blend", "Button-down", "Mid-thigh length", "Machine wash"], pop: 45, rating: 4.3 },
  // ───── Co-ords / palazzo / innerwear
  { name: "Olive Belted Co-ord Romper", aud: "ladies", cat: "co-ord-sets", price: 1799, sale: 1399, imgs: ["1618932260643-eee4a2f652a6"], colors: ["olive", "black"], sizes: LADIES_SIZES, tags: ["summer"], flags: ["new"], tryOn: "one-pieces", desc: "Easy-wear olive romper with a ring belt – co-ord comfort in one piece.", details: ["Fabric: Linen blend", "Ring belt", "Adjustable straps", "Machine wash"], pop: 63, rating: 4.4 },
  { name: "Blush Pleated Palazzo Pants", aud: "ladies", cat: "palazzo", price: 899, sale: 699, imgs: ["1594633312681-425c7b97ccd1"], colors: ["pink", "white", "black"], sizes: LADIES_SIZES, tags: ["daily", "summer"], flags: ["best"], tryOn: "bottoms", desc: "Comfortable blush palazzo with elasticated waist – pairs with every kurti.", details: ["Fabric: Rayon", "Elasticated waist", "Side pockets", "Machine wash"], pop: 79, rating: 4.5 },
  { name: "Cotton Camisole – Pack of 2", aud: "ladies", cat: "innerwear", price: 599, sale: 499, imgs: [], colors: ["white", "black"], sizes: ["S", "M", "L", "XL"], tags: ["daily"], noTryOn: true, desc: "Soft, breathable cotton camisoles – the perfect layer under kurtis.", details: ["Fabric: 100% combed cotton", "Pack of 2", "Adjustable straps", "Machine wash"], pop: 68, rating: 4.5 },
  { name: "Seamless Comfort Slip", aud: "ladies", cat: "innerwear", price: 799, imgs: [], colors: ["beige", "black"], sizes: ["S", "M", "L", "XL"], tags: ["daily"], noTryOn: true, desc: "Seamless full-length slip for sheer sarees and gowns.", details: ["Fabric: Nylon spandex", "Seamless knit", "Full length", "Hand wash"], pop: 40, rating: 4.2 },
  // ───── Kids
  { name: "Girls' Polka Smock Dress", aud: "kids", cat: "girls-dresses", price: 1099, sale: 849, imgs: ["1518831959646-742c3a14ebf7"], colors: ["white", "black"], sizes: KIDS_SIZES, tags: ["summer"], flags: ["best", "trending"], tryOn: "one-pieces", desc: "Sweet polka-dot smock top-dress in soft cotton.", details: ["Fabric: Cotton", "Puff sleeves", "Back buttons", "Machine wash"], pop: 84, rating: 4.7 },
  { name: "Girls' Colour-Splash Festive Frock", aud: "kids", cat: "kids-ethnic-wear", price: 1299, sale: 999, imgs: ["1503454537195-1dcabb73ffb9"], colors: ["white", "multi"], sizes: KIDS_SIZES, tags: ["festive", "navratri"], flags: ["new"], tryOn: "one-pieces", desc: "Joyful white cotton frock – ready for Holi, Navratri and festival play.", details: ["Fabric: Soft cotton", "Sleeveless", "Twirl skirt", "Machine wash"], pop: 66, rating: 4.6 },
  { name: "Boys' Party Bow-Tie Set", aud: "kids", cat: "party-wear", price: 1899, sale: 1499, imgs: ["1519238263530-99bdd11df2ea"], colors: ["navy", "blue"], sizes: KIDS_SIZES, tags: ["wedding", "festive"], flags: ["best"], tryOn: "auto", desc: "Smart navy cardigan, shirt, bow-tie and shorts – the little gentleman's party set.", details: ["4-piece set", "Fabric: Cotton knit", "Clip-on bow tie", "Machine wash"], pop: 78, rating: 4.7 },
  { name: "Boys' Classic Polo T-Shirt", aud: "kids", cat: "boys-wear", price: 599, sale: 449, imgs: ["1471286174890-9c112ffca5b4"], colors: ["red", "navy", "white"], sizes: KIDS_SIZES, tags: ["summer", "daily"], flags: ["trending"], tryOn: "tops", desc: "Everyday cotton polo in bright red.", details: ["Fabric: Cotton piqué", "Ribbed collar", "Regular fit", "Machine wash"], pop: 73, rating: 4.5 },
  { name: "Boys' Sporty Track Jacket", aud: "kids", cat: "boys-wear", price: 1299, imgs: ["1596870230751-ebdfce98ec42"], colors: ["green", "navy"], sizes: KIDS_SIZES, tags: ["monsoon"], flags: ["new"], tryOn: "tops", desc: "Colour-block track jacket for active little ones.", details: ["Fabric: Polyester knit", "Full zip", "Side pockets", "Machine wash"], pop: 51, rating: 4.4 },
  { name: "Kids' Everyday Tee & Denim Set", aud: "kids", cat: "kids-sets", price: 999, sale: 799, imgs: ["1503944583220-79d8926ad5e2"], colors: ["grey", "white"], sizes: KIDS_SIZES, tags: ["daily"], tryOn: "auto", desc: "Comfortable printed tee with denim – for school-day weekends.", details: ["2-piece set", "Fabric: Cotton & denim", "Regular fit", "Machine wash"], pop: 59, rating: 4.4 },
  { name: "Kids' Denim Dungaree Set", aud: "kids", cat: "casual-wear", price: 1199, imgs: ["1555009393-f20bdb245c4d"], colors: ["blue"], sizes: KIDS_SIZES, tags: ["monsoon"], tryOn: "one-pieces", desc: "Classic denim dungarees with printed tee.", details: ["Fabric: Soft denim", "Adjustable straps", "Snap buttons", "Machine wash"], pop: 56, rating: 4.5 },
  { name: "Girls' Graphic Tee & Jogger", aud: "kids", cat: "casual-wear", price: 899, sale: 699, imgs: ["1631947430066-48c30d57b943"], colors: ["white", "grey"], sizes: KIDS_SIZES, tags: ["summer"], tryOn: "auto", desc: "Fun graphic tee with comfy joggers.", details: ["2-piece set", "Fabric: Cotton", "Elastic waist jogger", "Machine wash"], pop: 49, rating: 4.3 },
  { name: "Kids' Basic Cotton Tee – Pack of 3", aud: "kids", cat: "seasonal-collections", price: 899, sale: 649, imgs: ["1622290291468-a28f7a7dc6a8"], colors: ["white"], sizes: KIDS_SIZES, tags: ["summer", "clearance"], tryOn: "tops", desc: "Soft cotton basics for hot summer days – pack of 3.", details: ["Pack of 3", "Fabric: 100% cotton", "Tagless neck", "Machine wash"], pop: 64, rating: 4.6 },
  { name: "Girls' Layered Winter Dress", aud: "kids", cat: "seasonal-collections", price: 1499, imgs: ["1476234251651-f353703a034d"], colors: ["navy", "maroon"], sizes: KIDS_SIZES, tags: [], tryOn: "one-pieces", desc: "Layered knit dress for cooler months.", details: ["Fabric: Cotton knit", "Long sleeves", "Pairs with leggings", "Machine wash"], pop: 39, rating: 4.3, out: true },
];

function slugify(s: string) {
  return s.toLowerCase().replace(/['’]/g, "").replace(/&/g, "and").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

function buildProducts(): Product[] {
  return RAW.map((p, i) => {
    const sizes = p.sizes ?? (p.aud === "kids" ? KIDS_SIZES : LADIES_SIZES);
    const stock: Record<string, number> = {};
    sizes.forEach((s, j) => (stock[s] = p.out ? 0 : p.low ? (j === 1 ? 2 : 0) : 4 + ((i + j * 3) % 9)));
    return upgradeProduct({
      id: `p${String(i + 1).padStart(3, "0")}`,
      slug: slugify(p.name),
      name: p.name,
      audience: p.aud,
      categorySlug: p.cat,
      description: p.desc,
      details: p.details,
      price: p.price,
      salePrice: p.sale ?? null,
      images: p.imgs.map((id) => img(id, 1000)),
      tryOnImageIndex: 0,
      tryOnCategory: p.tryOn ?? "auto",
      tryOnEnabled: !p.noTryOn && p.imgs.length > 0,
      sizes,
      colors: p.colors.map((c) => C[c]),
      stock,
      tags: p.tags ?? [],
      isNew: !!p.flags?.includes("new"),
      isTrending: !!p.flags?.includes("trending"),
      isBestSeller: !!p.flags?.includes("best"),
      popularity: p.pop ?? 50,
      rating: p.rating ?? 4.5,
      reviewCount: 0,
      frequentlyBoughtWith: [],
      createdAt: iso(-(RAW.length - i)),
      updatedAt: iso(-(RAW.length - i)),
    });
  });
}

export function buildSeed() {
  const products = buildProducts();
  const byCat = (c: string) => products.filter((p) => p.categorySlug === c).map((p) => p.id);
  // frequently bought together pairs
  for (const p of products) {
    if (["kurtis", "cotton-kurtis", "feeding-kurtis"].includes(p.categorySlug)) p.frequentlyBoughtWith = [...byCat("palazzo"), ...byCat("innerwear").slice(0, 1)];
    else if (p.categorySlug === "sarees") p.frequentlyBoughtWith = byCat("innerwear").slice(1, 2).concat(byCat("gowns").slice(0, 1));
    else if (p.categorySlug === "palazzo") p.frequentlyBoughtWith = byCat("cotton-kurtis");
    else p.frequentlyBoughtWith = products.filter((q) => q.categorySlug === p.categorySlug && q.id !== p.id).slice(0, 2).map((q) => q.id);
  }

  const categories: Category[] = [
    ...LADIES_CATEGORIES.map(([slug, name], i) => ({ id: `c-l-${slug}`, slug, name, audience: "ladies" as const, sort: i, image: products.find((p) => p.categorySlug === slug)?.images[0] })),
    ...KIDS_CATEGORIES.map(([slug, name], i) => ({ id: `c-k-${slug}`, slug, name, audience: "kids" as const, sort: i, image: products.find((p) => p.categorySlug === slug)?.images[0] })),
  ];

  const settings: StoreSettings = {
    id: "store",
    storeName: "APARNA COLLECTIONS",
    tagline: "Your Style, Your Elegance – Only at Aparna Collections.",
    address: STORE_ADDRESS,
    phone: "+91 90119 48617", // from the store signboard
    whatsapp: "", // ← set in Admin → Settings (digits incl. country code, e.g. 91XXXXXXXXXX)
    email: "",
    instagram: INSTAGRAM_URL,
    facebook: "",
    hours: [
      { day: "Monday – Saturday", time: "" },
      { day: "Sunday", time: "" },
    ],
    freeShippingThreshold: 999,
    shippingFee: 79,
    announcement: "Free shipping on orders above ₹999 · Use WELCOME10 for 10% off your first order",
    sizeOptions: ["XS", "S", "M", "L", "XL", "XXL", "3XL", "Free Size", ...KIDS_SIZES, "1-2Y", "12-13Y"],
    colorOptions: [...BASIC_COLORS, ...Object.values(C).filter((c) => !BASIC_COLORS.some((b) => b.name === c.name))],
    instagramGallery: [
      "1610030469983-98e550d6193c", "1605763240000-7e93b172d754", "1597983073493-88cd35cf93b0", "1583391733956-3750e0ff4e8b",
      "1595777457583-95e059d581b8", "1518831959646-742c3a14ebf7", "1609505848912-b7c3b8b4beda", "1519238263530-99bdd11df2ea",
    ].map((id) => img(id, 600)),
  };

  const banners: Banner[] = [
    { id: "b1", placement: "hero", title: "The Festive Edit", subtitle: "Handpicked sarees, kurta sets & gowns for every celebration.", image: img("1617627143750-d86bc21e42bb", 1800), ctaLabel: "Shop Ladies Wear", ctaHref: "/ladies-wear", badge: "New Season", active: true, sort: 0 },
    { id: "b2", placement: "hero", title: "Grace in Every Drape", subtitle: "Your Style, Your Elegance – Only at Aparna Collections.", image: img("1583391733956-3750e0ff4e8b", 1800), ctaLabel: "Explore New Arrivals", ctaHref: "/new-arrivals", badge: "Just In", active: true, sort: 1 },
    { id: "b3", placement: "hero", title: "Little Ones, Big Style", subtitle: "Party wear, ethnic & everyday comfort for kids.", image: img("1519238263530-99bdd11df2ea", 1800), ctaLabel: "Shop Kids Wear", ctaHref: "/kids-wear", badge: "Kids", active: true, sort: 2 },
    { id: "b4", placement: "offer", title: "Festive Sale – Flat 20% Off", subtitle: "On orders above ₹2,499 with code FESTIVE20.", image: img("1597983073493-88cd35cf93b0", 1400), ctaLabel: "Shop the Sale", ctaHref: "/offers", badge: "Limited Time", endsAt: iso(5), active: true, sort: 0 },
    { id: "b5", placement: "seasonal", title: "Navratri Collection", subtitle: "Twirl into the festive season.", image: img("1605763240000-7e93b172d754", 1200), ctaLabel: "Shop Navratri", ctaHref: "/collections/navratri", active: true, sort: 0 },
    { id: "b6", placement: "seasonal", title: "Wedding Collection", subtitle: "Regal sarees & gowns.", image: img("1610030469983-98e550d6193c", 1200), ctaLabel: "Shop Wedding", ctaHref: "/collections/wedding", active: true, sort: 1 },
    { id: "b7", placement: "seasonal", title: "Summer Collection", subtitle: "Light, bright & breathable.", image: img("1596783074918-c84cb06531ca", 1200), ctaLabel: "Shop Summer", ctaHref: "/collections/summer", active: true, sort: 2 },
  ];

  const coupons: Coupon[] = [
    { id: "cp1", code: "WELCOME10", description: "10% off your first order (max ₹500)", type: "percent", value: 10, minOrder: 0, maxDiscount: 500, firstOrderOnly: true, usedCount: 0, active: true },
    { id: "cp2", code: "FESTIVE20", description: "Flat 20% off on orders above ₹2,499 (max ₹1,500)", type: "percent", value: 20, minOrder: 2499, maxDiscount: 1500, firstOrderOnly: false, usedCount: 0, expiresAt: iso(5), active: true },
    { id: "cp3", code: "FLAT200", description: "₹200 off on orders above ₹1,499", type: "flat", value: 200, minOrder: 1499, firstOrderOnly: false, usedCount: 0, active: true },
    { id: "cp4", code: "FREESHIP", description: "Free shipping on any order", type: "freeship", value: 0, minOrder: 0, firstOrderOnly: false, usedCount: 0, active: true },
    { id: "cp5", code: "BDAY15", description: "Birthday month special – 15% off (max ₹750). Valid during your birthday month for registered customers.", type: "percent", value: 15, minOrder: 999, maxDiscount: 750, firstOrderOnly: false, usedCount: 0, active: true },
  ];

  const adminEmail = (process.env.ADMIN_EMAIL || "admin@example.com").toLowerCase();
  let adminPass = process.env.ADMIN_PASSWORD;
  if (!adminPass) {
    if (process.env.NODE_ENV === "production") {
      // never ship a known default password: create an unusable random one and tell the operator
      adminPass = crypto.randomUUID() + crypto.randomUUID();
      console.warn("[aparna] ADMIN_PASSWORD is not set – the admin account was created with a random unusable password. Set ADMIN_PASSWORD and reset the database, or update the hash directly.");
    } else adminPass = "Admin@12345"; // local development only
  }
  const users: User[] = [
    { id: "u-admin", email: adminEmail, name: "Store Owner", passwordHash: bcrypt.hashSync(adminPass, 10), role: "admin", addresses: [], wishlist: [], loyaltyPoints: 0, referralCode: "OWNER", consent: { email: false, whatsapp: false }, createdAt: iso(-60) },
    { id: "u-demo", email: "demo@example.com", name: "Demo Customer", phone: "9000000000", passwordHash: bcrypt.hashSync("Demo@12345", 10), role: "customer", addresses: [{ id: "a1", name: "Demo Customer", phone: "9000000000", line1: "Flat 101, Sample Residency", line2: "Dhayari", city: "Pune", state: "Maharashtra", pincode: "411041", isDefault: true }], wishlist: ["p001", "p011"], loyaltyPoints: 120, referralCode: "DEMO100", consent: { email: true, whatsapp: false }, createdAt: iso(-40) },
  ];

  const reviewers = ["Priya S.", "Sneha K.", "Anjali P.", "Meera D.", "Pooja R.", "Kavya N.", "Rutuja M.", "Shraddha J."];
  const bodies = [
    ["Absolutely loved it!", "The fabric quality is beautiful and the fit is perfect. Got so many compliments."],
    ["Worth every rupee", "Colour is exactly as shown. Delivery was quick and packaging was lovely."],
    ["Elegant and comfortable", "Wore it for a family function – comfortable all day and looked very graceful."],
    ["Great fit", "Followed the size guide and it fit perfectly. Will order again."],
  ];
  const reviews: Review[] = [];
  products.forEach((p, i) => {
    const n = p.popularity > 80 ? 3 : p.popularity > 60 ? 2 : 1;
    for (let k = 0; k < n; k++) {
      const [title, body] = bodies[(i + k) % bodies.length];
      reviews.push({ id: `r${i}-${k}`, productId: p.id, name: reviewers[(i * 3 + k) % reviewers.length], rating: k === 2 ? 4 : 5, title, body, approved: true, verified: true, createdAt: iso(-(k * 7 + (i % 10))) });
    }
    p.reviewCount = n;
    p.rating = Math.round((reviews.filter((r) => r.productId === p.id).reduce((a, r) => a + r.rating, 0) / n) * 10) / 10;
  });

  // demo orders for the admin dashboard
  const orders: Order[] = [];
  const statuses: Order["status"][] = ["delivered", "delivered", "shipped", "packed", "confirmed", "placed", "delivered", "delivered", "out_for_delivery", "delivered", "cancelled", "delivered"];
  for (let k = 0; k < 14; k++) {
    const a = products[(k * 5) % products.length];
    const b = products[(k * 7 + 3) % products.length];
    const lines = [a, ...(k % 3 === 0 ? [b] : [])].map((p) => ({ productId: p.id, size: p.sizes[1] ?? p.sizes[0], color: p.colors[0].name, qty: 1, name: p.name, image: p.images[0] ?? "", unitPrice: p.salePrice ?? p.price, mrp: p.price }));
    const subtotal = lines.reduce((s, l) => s + l.unitPrice * l.qty, 0);
    const shipping = subtotal >= 999 ? 0 : 79;
    const status = statuses[k % statuses.length];
    const at = iso(-(28 - k * 2));
    orders.push({
      id: `o-demo-${k}`, number: `AC-${24001 + k}`, accessKey: `demokey${k}`, userId: k % 2 === 0 ? "u-demo" : null, email: "demo@example.com", phone: "9000000000",
      address: users[1].addresses[0], lines, subtotal, discount: 0, pointsRedeemed: 0, shipping, total: subtotal + shipping, couponCode: null,
      paymentMethod: k % 2 ? "cod" : "online", paymentStatus: status === "cancelled" ? "refunded" : k % 2 && status !== "delivered" ? "pending" : "paid",
      status, timeline: [{ status: "placed", at }, ...(status !== "placed" ? [{ status, at: iso(-(27 - k * 2)) }] : [])], createdAt: at,
    });
  }

  return {
    users, products, categories, orders, coupons, reviews, banners, settings: [settings],
    subscribers: [], notifyRequests: [], carts: [], messages: [], outbox: [], passwordResets: [],
    chatbot: [], chatSessions: [], chatSearches: [],
  };
}
