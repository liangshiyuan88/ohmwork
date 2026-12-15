import fs from "node:fs"
import path from "node:path"
import { configDefaults, defineConfig } from "vitest/config"
import type { Plugin } from "vite"
import react from "@vitejs/plugin-react"
import tailwindcss from "@tailwindcss/vite"
import mdx from "@mdx-js/rollup"
import remarkGfm from "remark-gfm"
import remarkMath from "remark-math"
import rehypeKatex from "rehype-katex"
import { sitePages } from "jim-learn/kit/vite"
import { rebaseAssetUrls, seo, withDynamicBase } from "./src/site/seo.ts"
import { SITE } from "./src/site/site.config.ts"

/**
 * The kit writes one HTML file per page, but Vite emits asset URLs relative to the output
 * root. Fix them up after the kit has added its own preload links, so both the shell and the
 * preloads resolve from the subfolder each page lives in. 404.html is different: the browser
 * keeps the deep URL, so it gets a dynamic <base> instead of a fixed number of "../".
 */
function relativeHtmlAssets(): Plugin {
  return {
    name: "ohmwork:relative-html-assets",
    apply: "build",
    writeBundle({ dir }) {
      if (!dir) throw new Error("ohmwork:relative-html-assets: the build has no output directory")
      const fix = (file: string) => {
        const html = fs.readFileSync(file, "utf8")
        const rel = path.relative(dir, file).replace(/\\/g, "/")
        const out = rel === "404.html" ? withDynamicBase(html) : rebaseAssetUrls(html, rel.split("/").length - 1)
        if (out !== html) fs.writeFileSync(file, out)
      }
      const walk = (folder: string) => {
        for (const entry of fs.readdirSync(folder, { withFileTypes: true })) {
          const file = path.join(folder, entry.name)
          if (entry.isDirectory()) walk(file)
          else if (entry.name.endsWith(".html")) fix(file)
        }
      }
      walk(dir)
    },
  }
}

/**
 * Cloudflare Web Analytics. CF_WEB_ANALYTICS ("domain=token", several joined by commas) is a
 * repository variable only the deploy build reads, so forks, local builds and previews ship no
 * beacon. The token is public (every page carries it): a variable, not a secret. The beacon loads
 * only on that domain or its subdomains.
 */
function cfWebAnalytics(spec = process.env.CF_WEB_ANALYTICS?.trim()): Plugin {
  const sites: Record<string, string> = {}
  for (const entry of spec ? spec.split(",") : []) {
    const [domain = "", token = ""] = entry.trim().split("=")
    if (!/^[a-z0-9.-]+$/.test(domain) || !/^[0-9a-f]{32}$/.test(token)) throw new Error(`CF_WEB_ANALYTICS: bad entry "${entry}"`)
    sites[domain] = token
  }
  const loader = `(function(m,h){for(var d in m)if(h===d||h.endsWith("."+d)){var s=document.createElement("script");s.defer=true;s.src="https://static.cloudflareinsights.com/beacon.min.js";s.setAttribute("data-cf-beacon",JSON.stringify({token:m[d]}));document.head.appendChild(s);return}})(${JSON.stringify(sites)},location.hostname)`
  return {
    name: "cf-web-analytics",
    apply: "build",
    transformIndexHtml: () => (Object.keys(sites).length ? [{ tag: "script", children: loader, injectTo: "head" }] : []),
  }
}

export default defineConfig(({ command }) => ({
  // Asset URLs in built HTML must survive a move to any subdirectory; dev/test keep the root base.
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
    // one HTML file per page (title, description, share card, language alternates), 404.html and sitemap.xml
    sitePages(seo, { root: import.meta.dirname }),
    relativeHtmlAssets(),
    cfWebAnalytics(),
  ],
  resolve: { alias: { "@": path.resolve(import.meta.dirname, "src") } },
  server: { port: SITE.devPort },
  test: {
    environment: "jsdom",
    setupFiles: ["jim-learn/kit/testing/setup"],
    // the kit goes through Vite like the tests do, so both import one react-router (and one React context)
    server: { deps: { inline: ["jim-learn"] } },
    css: false,
    // Worktrees under .claude/ carry their own copy of src/tests and node_modules: running those here fails on a second React.
    exclude: [...configDefaults.exclude, ".claude/worktrees/**"],
  },
}))