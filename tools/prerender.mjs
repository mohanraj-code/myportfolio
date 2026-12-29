// Runs after "vite build". Writes the page text and the styles into dist/index.html,
// so the story can be read as soon as the first file arrives, even on a slow connection.
import fs from "node:fs";
import path from "node:path";
import { createServer } from "vite";

const file = path.resolve("dist/index.html");
const vite = await createServer({ server: { middlewareMode: true }, appType: "custom", logLevel: "error" });
try {
  const { render } = await vite.ssrLoadModule("/src/prerender.tsx");
  let html = fs.readFileSync(file, "utf8");
  if (!html.includes('<div id="root"></div>')) throw new Error("index.html has no empty #root");
  html = html.replace('<div id="root"></div>', () => `<div id="root">${render()}</div>`);
  html = html.replace(/<link rel="stylesheet"[^>]*href="\/([^"]+\.css)"[^>]*>/g, (_, css) => `<style>${fs.readFileSync(path.resolve("dist", css), "utf8").trim()}</style>`);
  fs.writeFileSync(file, html);
  console.log(`Prerendered dist/index.html (${(html.length / 1024).toFixed(1)} kB)`);
} finally {
  await vite.close();
}
