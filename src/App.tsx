import { lazy, Suspense } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { Loader2 } from "lucide-react";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import TopNav from "@/components/TopNav";
import ErrorBoundary from "@/components/ErrorBoundary";
import Home from "./pages/Home";
import NotFound from "./pages/NotFound";
import Privacy from "./pages/Privacy";
import Terms from "./pages/Terms";
import SiteFooter from "@/components/SiteFooter";
import { landingPages } from "./data/landingPages";

const SpendFlow = lazy(() => import("./pages/SpendFlow"));
const RedeemFlow = lazy(() => import("./pages/RedeemFlow"));
const Auth = lazy(() => import("./pages/Auth"));
const Admin = lazy(() => import("./pages/Admin"));
const Cards = lazy(() => import("./pages/Cards"));
const CategoryLanding = lazy(() => import("./pages/CategoryLanding"));

const queryClient = new QueryClient();

const RouteFallback = () => (
  <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center">
    <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
  </div>
);

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Sonner />
      <BrowserRouter>
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[100] focus:px-4 focus:py-2 focus:bg-background focus:text-foreground focus:border focus:border-foreground focus:rounded"
        >
          Skip to main content
        </a>
        <TopNav />
        <main id="main">
          <ErrorBoundary>
            <Suspense fallback={<RouteFallback />}>
              <Routes>
                <Route path="/" element={<Home />} />
                <Route path="/spend" element={<SpendFlow />} />
                <Route path="/redeem" element={<RedeemFlow />} />
                <Route path="/cards" element={<Cards />} />
                <Route path="/auth" element={<Auth />} />
                <Route path="/admin" element={<Admin />} />
                <Route path="/privacy" element={<Privacy />} />
                <Route path="/terms" element={<Terms />} />
                {landingPages.map((cfg) => (
                  <Route
                    key={cfg.slug}
                    path={`/best-credit-card-for-${cfg.slug}`}
                    element={<CategoryLanding config={cfg} />}
                  />
                ))}
                <Route path="*" element={<NotFound />} />
              </Routes>
            </Suspense>
          </ErrorBoundary>
        </main>
        <SiteFooter />
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
