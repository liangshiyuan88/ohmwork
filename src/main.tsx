import { StrictMode } from "react"
import { createRoot } from "react-dom/client"
import { BrowserRouter } from "react-router-dom"
import { LucideProvider } from "lucide-react"
import "@fontsource-variable/inter"
import "katex/dist/katex.min.css"
import "./index.css"
import { TooltipProvider } from "@/components/ui/tooltip"
import { Toaster } from "@/components/ui/toast"
import { App } from "./App"

/**
 * Built with a relative Vite base, so BASE_URL is "./" in production. Derive the
 * mount path from this module's own URL instead: dist/assets/index.js under
 * /ohmwork/ gives basename "/ohmwork", while dev's /src/main.tsx gives "/".
 * Without it, a deep link refresh in a subdirectory matches no route and shows NotFound.
 */
function routerBasename(): string | undefined {
  const base = new URL("../", import.meta.url).pathname.replace(/\/+$/, "")
  return base || undefined
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <LucideProvider strokeWidth={1.75}>
      <TooltipProvider>
        <BrowserRouter basename={routerBasename()}>
          <App />
        </BrowserRouter>
        <Toaster />
      </TooltipProvider>
    </LucideProvider>
  </StrictMode>,
)
