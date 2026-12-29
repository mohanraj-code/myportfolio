import { startStory } from "@/story/engine";
import "@/story/story.css";

// The build writes the finished page into index.html (see tools/prerender.mjs),
// so visitors only download the 3D engine. React is loaded in development.
const page = document.querySelector<HTMLElement>("#root .story");
if (page) startStory(page);
else import("@/render");
