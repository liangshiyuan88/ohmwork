import { StrictMode } from "react"
import { createRoot } from "react-dom/client"
import { BrowserRouter } from "react-router"
import { LucideProvider } from "lucide-react"
import "@fontsource-variable/inter"
import "katex/dist/katex.min.css"
import "./index.css"
import { CourseProvider } from "jim-learn/kit"
import { Toaster, TooltipProvider } from "jim-learn/kit/ui"
import { course } from "./course"
import { App } from "./App"

function routerBasename(): string | undefined {
  const base = new URL("../", import.meta.url).pathname.replace(/\/+$/, "")
  return base || undefined
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <LucideProvider strokeWidth={1.75}>
      <TooltipProvider>
        <CourseProvider course={course}>
          <BrowserRouter basename={routerBasename()}>
            <App />
          </BrowserRouter>
        </CourseProvider>
        <Toaster />
      </TooltipProvider>
    </LucideProvider>
  </StrictMode>,
)
