import { renderToStaticMarkup } from "react-dom/server";
import App from "@/App";

/** The page as plain HTML. Used by tools/prerender.mjs after the build. */
export const render = () => renderToStaticMarkup(<App />);
