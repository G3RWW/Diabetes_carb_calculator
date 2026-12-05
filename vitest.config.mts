import { defineConfig } from "vitest/config";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  resolve: { alias: { "@": root } },
  test: {
    include: ["tests/unit/**/*.test.ts"],
    coverage: {
      provider: "v8",
      // Verslo logika (NF12: ≥ 60 %).
      include: ["lib/carbs.ts", "lib/validation.ts", "lib/lockout.ts", "lib/csv.ts", "lib/dates.ts", "lib/meals.ts", "lib/openfoodfacts.ts"],
      thresholds: { lines: 60, functions: 60, branches: 60, statements: 60 },
    },
  },
});
