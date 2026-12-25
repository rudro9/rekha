<div align="center">

<img src="public/icon.svg" width="96" alt="Rekha logo">

# Rekha · রেখা

**Where the roads remember you**

Turn any place on earth into a map poster you can print, share or gift.

![React](https://img.shields.io/badge/React-18-000000?logo=react&logoColor=f4ecd8)
![TypeScript](https://img.shields.io/badge/TypeScript-5-000000?logo=typescript&logoColor=f4ecd8)
![Vite](https://img.shields.io/badge/Vite-6-000000?logo=vite&logoColor=f4ecd8)
![MapLibre](https://img.shields.io/badge/MapLibre_GL-5-000000?logo=maplibre&logoColor=f4ecd8)

[Features](#features) · [Screenshots](#screenshots) · [Getting started](#getting-started) · [Deployment](#deployment) · [Support](#support)

</div>

---

## Screenshots

![Rekha editor in dark mode](docs/screenshots/editor-dark.png)

| Light mode | River of your name |
|---|---|
| ![Editor in light mode](docs/screenshots/editor-light.png) | ![Name-filled poster](docs/screenshots/name-poster.png) |

<div align="center"><img src="docs/screenshots/mobile.png" width="300" alt="Rekha on a phone"></div>

## Features

**Design**
- 40+ color themes, with per-color editing and color effects
- Poster styles including **River of your name**, where the map shows through the letters
- 25 fonts, including Bangla typefaces
- Preset and custom sizes, with a print guide

**Personalize**
- Pins with labels, a message, and distances from home
- QR code for a song or voice note
- Occasion templates and a "then and now" side-by-side export

**Bangladesh edition**
- All 64 districts, Bangla poster text and river-inspired themes

**Everyday use**
- PNG and PDF export, share links, autosave, undo and redo
- Light and dark modes, a phone layout, and main menu labels in 12 languages

## Built with

| Part | Tool |
|---|---|
| App | React, TypeScript, Vite |
| Map rendering | MapLibre GL JS |
| Tiles | OpenFreeMap (OpenMapTiles schema) |
| Search | Nominatim |
| Export | Canvas, jsPDF, qrcode |

## Getting started

Requires Node.js 20 or newer.

```bash
git clone https://github.com/rudro9/rekha.git
cd rekha
npm install
npm run dev
```

| Command | Purpose |
|---|---|
| `npm run dev` | Start the development server |
| `npm run build` | Type-check and build for production |
| `npm run screenshots` | Capture the README screenshots |

## Project structure

```
src/
  main.tsx       editor, preview and export
  style.ts       map style and layers
  themes.ts      color themes
  districts.ts   Bangladesh districts
  i18n.ts        menu translations
  links.ts       portfolio, GitHub and donation links
```

## Deployment

Import the repository on [Vercel](https://vercel.com), keep the detected Vite settings and deploy.

The public Nominatim service has a strict usage policy. Use another geocoder if traffic grows.

## Support

If Rekha helped you make something you love, you can [support it on SupportKori](https://www.supportkori.com/rvrudro).

## Author

**MD. Ashanur Islam Rudro**
[Portfolio](https://rvrudro.me) · [GitHub](https://github.com/rudro9)

## Credits and rights

Map data © [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors. Tiles by OpenFreeMap, using OpenMapTiles.

Rekha is an independent project written from scratch, inspired by [Terraink](https://github.com/yousifamanuel/terraink).

© 2026 Rekha. All rights reserved.
