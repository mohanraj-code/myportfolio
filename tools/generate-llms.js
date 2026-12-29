#!/usr/bin/env node

// Writes public/llms.txt from the title and description in index.html.
import fs from "node:fs";

const html = fs.readFileSync("index.html", "utf8");
const title = html.match(/<title>(.*?)<\/title>/s)?.[1].trim();
const description = html.match(/<meta\s+name="description"\s+content="(.*?)"/s)?.[1].trim();

if (!title || !description) {
  console.error("index.html needs a title and a description");
  process.exit(1);
}
fs.writeFileSync("public/llms.txt", `## Pages\n- [${title}](/): ${description}\n`);
