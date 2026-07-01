## Célkitűzés

A `/` főoldalon marad a Legendary kártya, mellette (desktop) / alatta (mobil) egy prémium **Card Studio** panel, amivel a kártya tartalma, ritkasága, tipográfiája, színei, sarok-lekerekítése és holo-intenzitása élőben szerkeszthető. Mentés (localStorage) és teljes ZIP export.

## Layout

```text
Desktop (≥ lg):                       Mobil:
┌──────────────┬─────────────┐        ┌──────────────┐
│              │  ⚙ Studio   │        │    Card      │
│    Card      │  ─────────  │        ├──────────────┤
│              │  Content    │        │  ⚙ Studio    │
│              │  Theme      │        │  (accordion) │
│              │  Style      │        └──────────────┘
│              │  [Save][Zip]│
└──────────────┴─────────────┘
```

Grid: `grid-cols-1 lg:grid-cols-[minmax(380px,520px)_minmax(360px,440px)]`, `gap-12`, középre igazítva. A régi gallery-grid megszűnik.

## Card Studio panel (prémium UI)

Egyetlen összecsukható panel, glass háttérrel, hogy illeszkedjen a kártya nyelvezetéhez: `backdrop-filter: blur(20px) saturate(140%)`, arany 1px gradient border, belső puha shadow, `Fraunces` szekció-fejlécek + `Inter` kontrolok.

**Tabok** (shadcn `Tabs`):
1. **Content** — `title`, `titleSmall`, `titleAccent` (Input mezők, karakter-számláló)
2. **Image** — háttérkép: fájl-upload (drag&drop zone) → base64 data URL a localStorage-ba; VAGY külső URL Input; „Reset to default" gomb
3. **Theme** — 4 nagy vizuális chip: `common / rare / epic / legendary`. Aktív chipen holo shimmer.
4. **Style** — finomhangolás:
   - Cím-gradient 3 színpont (shadcn ColorPicker popover, hex)
   - Border/glow gradient 2 színpont
   - `--font-display` választó (Fraunces / Cinzel / Playfair) + `--font-sans` (Inter / Manrope / Space Grotesk)
   - `border-radius` slider (16–48 px)
   - `holoIntensity` slider (0–1.5) — shader uniform
   - `particleDensity` slider (0–2) — jövőbeli használatra token

**Footer** action bar (sticky a panel alján):
- `Save` (primary, arany gradient) — localStorage kulcs `dawn-of-kings.card-config.v1`, toast visszajelzés
- `Reset` — visszaáll a defaultra
- `Export .zip` (secondary) — teljes csomag letöltés

Minden kontrol változása **azonnal él a kártyán** (nem kell Save). A Save csak azt rögzíti, hogy oldalfrissítés után is ez legyen.

## Adatmodell

```ts
// src/components/liquid-glass-card/config.ts
export type CardConfig = {
  content: { title: string; titleSmall?: string; titleAccent?: string };
  image: { src: string; kind: "default" | "url" | "upload" };
  rarity: "common" | "rare" | "epic" | "legendary";
  style: {
    titleGradient: [string, string, string];
    borderGradient: [string, string];
    fontDisplay: string;
    fontSans: string;
    radius: number;
    holoIntensity: number;
    particleDensity: number;
  };
};
```

- `useCardConfig()` hook: `useSyncExternalStore` a localStorage-ra + in-memory draft state (élő preview a Save előtt is).
- A `LiquidGlassCard` komponens propokból dolgozik, a főoldal a hookból hidratálja.
- A `holo-shader.ts` kap egy `intensity` uniformot, a config `holoIntensity`-t adja tovább.

## Export (.zip)

Új dependency: `jszip` (kicsi, böngészőben fut).

Az `Export .zip` gomb ezt a struktúrát adja:

```text
liquid-glass-card/
  README.md               # használati útmutató + prop lista
  card-config.json        # a jelenlegi CardConfig JSON-ban
  LiquidGlassCard.tsx     # a komponens forrás (fetch az /src/-ből futásidőben, string sablonba töltve)
  holo-shader.ts
  types.ts
  card.css                # a hozzá tartozó @theme tokenek + rarity CSS változók, a jelenlegi értékekre feloldva
  assets/
    background.jpg        # ha upload, a base64 → binary; ha default, a legendary jpg fetch-elve
    fonts.txt             # melyik @fontsource csomagot kell `bun add`-elni
```

A komponens és shader forrásokat build-time `?raw` importtal olvassuk (`import cardSrc from "@/components/liquid-glass-card/index.tsx?raw"`), a `card.css`-t template stringgel a jelenlegi config alapján generáljuk. Trigger: `URL.createObjectURL(blob)` + rejtett `<a download>`.

## Fájlok

**Új:**
- `src/components/liquid-glass-card/config.ts` — típus, defaultConfig, storage kulcs
- `src/components/liquid-glass-card/use-card-config.ts` — hook + persist
- `src/components/card-studio/index.tsx` — panel shell (Tabs + footer)
- `src/components/card-studio/content-tab.tsx`
- `src/components/card-studio/image-tab.tsx` — dropzone, base64
- `src/components/card-studio/theme-tab.tsx` — rarity chips
- `src/components/card-studio/style-tab.tsx` — color pickers, sliders, font select
- `src/components/card-studio/export.ts` — ZIP építő
- `src/components/card-studio/color-field.tsx` — mini shadcn popover color input

**Módosított:**
- `src/routes/index.tsx` — 2-oszlopos layout, hook használata, gallery törölve
- `src/components/liquid-glass-card/index.tsx` — új `intensity`, `radius`, `titleGradient`, `borderGradient`, `fontDisplay`, `fontSans` propok támogatása inline style / CSS változókon át
- `src/components/liquid-glass-card/holo-shader.ts` — `intensity` uniform
- `src/styles.css` — új CSS változók (`--card-radius`, `--card-title-grad`, `--card-border-grad`) hogy futásidőben overrideolhatók legyenek

**Új dependency:** `jszip`, `@fontsource-variable/playfair-display`, `@fontsource/cinzel`, `@fontsource-variable/manrope`, `@fontsource-variable/space-grotesk` (a Style tab font választóihoz).

## A11y & UX

- Panel `role="region"` + `aria-label="Card studio"`
- Minden kontrolnak `<Label>` és `aria-describedby` a jelenlegi értékkel
- Kollapszolt állapot mobilon (`<details>` szemantika)
- `prefers-reduced-motion`: shader/particles maradnak lekapcsolhatók
- Save/Export toast (`sonner`)
- Nincs backend, semmi telemetria — teljes state a kliensen

## Ami nem változik

- A kártya vizuális rétegei, shader logika, tilt, particle rendszer (csak bemenetet kapnak új propokból)
- Ritkasági defaultok — a Style tab az aktuális rarity presetből indul, felülírható
- SEO head — ugyanaz az egy landing marad

## Eredmény

Egy főoldal, ahol a kártya és a mellette lévő Studio panel egyben él. Bárki a kártya tartalmát, képét, ritkasági témáját és minden vizuális tokenjét élőben szerkesztheti, Save-vel rögzítheti localStorage-ba (oldalfrissítés-tűrő), és egyetlen kattintással letöltheti a teljes, önmagában futóképes komponens-csomagot ZIP-ben.
