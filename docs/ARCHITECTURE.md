# Rekha: audit and Rekha 2.0 plan

## Today
React 18, TypeScript, Vite and MapLibre. No backend and no router. State is about 58 `useState` hooks in `src/main.tsx` (800+ lines). `style.ts` builds the map style, `Studio.tsx` records videos, `video.ts` records poster reveals.

## Problems found
- jsPDF 3.0.1 had critical advisories. Upgraded to 4.2.1.
- Fixed: preview and export now share one renderer (`src/poster.ts`). Loaded links and drafts are validated (`src/document.ts`).
- One very large component holds the editor.
- Main bundle is about 1.2 MB (360 kB gzipped).
- MapLibre 5.6.0 had a critical advisory. Upgraded to 5.24.2.
- No tests before this milestone, and no lint.
- The Studio ignores the layer switches.
- Only main menu labels are translated.

## Plan
1. **Foundation (in progress):** search, design checks, shortcuts, tests.
2. **Document model (in progress):** shared renderer and versioned, validated design are done. Named projects in IndexedDB are done; movable objects need the next step.
3. **Editor:** movable text and objects, layer panel, selection, snapping. Depends on step 2.
4. **Creative:** templates you can save, bleed and crop marks, GPX routes, photo pins.
5. **Geography:** terrain and contours (needs an elevation source), Bangladesh datasets (licenses to be checked).
6. **Platform:** AI, gallery, accounts. These need a backend, moderation and running costs.

## Risks
Public Nominatim, OSRM and tile services have usage limits. Nominatim forbids autocomplete. Upazila, union and historical data need a verified, licensed source.
