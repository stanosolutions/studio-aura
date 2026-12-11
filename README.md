# Studio Aura – online rezervačný systém (demo)

Portfóliový projekt: rezervačný systém pre fiktívne kaderníctvo. Všetky údaje sú ukážkové a ukladajú sa iba do `localStorage` prehliadača.

**Technológie:** Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4, Lucide ikony.

## Funkcie

- **Rezervácia (`/`)** – výber služby, dátumu v kalendári a voľného času, kontaktné údaje s validáciou, potvrdenie s kódom rezervácie a exportom do kalendára (.ics).
- **Ochrana pred dvojitou rezerváciou** – termíny sa počítajú podľa dĺžky služby a otváracích hodín; prekrývajúce sa časy nie je možné vybrať a pri odoslaní sa dostupnosť overí znova.
- **Administrácia (`/admin`, DEMO bez prihlásenia)** – štatistiky, dnešný program, zoznam rezervácií a zákazníkov, vyhľadávanie, filtre (stav, služba, obdobie), potvrdenie / zrušenie / odstránenie, obnovenie demo dát.

## Spustenie

```bash
npm install
npm run dev
```

Aplikácia beží na http://localhost:3000, administrácia na http://localhost:3000/admin.

Produkčný build: `npm run build` a `npm start`.
