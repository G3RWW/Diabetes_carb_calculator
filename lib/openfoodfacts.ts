// „Open Food Facts“ API klientas (F5, F6).
// NF15: į API siunčiamas tik brūkšninis kodas arba paieškos tekstas – jokių vartotojo duomenų.

const BASE_URL = process.env.OFF_BASE_URL || "https://world.openfoodfacts.org";
const TIMEOUT_MS = Number(process.env.OFF_TIMEOUT_MS || 4000);
// OFF prašo identifikuoti programą; nurodomas tik programos pavadinimas.
const USER_AGENT = "AngliavandeniuSkaiciuokle/1.0 (self-hosted)";

export class OffUnavailableError extends Error {
  constructor(cause?: unknown) {
    super("Open Food Facts nepasiekiamas", { cause });
    this.name = "OffUnavailableError";
  }
}

export type OffProduct = {
  barcode: string;
  name: string;
  /** null, kai API neturi angliavandenių kiekio. */
  carbs100g: number | null;
};

type RawProduct = {
  code?: string;
  product_name?: string;
  product_name_lt?: string;
  product_name_en?: string;
  brands?: string;
  quantity?: string;
  nutriments?: Record<string, unknown>;
};

const FIELDS = "code,product_name,product_name_lt,product_name_en,brands,quantity,nutriments";

async function request(path: string): Promise<unknown> {
  let res: Response;
  try {
    res = await fetch(`${BASE_URL}${path}`, {
      headers: { "User-Agent": USER_AGENT, Accept: "application/json" },
      signal: AbortSignal.timeout(TIMEOUT_MS),
      cache: "no-store",
    });
  } catch (err) {
    throw new OffUnavailableError(err);
  }
  // 404 reiškia „produktas nerastas“, o ne sutrikimą.
  if (res.status === 404) return null;
  if (!res.ok) throw new OffUnavailableError(`HTTP ${res.status}`);
  try {
    return await res.json();
  } catch (err) {
    throw new OffUnavailableError(err);
  }
}

export function parseOffProduct(raw: RawProduct, barcode?: string): OffProduct | null {
  const code = barcode ?? raw.code;
  if (!code) return null;
  const baseName =
    raw.product_name_lt?.trim() || raw.product_name?.trim() || raw.product_name_en?.trim() || "";
  const brand = raw.brands?.split(",")[0]?.trim();
  let name = baseName || brand || "Nežinomas produktas";
  if (baseName && brand && !baseName.toLowerCase().includes(brand.toLowerCase())) {
    name = `${baseName} (${brand})`;
  }
  if (raw.quantity?.trim()) name = `${name}, ${raw.quantity.trim()}`;

  const value = raw.nutriments?.carbohydrates_100g;
  const carbs = typeof value === "string" ? Number(value) : value;
  const carbs100g =
    typeof carbs === "number" && Number.isFinite(carbs) && carbs >= 0 && carbs <= 100
      ? Math.round(carbs * 10) / 10
      : null;
  return { barcode: code, name: name.slice(0, 150), carbs100g };
}

/** Produktas pagal brūkšninį kodą; null – produkto nėra. Meta OffUnavailableError. */
export async function getProduct(barcode: string): Promise<OffProduct | null> {
  const data = (await request(
    `/api/v2/product/${encodeURIComponent(barcode)}?fields=${FIELDS}`,
  )) as { status?: number; product?: RawProduct } | null;
  if (!data || data.status !== 1 || !data.product) return null;
  return parseOffProduct(data.product, barcode);
}

/** Paieška pagal pavadinimą. Meta OffUnavailableError. */
export async function searchProducts(text: string, limit = 10): Promise<OffProduct[]> {
  const params = new URLSearchParams({
    search_terms: text,
    search_simple: "1",
    action: "process",
    json: "1",
    page_size: String(limit),
    fields: FIELDS,
  });
  const data = (await request(`/cgi/search.pl?${params}`)) as { products?: RawProduct[] } | null;
  return (data?.products ?? [])
    .map((p) => parseOffProduct(p))
    .filter((p): p is OffProduct => p !== null && /^(\d{8}|\d{13})$/.test(p.barcode));
}
