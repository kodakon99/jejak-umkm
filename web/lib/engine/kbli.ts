// KBLI business codes: the few that fit Jejak's business types, with their official titles.
// Verified on oss.go.id 2026-11-23; KBLI 2025 (Peraturan BPS 7/2025 replaces KBLI 2020).
// Only codes checked against OSS live here; anything else is shown as the bare number the owner typed.
// ponytail: four hand-checked codes; load the full BPS list if owners need titles for other codes.
import type { T } from "../i18n.ts";

type Pair = [id: string, en: string];
type Code = { title: string; kind: Pair; fits: string[]; source: string };

export const KBLI: Record<string, Code> = {
  "47111": {
    title: "Perdagangan Eceran Berbagai Macam Barang yang Utamanya Makanan, Minuman, atau Tembakau dengan Sistem Swalayan",
    kind: ["toko swalayan atau minimarket", "a self-service shop or minimarket"],
    fits: ["Toko sembako"],
    source: "https://oss.go.id/en/kbli/konversi/47111",
  },
  "47112": {
    title: "Perdagangan Eceran Berbagai Macam Barang yang Utamanya Makanan, Minuman, atau Tembakau Selain dengan Sistem Swalayan",
    kind: ["toko kelontong (bukan swalayan)", "a corner shop (not self-service)"],
    fits: ["Warung kelontong", "Toko sembako"],
    source: "https://oss.go.id/en/kbli/konversi/47112",
  },
  // KBLI 2020 56102 "Rumah/Warung Makan" became 2025 56101; 2025 56102 is tents, carts and food trucks.
  "56101": {
    title: "Aktivitas Penyediaan Makanan di Bangunan Tetap",
    kind: ["warung makan di bangunan tetap", "a food stall in a permanent building"],
    fits: ["Warung makan"],
    source: "https://oss.go.id/en/kbli/konversi/56102",
  },
  "56102": {
    title: "Aktivitas Penyediaan Makanan di Bangunan Tidak Tetap",
    kind: ["usaha makanan di tenda, gerobak, atau food truck", "a food business in a tent, cart or food truck"],
    fits: ["Warung makan"],
    source: "https://oss.go.id/en/kbli/detail/745ac82e-8336-5930-bc92-5176125b68d7",
  },
};

// Codes to suggest before the owner registers. Online sellers have no single code
// (KBLI 2020 47919 split into 63 codes by product in 2025), so they get none.
export function kbliSuggest(businessType: string): { code: string; title: string; when?: Pair }[] {
  if (businessType === "Warung kelontong" || businessType === "Toko sembako") return [{ code: "47112", title: KBLI["47112"].title }];
  if (businessType === "Warung makan") return [
    { code: "56101", title: KBLI["56101"].title, when: ["di bangunan tetap", "in a permanent building"] },
    { code: "56102", title: KBLI["56102"].title, when: ["di tenda, gerobak, atau food truck", "in a tent, cart or food truck"] },
  ];
  return [];
}

// false only when we know the code and know it is for another kind of business.
export function kbliFits(code: string, businessType: string): boolean {
  const k = KBLI[code];
  const known = ["Warung kelontong", "Toko sembako", "Warung makan"].includes(businessType);
  return !k || !known || k.fits.includes(businessType);
}

// The evidence-pack line: the owner's own code, its official title only when verified, never a guess.
export function kbliLine(code: string | undefined, t: T): string {
  const c = code?.trim();
  if (!c) return t("Kode KBLI belum diisi.", "KBLI code not entered.");
  const k = KBLI[c];
  return t(`KBLI di NIB pemilik: ${c}`, `KBLI on the owner's NIB: ${c}`) + (k ? ` · ${k.title} (KBLI 2025)` : "");
}
