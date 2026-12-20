# Mapster — Flag, State Boundary & Geography Trivia Tool

**Mapster** is a standalone, Safe Space-ready geography puzzle inspired by Flagle, rebuilt with unlimited play (no daily limit), no repeats until every place is explored, two distinct modes, and 7 bonus trivia questions per round worth 100 points total.

## Purpose & Audience

- **Intended cohorts:** `Child`, `Teenager`, `Parent`, `YoungAdult`, `Adult`, `Family` (child-safe, `minAge: 8`, no parent required).
- **Learning goal:** Practise recognizing national flags, Indian state and union territory boundaries, capitals, geography trivia, shapes, landmarks, and world map locations.

## Modes

1. **Global (Flags):**
   - Identify a crisp vector national flag using up to **6 guesses** with Haversine distance, compass direction arrow, and proximity percentage clues.
   - Answer **7 bonus questions** drawn from: Capital, Neighbour, Currency, Language, Landmark, Population, World Rank, Oceans & Seas, "Hello" greeting, Famous Person, 2 Truths & 1 Lie, Country Shape silhouette (MCQ from real `world-atlas` geometry), National Emblem, Border Count, Antipodes, Signature Trivia, and an **interactive click-the-country world map** (non-MCQ).
2. **National (India):**
   - Identify an Indian state or union territory boundary silhouette using up to **6 guesses** with distance, direction, and proximity clues.
   - Answer **7 bonus questions** tailored to Indian geography, rankings (e.g., largest state, longest coastline), languages, greetings, landmarks, neighbours, water bodies, state animals, 2 Truths & 1 Lie, and border counts.

## Scoring & Special Effects

- **Main puzzle (Flag / State boundary):** **30 points**
- **7 bonus questions (one shown at a time):** **10 points each** (70 points total)
- **Round total:** **100 points**
- **3+ streak effect:** Celebratory burst and banner whenever 3 or more answers are correct in a row.
- **100-point mark effect:** Special finale confetti burst and trophy banner for completing a perfect round.
- **How to play (`?`):** Top-right button opens an accessible guide with distance, direction, and proximity examples.
- **Reduced motion & sound:** Respects `prefers-reduced-motion` and provides a sound toggle (or inherits host `soundEnabled` / `reducedMotion` props).

## Responsive Layout

- **Desktop (`>= 1024px`):** Two-column split dashboard inside the wide Safe Space container (`82rem`), with the visual stage (flag/silhouette + progress dots) on the left and active guessing / trivia panel on the right.
- **Mobile (`320px`, `390px`, `768px`):** Compact single-column vertical flow with 44px+ hit targets and zero horizontal overflow.

## Local Progress & No-Repeat Behaviour

- Progress is stored locally under versioned key `ss:mapster:v1` (`localStorage`).
- Once a country or Indian state/UT is shown, it is not repeated in that mode until every place in the deck has been explored.
- When a deck is complete, users can reset that mode with one click to replay.
- If `localStorage` is blocked or corrupted, Mapster safely falls back to in-memory state.

## Running Locally

```bash
npm install
npm run dev
```

Build for production:

```bash
npm run build
npm run start
```

## Optional Supabase Integration

Mapster works completely offline and standalone without any backend. To optionally sync anonymous round outcomes (no PII):

1. Copy `.env.example` to `.env.local` and set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`.
2. Apply `supabase/migrations/0001_mapster_schema.sql`.
3. `src/lib/supabase/mapsterSync.ts` writes completed round scores only when configured.

## Integrating into Safe Space

```tsx
import { Mapster, MAPSTER_CATALOGUE_METADATA } from "@/tools/mapster";

export default function MapsterPage() {
  return (
    <section className="safe-space-tool">
      <Mapster
        cohort="Teenager"
        soundEnabled={true}
        reducedMotion={false}
        onEvent={(event) => {
          // event.action: "view" | "complete" | "positive" | "negative"
        }}
        onExit={() => {}}
      />
    </section>
  );
}
```

Remove `data-ss-standalone` when embedded inside the Safe Space host shell so it inherits host CSS tokens directly.

## Files

- `src/tools/mapster/Mapster.tsx` — Main reusable component
- `src/tools/mapster/Mapster.module.css` — Scoped responsive styles using `--ss-*` tokens
- `src/tools/mapster/model.ts` — Scoring, round generation, bonus question pool logic
- `src/tools/mapster/geo.ts` — Haversine distance, bearing arrows, proximity %, seeded RNG
- `src/tools/mapster/countriesData.ts` — 20 curated countries with rich trivia
- `src/tools/mapster/indiaStatesData.ts` — 18 curated Indian states & UTs with SVG silhouettes
- `src/tools/mapster/metadata.ts` — Safe Space catalogue metadata & recommendation labels
- `src/tools/mapster/storage.ts` — Versioned local persistence (`ss:mapster:v1`)
- `src/tools/mapster/components/` — Flag, silhouette, world map picker, shape options, guess rows, bonus card, summary, how-to-play modal, celebration effects
- `src/lib/supabase/` — Optional anonymous Supabase client & sync
- `supabase/migrations/0001_mapster_schema.sql` — Database schema and RLS policies

## Data & Licences

- Flag SVGs: [`flag-icons`](https://github.com/lipis/flag-icons) (MIT)
- World map geometry: [`world-atlas`](https://github.com/topojson/world-atlas) (ISC / Natural Earth public domain)
- Icons: [`lucide-react`](https://lucide.dev/) (ISC)
- Geography facts and state silhouettes authored for this project.
