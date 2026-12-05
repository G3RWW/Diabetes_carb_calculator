// Vercel build: pritaiko DB migracijas (tik produkcijos diegimui) ir sukompiliuoja programą.
// Vercel paleidžia tik `next build`, todėl be šio žingsnio nauja DB schema nebūtų sukurta.
// Peržiūros (preview) diegimai migracijų nevykdo, kad neatnaujintų bendros produkcijos DB
// dar nesujungtu kodu; jei reikia, nustatykite MIGRATE_ON_BUILD=1.
import { spawnSync } from "node:child_process";

const INIT_MIGRATION = "20260707110233_init";

function run(cmd, args, { capture = false } = {}) {
  const res = spawnSync(cmd, args, {
    stdio: capture ? ["inherit", "pipe", "pipe"] : "inherit",
    encoding: "utf8",
    env: process.env,
  });
  if (capture) {
    process.stdout.write(res.stdout ?? "");
    process.stderr.write(res.stderr ?? "");
  }
  return { code: res.status ?? 1, output: `${res.stdout ?? ""}${res.stderr ?? ""}` };
}

const shouldMigrate =
  process.env.VERCEL_ENV === "production" || process.env.MIGRATE_ON_BUILD === "1";

if (shouldMigrate) {
  console.log("> prisma migrate deploy");
  let res = run("npx", ["prisma", "migrate", "deploy"], { capture: true });
  if (res.code !== 0 && res.output.includes("P3005")) {
    // DB sukurta be migracijų istorijos (pvz., `prisma db push`): pažymime pradinę migraciją
    // kaip pritaikytą ir pritaikome likusias.
    console.log(`> baseline: prisma migrate resolve --applied ${INIT_MIGRATION}`);
    const baseline = run("npx", ["prisma", "migrate", "resolve", "--applied", INIT_MIGRATION]);
    if (baseline.code !== 0) process.exit(baseline.code);
    res = run("npx", ["prisma", "migrate", "deploy"], { capture: true });
  }
  if (res.code !== 0) process.exit(res.code);
} else {
  console.log(`> migracijos praleistos (VERCEL_ENV=${process.env.VERCEL_ENV ?? "nenurodyta"})`);
}

const build = run("npx", ["next", "build"]);
process.exit(build.code);
