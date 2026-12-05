# Angliavandenių skaičiuoklė

Nemokamas, savarankiškai talpinamas angliavandenių skaičiavimo dienoraštis sergantiems
diabetu. Produktą galima rasti nuskenavus brūkšninį kodą, įvedus kodą ar pavadinimą; maistinė
informacija gaunama iš „Open Food Facts“ ir saugoma vietinėje duomenų bazėje. Sistema
apskaičiuoja angliavandenius pagal suvalgytą kiekį gramais (0,1 g tikslumu), rodo dienos ir
valgymų sumas bei angliavandenių vienetus (AV) ir leidžia eksportuoti dienoraštį gydytojui.

> Sistema nėra medicinos priemonė: ji neteikia insulino dozavimo rekomendacijų, o tik
> apskaičiuoja angliavandenių kiekį.

## Diegimas savo serveryje (Docker Compose)

Reikia [Docker](https://docs.docker.com/engine/install/) su Compose priedu.

```bash
git clone https://github.com/G3RWW/Diabetes_carb_calculator.git
cd Diabetes_carb_calculator
docker compose up -d
```

Programa pasiekiama adresu <https://localhost>. Paleidžiami keturi konteineriai:

| Konteineris | Paskirtis |
| --- | --- |
| `db` | PostgreSQL 16 duomenų bazė (tomas `db-data`) |
| `migrate` | pritaiko duomenų bazės migracijas ir baigia darbą |
| `app` | Next.js programa |
| `caddy` | HTTPS (NF14): domenui sertifikatas gaunamas automatiškai, `localhost` ir IP adresams naudojamas vietinis sertifikatas |

**Pirmoji sukurta paskyra tampa administratoriaus paskyra.** Užsiregistruokite iškart po
įdiegimo, o jei kitų vartotojų nereikia, administravimo lange išjunkite registraciją.

Nebūtini nustatymai – `.env` failas šalia `docker-compose.yml` (žr. `.env.example`):

| Kintamasis | Numatyta | Paskirtis |
| --- | --- | --- |
| `SITE_ADDRESS` | `localhost` | Domenas, pvz., `skaiciuokle.example.lt` (turi rodyti į serverį, atviri 80 ir 443 prievadai) |
| `POSTGRES_PASSWORD` | `carbs` | Duomenų bazės slaptažodis (DB nepasiekiama iš išorės, bet rekomenduojama pakeisti prieš pirmą paleidimą) |
| `AUTH_SECRET` | sugeneruojamas | Sesijų raktas; nenurodžius sugeneruojamas ir saugomas tome `app-data` |
| `HTTP_PORT`, `HTTPS_PORT` | `80`, `443` | Išoriniai prievadai |

Kamera naršyklėje veikia tik per HTTPS, todėl telefone atidarykite `https://` adresą (vietinio
sertifikato atveju naršyklė parodys įspėjimą).

### Atnaujinimas

```bash
git pull
docker compose up -d --build
```

Migracijos pritaikomos automatiškai, vartotojų duomenys išlieka (NF13). Prieš atnaujinant
rekomenduojama administravimo lange sukurti atsarginę kopiją.

### Atsarginės kopijos

Administravimo lange (**Administravimas → Atsarginės kopijos**) mygtukas „Sukurti kopiją“
atsisiunčia visą duomenų bazę JSON failu, o „Atkurti“ pakeičia visus duomenis kopijos
duomenimis. Netinkamas failas duomenų nepakeičia. Papildomai galima naudoti ir
`docker compose exec db pg_dump -U carbs carbs > kopija.sql`.

## Diegimas „Vercel“

Projektas veikia ir „Vercel“ su išorine PostgreSQL duomenų baze (pvz., „Neon“). Reikalingi
aplinkos kintamieji: `DATABASE_URL` ir `AUTH_SECRET` (jei yra, migracijoms naudojamas
tiesioginis `DATABASE_URL_UNPOOLED` / `POSTGRES_URL_NON_POOLING`).

Vercel paleidžia `npm run vercel-build` (`scripts/vercel-build.mjs`): produkcijos diegimo metu
pirmiausia pritaikomos DB migracijos, tada kompiliuojama programa. Jei DB sukurta be migracijų
istorijos (`prisma db push`), pradinė migracija pažymima kaip pritaikyta automatiškai. Peržiūros
(preview) diegimai migracijų nevykdo, kad nepakeistų bendros DB dar nesujungtu kodu
(priverstinai – `MIGRATE_ON_BUILD=1`). Migracija vykdoma vienoje transakcijoje: nepavykus
duomenys lieka nepakeisti, o diegimas nutraukiamas.

## Kūrimas

Reikia Node.js 22 ir PostgreSQL 16.

```bash
npm install
cp .env.example .env              # nurodykite DATABASE_URL ir AUTH_SECRET (npx auth secret)
npx prisma migrate deploy
npm run dev
```

| Komanda | Paskirtis |
| --- | --- |
| `npm run dev` | kūrimo serveris (<http://localhost:3000>) |
| `npm run build && npm start` | produkcinis paleidimas |
| `npm test` | vienetų testai (Vitest) |
| `npm run test:coverage` | vienetų testai su verslo logikos padengimu (NF12, riba 60 %) |
| `npm run lint`, `npm run typecheck` | statinė analizė |
| `node tests/e2e/run.js` | E2E testai pagal testavimo atvejus TA1–TA17, žr. [tests/e2e/README.md](tests/e2e/README.md) |

Skenavimą telefone kūrimo metu galima išbandyti su `npm run dev -- --experimental-https`
ir `ALLOWED_DEV_ORIGINS=<kompiuterio IP>` (`.env`).

### Struktūra

| Kelias | Turinys |
| --- | --- |
| `lib/carbs.ts`, `lib/validation.ts`, `lib/lockout.ts`, `lib/csv.ts`, `lib/dates.ts` | verslo logika be priklausomybių (padengta vienetų testais) |
| `lib/products.ts`, `lib/openfoodfacts.ts` | produktų paieška: vietinė DB → „Open Food Facts“, kešavimas (F5, F6, F19) |
| `lib/diary.ts`, `lib/backup.ts`, `lib/accounts.ts` | dienoraštis, atsarginės kopijos, paskyros |
| `app/` | langai L1–L12 ir REST API (`app/api`) |
| `prisma/schema.prisma` | duomenų modelis pagal projektavimo dokumento 3.2.2 skyrių |

## Reikalavimų įgyvendinimas

| Reikalavimas | Kur įgyvendinta |
| --- | --- |
| F1, F2, NF16 registracija, prisijungimas, blokavimas po 5 bandymų 15 min. | `/signup`, `/login`, `auth.ts`, `lib/lockout.ts` |
| F3, F4 skenavimas kamera ir kodas ranka | `/scan` |
| F5, F19 paieška pagal kodą, kešavimas, veikimas be API | `/lookup/[kodas]`, `lib/products.ts` (langai L8, L8b) |
| F6, F17 paieška pagal pavadinimą, paskutiniai 10 produktų | `/search` |
| F7, F8 produkto kūrimas ir taisymas | `/products/new`, `/products/[id]/edit` |
| F9, F10 įrašo pridėjimas, skaičiavimas 0,1 g tikslumu | `/products/[id]`, `lib/carbs.ts` |
| F11, F12 įrašo redagavimas ir šalinimas | `/entries/[id]` |
| F13, F14, NF3 dienos ir valgymų sumos, kalendorius | `/`, `/calendar` |
| F15, F16 AV dydis, dienos tikslas ir įspėjimas | `/settings`, `/` |
| F18 eksportas CSV | `/settings`, `/api/export` |
| F20, NF13 registracijos valdymas, paskyros, atsarginės kopijos | `/admin` |
| NF1, NF2, NF4 prisitaikanti sąsaja, 16 px šriftas, lietuvių kalba, kablelis | `app/globals.css`, `lib/carbs.ts` |
| NF11 diegimas viena komanda | `docker-compose.yml`, `Dockerfile` |
| NF14 slaptažodžių maišos (bcrypt), HTTPS | `lib/accounts.ts`, `docker/Caddyfile` |
| NF15 BDAR: tik savo duomenys, paskyros ištrynimas, į OFF – tik kodas | `lib/session.ts`, `/api/account`, `lib/openfoodfacts.ts` |

## Technologijos

Next.js 16 (App Router), React 19, TypeScript, PostgreSQL + Prisma 7, Auth.js (NextAuth v5),
bcrypt, html5-qrcode, Vitest, Playwright, Docker Compose, Caddy. Šriftas Inter įtrauktas į
programą (`@fontsource-variable/inter`), todėl išoriniai šriftų serveriai nenaudojami.
