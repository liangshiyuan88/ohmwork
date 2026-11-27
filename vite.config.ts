import fs from "node:fs"
import path from "node:path"
import type { Plugin } from "vite"
import { defineConfig } from "vitest/config"
import react from "@vitejs/plugin-react"
import tailwindcss from "@tailwindcss/vite"
import mdx from "@mdx-js/rollup"
import remarkGfm from "remark-gfm"
import remarkMath from "remark-math"
import rehypeKatex from "rehype-katex"
import { SITE_PAGES, notFoundHtml, pageHtml, rebaseAssetUrls, sitemapXml } from "./src/site/seo.ts"

/**
 * One HTML file per page, so a deep link answers 200 with its own title and share card
 * instead of falling through to 404.html. /learn/basics/ohms-law → learn/basics/ohms-law.html,
 * which GitHub Pages serves without the extension and ahead of a same-named directory.
 * <path>/index.html as well, so the same URL with a trailing slash also answers 200.
 */
function sitePages(): Plugin {
  return {
    name: "ohmwork:site-pages",
    apply: "build",
    writeBundle({ dir }) {
      // without these files every deep link is GitHub's bare 404: never skip quietly
      if (!dir) throw new Error("ohmwork:site-pages: the build has no output directory")
      const shell = fs.readFileSync(path.join(dir, "index.html"), "utf8")
      const write = (file: string, html: string) => {
        // assets are relative to the output root; each subdirectory needs its own way back
        const depth = file.split("/").length - 1
        fs.mkdirSync(path.dirname(path.join(dir, file)), { recursive: true })
        fs.writeFileSync(path.join(dir, file), rebaseAssetUrls(html, depth))
      }
      for (const page of SITE_PAGES) {
        const html = pageHtml(shell, page)
        if (page.path === "/") {
          write("index.html", html)
          continue
        }
        write(`${page.path.slice(1)}.html`, html)
        write(`${page.path.slice(1)}/index.html`, html)
      }
      write("404.html", notFoundHtml(shell))
      write("sitemap.xml", sitemapXml())
    },
  }
}

export default defineConfig(({ command }) => ({
  // relative asset URLs in built HTML; dev/test keep the root base (Vitest needs it)
  base: command === "build" ? "./" : "/",
  plugins: [
    // Lessons are MDX: prose + formulas ($…$ via KaTeX) + live React widgets.
    {
      enforce: "pre",
      ...mdx({
        remarkPlugins: [remarkGfm, remarkMath],
        rehypePlugins: [rehypeKatex],
        providerImportSource: "@mdx-js/react",
      }),
    },
    react(),
    tailwindcss(),
    sitePages(),
  ],
  resolve: { alias: { "@": path.resolve(import.meta.dirname, "src") } },
  server: { port: 5273 },
  test: {
    environment: "jsdom",
    setupFiles: ["src/tests/setup.ts"],
    css: false,
  },
}))
