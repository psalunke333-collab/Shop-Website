import type { Audience } from "./types";

export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/$/, "");
export const BRAND = "APARNA COLLECTIONS";
export const SLOGAN = "Your Style, Your Elegance – Only at Aparna Collections.";

export const STORE_ADDRESS =
  "Bhaskara H Wing, Shop No. 15, DSK Vishwa, Dhayari, Pune, Maharashtra, India";

export const INSTAGRAM_URL = "https://www.instagram.com/aparna_collections__/";
export const INSTAGRAM_HANDLE = "@aparna_collections__";

export const mapsEmbedUrl = (address: string) =>
  `https://www.google.com/maps?q=${encodeURIComponent(address)}&output=embed`;
export const mapsDirectionsUrl = (address: string) =>
  `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(address)}`;
export const mapsSearchUrl = (address: string) =>
  `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`;

export const audiencePath: Record<Audience, string> = {
  ladies: "/ladies-wear",
  kids: "/kids-wear",
};
export const audienceLabel: Record<Audience, string> = {
  ladies: "Ladies Wear",
  kids: "Kids Wear",
};

export const NAV = [
  { label: "Home", href: "/" },
  { label: "Ladies Wear", href: "/ladies-wear" },
  { label: "Kids Wear", href: "/kids-wear" },
  { label: "New Arrivals", href: "/new-arrivals" },
  { label: "Offers", href: "/offers" },
  { label: "About Us", href: "/about" },
  { label: "Contact", href: "/contact" },
];

/** Seasonal & festive collections – products opt in through their tags. */
export const COLLECTIONS: {
  slug: string;
  name: string;
  blurb: string;
  image: string;
  accent: string;
}[] = [
  { slug: "navratri", name: "Navratri Collection", blurb: "Nine nights of colour, twirl-ready ethnic wear.", image: img("1605763240000-7e93b172d754"), accent: "from-amber-500/70" },
  { slug: "diwali", name: "Diwali Collection", blurb: "Festive silks and sparkle for the festival of lights.", image: img("1617627143750-d86bc21e42bb"), accent: "from-rose-700/70" },
  { slug: "wedding", name: "Wedding Collection", blurb: "Sarees and gowns for every ceremony.", image: img("1610030469983-98e550d6193c"), accent: "from-purple-900/70" },
  { slug: "festive", name: "Festive Wear", blurb: "Celebration-ready looks for the whole family.", image: img("1597983073493-88cd35cf93b0"), accent: "from-fuchsia-800/70" },
  { slug: "summer", name: "Summer Collection", blurb: "Breathable cottons and easy silhouettes.", image: img("1596783074918-c84cb06531ca"), accent: "from-orange-400/70" },
  { slug: "monsoon", name: "Monsoon Collection", blurb: "Quick-dry fabrics in rain-washed hues.", image: img("1609357605129-26f69add5d6e"), accent: "from-teal-700/70" },
  { slug: "special-discounts", name: "Special Discounts", blurb: "Handpicked styles at special prices.", image: img("1595777457583-95e059d581b8"), accent: "from-purple-700/70" },
  { slug: "clearance", name: "Clearance Sale", blurb: "Last pieces – up to 50% off.", image: img("1572804013309-59a88b7e92f1"), accent: "from-red-700/70" },
];

export function img(id: string, w = 900) {
  return `https://images.unsplash.com/photo-${id}?w=${w}&q=80&auto=format&fit=crop`;
}

export const SIZE_GUIDE = {
  ladies: {
    headers: ["Size", "Bust (in)", "Waist (in)", "Hip (in)", "Kurti length (in)"],
    rows: [
      ["XS", "32", "26", "35", "44"],
      ["S", "34", "28", "37", "44"],
      ["M", "36", "30", "39", "45"],
      ["L", "38", "32", "41", "45"],
      ["XL", "40", "34", "43", "46"],
      ["XXL", "42", "36", "45", "46"],
      ["3XL", "44", "38", "47", "46"],
    ],
  },
  kids: {
    headers: ["Size", "Age", "Height (cm)", "Chest (in)", "Waist (in)"],
    rows: [
      ["1-2Y", "1–2 yrs", "80–92", "20", "19"],
      ["2-3Y", "2–3 yrs", "92–98", "21", "20"],
      ["3-4Y", "3–4 yrs", "98–104", "22", "20.5"],
      ["4-5Y", "4–5 yrs", "104–110", "23", "21"],
      ["6-7Y", "6–7 yrs", "116–122", "24.5", "22"],
      ["8-9Y", "8–9 yrs", "128–134", "26", "23"],
      ["10-11Y", "10–11 yrs", "140–146", "28", "24"],
      ["12-13Y", "12–13 yrs", "152–158", "30", "25"],
    ],
  },
};
