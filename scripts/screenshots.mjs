// Usage: npm run screenshots   (uses Microsoft Edge; set BROWSER=chrome for Chrome)
import { createServer } from "vite";
import { chromium } from "playwright-core";

const server = await createServer({ server: { port: 5188 } });
await server.listen();
const browser = await chromium.launch(process.env.BROWSER_PATH ? { executablePath: process.env.BROWSER_PATH } : { channel: process.env.BROWSER || "msedge" });
const dhaka = { title: "Dhaka", subtitle: "Bangladesh", lng: 90.3889, lat: 23.7639, zoom: 12.5 };
const desktop = { width: 1440, height: 810 };

async function shot(name, design, { ui = "dark", viewport = desktop, panel } = {}) {
  const page = await browser.newPage({ viewport, deviceScaleFactor: 1.5 });
  await page.addInitScript((mode) => { localStorage.setItem("rekha-ui", mode); localStorage.setItem("rekha-welcome", "off"); }, ui);
  await page.goto(`http://localhost:5188/#d=${encodeURIComponent(JSON.stringify(design))}`);
  await page.waitForTimeout(3000);
  if (panel) await page.locator("nav button", { hasText: panel }).click();
  await page.waitForTimeout(6000);
  if (await page.locator(".maperror").count()) console.warn(`${name}: the map did not load, retake this one`);
  await page.screenshot({ path: `docs/screenshots/${name}.png` });
  await page.close();
  console.log(`saved ${name}.png`);
}

await shot("editor-dark", { theme: "Midnight Blue", place: dhaka }, { panel: "Theme" });
await shot("editor-light", { theme: "Terracotta", layout: "Framed", place: dhaka }, { ui: "light" });
await shot("name-poster", { theme: "Cream", layout: "River of your name", place: { ...dhaka, title: "Sylhet", lng: 91.869, lat: 24.895 } });
await shot("mobile", { theme: "Midnight Blue", place: dhaka }, { viewport: { width: 390, height: 780 } });
await browser.close();
await server.close();
