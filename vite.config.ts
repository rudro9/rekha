import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
export default defineConfig({ plugins: [react(), {
  name: "social-preview",
  transformIndexHtml(html: string) {
    const host = (globalThis as any).process?.env.VERCEL_PROJECT_PRODUCTION_URL;
    return html.replaceAll("%SITE%", host ? `https://${host}` : "");
  },
}] });
