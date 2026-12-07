import { afterEach, describe, expect, it, vi } from "vitest";
import { getProduct, OffUnavailableError, parseOffProduct, searchProducts } from "@/lib/openfoodfacts";

afterEach(() => vi.unstubAllGlobals());

const json = (body: unknown, status = 200) =>
  Promise.resolve(new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } }));

describe("parseOffProduct", () => {
  it("pavadinimas, gamintojas, kiekis ir angliavandeniai", () => {
    expect(
      parseOffProduct({ product_name: "Coca-Cola", brands: "Coca-Cola", quantity: "0,5 l", nutriments: { carbohydrates_100g: 10.6 } }, "5449000000996"),
    ).toEqual({ barcode: "5449000000996", name: "Coca-Cola, 0,5 l", carbs100g: 10.6 });
  });
  it("lietuviškas pavadinimas pirmenybinis, trūkstami angliavandeniai – null", () => {
    expect(parseOffProduct({ product_name: "Oats", product_name_lt: "Avižų dribsniai", nutriments: {} }, "1234567890123")).toEqual({
      barcode: "1234567890123",
      name: "Avižų dribsniai",
      carbs100g: null,
    });
  });
  it("neleistina reikšmė atmetama", () => {
    expect(parseOffProduct({ product_name: "X", nutriments: { carbohydrates_100g: 250 } }, "12345678")?.carbs100g).toBeNull();
  });
});

describe("OFF API", () => {
  it("F5: randa produktą; NF15: siunčiamas tik kodas", async () => {
    const fetchMock = vi.fn(() => json({ status: 1, product: { product_name: "Cola", nutriments: { carbohydrates_100g: "10.6" } } }));
    vi.stubGlobal("fetch", fetchMock);
    expect(await getProduct("5449000000996")).toEqual({ barcode: "5449000000996", name: "Cola", carbs100g: 10.6 });
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toContain("/api/v2/product/5449000000996");
    expect(init.body).toBeUndefined();
    expect(JSON.stringify(init.headers)).not.toMatch(/@|cookie|authorization/i);
  });
  it("produkto nėra", async () => {
    vi.stubGlobal("fetch", vi.fn(() => json({ status: 0 })));
    expect(await getProduct("1111111111111")).toBeNull();
    vi.stubGlobal("fetch", vi.fn(() => json({}, 404)));
    expect(await getProduct("1111111111111")).toBeNull();
  });
  it("API nepasiekiama – OffUnavailableError (ne „nerasta“)", async () => {
    vi.stubGlobal("fetch", vi.fn(() => Promise.reject(new TypeError("fetch failed"))));
    await expect(getProduct("5449000000996")).rejects.toBeInstanceOf(OffUnavailableError);
    vi.stubGlobal("fetch", vi.fn(() => json({}, 503)));
    await expect(searchProducts("jogurtas")).rejects.toBeInstanceOf(OffUnavailableError);
  });
  it("F6: paieška filtruoja produktus be tinkamo kodo", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(() =>
        json({
          hits: [
            { code: "4770001234567", product_name: "Jogurtas", nutriments: { carbohydrates_100g: 12.5 } },
            { code: "abc", product_name: "Blogas" },
          ],
        }),
      ),
    );
    expect(await searchProducts("jogurtas")).toEqual([{ barcode: "4770001234567", name: "Jogurtas", carbs100g: 12.5 }]);
  });
  it("F6: paieškos API žymės ir užklausos simboliai", async () => {
    const fetchMock = vi.fn<(url: string) => Promise<Response>>(() =>
      json({ hits: [{ code: "4770207042603", product_name: "Jogurtas", brands: ["xx:Vilkyškių pieninė"] }] }),
    );
    vi.stubGlobal("fetch", fetchMock);
    expect(await searchProducts("jogurtas: 3,2%")).toEqual([
      { barcode: "4770207042603", name: "Jogurtas (Vilkyškių pieninė)", carbs100g: null },
    ]);
    const url = new URL(fetchMock.mock.calls[0][0]);
    expect(url.pathname).toBe("/search");
    expect(url.searchParams.get("q")).toBe("jogurtas\\: 3,2%");
  });
});
