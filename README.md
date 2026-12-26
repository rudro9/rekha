<div align="center">

<img src="public/icon.svg" width="96" alt="Rekha logo">

# Rekha · রেখা

**Where the roads remember you**

Turn any place on earth into a map poster you can print, share or gift.

![React](https://img.shields.io/badge/React-18-000000?logo=react&logoColor=f4ecd8)
![TypeScript](https://img.shields.io/badge/TypeScript-5-000000?logo=typescript&logoColor=f4ecd8)
![Vite](https://img.shields.io/badge/Vite-6-000000?logo=vite&logoColor=f4ecd8)
![MapLibre](https://img.shields.io/badge/MapLibre_GL-5-000000?logo=maplibre&logoColor=f4ecd8)

[About](#what-is-rekha) · [Live demo](https://rekha-rv.vercel.app) · [Features](#features) · [Cinematic Studio](#cinematic-studio) · [Screenshots](#screenshots) · [Getting started](#getting-started) · [Deployment](#deployment) · [Support](#support)

</div>

---

## What is Rekha?

Rekha (রেখা, "line") is a free web app that turns any place into a map poster. Roads, rivers and parks become the artwork, and you add the name, colors and memories that make it yours.

## Why it was made

A place can hold a memory: a hometown, a campus, the street where two people met. Rekha was made so anyone can turn such a place into something to frame, share or gift, in the browser and without design skills. It also has a Bangladesh edition, with all 64 districts and Bangla text.

## How it works

1. **Choose a place.** Search any city, pick a district or use your location.
2. **Style it.** Select a theme, layout, font and size, then adjust colors and map layers.
3. **Make it personal.** Add pins, a message or a QR code.
4. **Export.** Download a PNG or PDF, record a video, or copy a share link.

Under the hood, Nominatim finds the place, OpenFreeMap supplies the map data, MapLibre GL draws it with your theme, and the browser composes the final poster on a canvas. There are no accounts and no Rekha backend.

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

## Cinematic Studio

Make short videos for Reels, TikTok, Shorts and WhatsApp, recorded right in your browser.

| Story | What it shows |
|---|---|
| My city | Globe to city zoom, rivers and roads fading in, and a closing title |
| Journey | An animated route and marker between places, with the distance |
| Love story | Special places with captions, dates and photos |
| Travel memories | Up to 8 stops joined into one trip |

Add your own music, choose 9:16, 1:1 or 16:9, and switch on the 3D flyover. Routes are straight lines between places, not road directions. Videos are MP4 or WebM, depending on the browser.

**Also for sharing:** a one-tap "My district" poster, direct sharing from supported phones, and short poster reveal animations.

## Built with

| Part | Tool |
|---|---|
| App | React, TypeScript, Vite |
| Map rendering | MapLibre GL JS |
| Tiles | OpenFreeMap (OpenMapTiles schema) |
| Search | Nominatim |
| Export | Canvas, jsPDF, qrcode |
| Video | MediaRecorder, Web Audio |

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
  Studio.tsx     cinematic video studio
  video.ts       poster reveal animations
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

## Contributors

**MD. Ashanur Islam Rudro** ([@rudro9](https://github.com/rudro9)), creator and developer

[Portfolio](https://rvrudro.me) · [GitHub](https://github.com/rudro9)

## Credits and rights

Map data © [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors. Tiles by OpenFreeMap, using OpenMapTiles.

Rekha is an independent project written from scratch, inspired by [Terraink](https://github.com/yousifamanuel/terraink).

© 2026 Rekha. All rights reserved.
