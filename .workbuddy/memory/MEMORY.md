# Ohmwork 项目约定

- 构建产物 `dist/` 中的 HTML 一律使用相对资源路径（JS/CSS/字体/图标等），保证目录可整体搬迁或放在任意子路径下托管。
- `vite.config.ts` 用 `base: command === "build" ? "./" : "/"`：只在构建时启用相对路径；Vitest/开发必须保持根 base，否则 runner 加载失败。
- 站内每页 HTML 由 `sitePages()` 在 build 阶段生成。深层 HTML 需用 `seo.ts` 的 `rebaseAssetUrls(html, depth)` 修正资源前缀；404.html 用 `notFoundHtml()` 注入动态相对 `<base>`，兼容 GitHub Pages 的深层 404。
- canonical / Open Graph 分享链接保留完整绝对 URL，不属于需改相对地址的本地资源。
- 站点可能部署在子目录（如 `liangshiyuan88.github.io/ohmwork/`）。`src/main.tsx` 的 `routerBasename()` 用 `new URL("../", import.meta.url).pathname` 在运行时推导 `BrowserRouter` 的 basename，避免深层页刷新后渲染站内 NotFound。
- 线上 GitHub Pages 对无斜杠 `/path` 优先返回 `path.html`，对 `/path/` 返回 `path/index.html`；两种 HTML 的资源前缀已分别按深度 2/3 修正。
- 本地 `dist/` 可能被沙箱的批量删除保护拦住清空；刷新时可用 `npm run build -- --emptyOutDir=false`。
