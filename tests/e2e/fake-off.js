// Minimal Open Food Facts stand-in. GET /__down and /__up toggle availability.
const http = require("http");
let down = false;
const requests = [];
const products = {
  "5449000000996": { product_name: "Coca-Cola", brands: "Coca-Cola", quantity: "0,5 l", nutriments: { carbohydrates_100g: 10.6 } },
  "4770000000001": { product_name: "Be duomenų", nutriments: {} },
  "4770000000002": { product_name: "Natūralus jogurtas", brands: "Pieno žvaigždės", nutriments: { carbohydrates_100g: 4.7 } },
};
http.createServer((req, res) => {
  const url = new URL(req.url, "http://x");
  if (url.pathname === "/__down") { down = true; return res.end("down"); }
  if (url.pathname === "/__up") { down = false; return res.end("up"); }
  if (url.pathname === "/__requests") { res.setHeader("Content-Type", "application/json"); return res.end(JSON.stringify(requests)); }
  requests.push({ url: req.url, headers: req.headers });
  if (down) { res.statusCode = 503; return res.end("unavailable"); }
  res.setHeader("Content-Type", "application/json");
  const m = url.pathname.match(/^\/api\/v2\/product\/(\d+)$/);
  if (m) {
    const p = products[m[1]];
    return res.end(JSON.stringify(p ? { status: 1, product: p } : { status: 0 }));
  }
  if (url.pathname === "/search") {
    const q = (url.searchParams.get("q") || "").toLowerCase();
    const hits = Object.entries(products)
      .filter(([, p]) => p.product_name.toLowerCase().includes(q.slice(0, 4)))
      .map(([code, p]) => ({ code, ...p, brands: p.brands ? [`xx:${p.brands}`] : undefined }));
    return res.end(JSON.stringify({ hits, count: hits.length }));
  }
  res.statusCode = 404; res.end("{}");
}).listen(4010, () => console.log("fake OFF on 4010"));
