import { lazy, Suspense } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Route, Routes, useLocation } from "react-router-dom";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Loader2 } from "lucide-react";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import TopNav from "@/components/TopNav";
import ErrorBoundary from "@/components/ErrorBoundary";

import Home from "./pages/Home";
import NotFound from "./pages/NotFound";
import Privacy from "./pages/Privacy";
import Terms from "./pages/Terms";
import Methodology from "./pages/Methodology";
import SiteFooter from "@/components/SiteFooter";
import { landingPages } from "./data/landingPages";

const SpendFlow = lazy(() => import("./pages/SpendFlow"));
const RedeemFlow = lazy(() => import("./pages/RedeemFlow"));
const Auth = lazy(() => import("./pages/Auth"));
const Admin = lazy(() => import("./pages/Admin"));
const Cards = lazy(() => import("./pages/Cards"));
const CategoryLanding = lazy(() => import("./pages/CategoryLanding"));
const CardDetail = lazy(() => import("./pages/CardDetail"));
const ComparePicker = lazy(() => import("./pages/ComparePicker"));
const CardCompare = lazy(() => import("./pages/CardCompare"));
const Optimizer = lazy(() => import("./pages/Optimizer"));
const Advisor = lazy(() => import("./pages/Advisor"));

const queryClient = new QueryClient();

const RouteFallback = () => (
  <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center">
    <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
  </div>
);

const PageTransition = ({ children }: { children: React.ReactNode }) => {
  const prefersReducedMotion = useReducedMotion();
  if (prefersReducedMotion) return <>{children}</>;
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
    >
      {children}
    </motion.div>
  );
};

const AnimatedRoutes = () => {
  const location = useLocation();
  return (
    <AnimatePresence mode="wait">
      <Suspense fallback={<RouteFallback />} key={location.pathname}>
        <Routes location={location}>
          <Route path="/" element={<PageTransition><Home /></PageTransition>} />
          <Route path="/spend" element={<PageTransition><SpendFlow /></PageTransition>} />
          <Route path="/redeem" element={<PageTransition><RedeemFlow /></PageTransition>} />
          <Route path="/cards" element={<PageTransition><Cards /></PageTransition>} />
          <Route path="/cards/:cardId" element={<PageTransition><CardDetail /></PageTransition>} />
          <Route path="/compare" element={<PageTransition><ComparePicker /></PageTransition>} />
          <Route path="/compare/:pair" element={<PageTransition><CardCompare /></PageTransition>} />
          <Route path="/optimizer" element={<PageTransition><Optimizer /></PageTransition>} />
          <Route path="/advisor" element={<PageTransition><Advisor /></PageTransition>} />
          <Route path="/auth" element={<PageTransition><Auth /></PageTransition>} />
          <Route path="/admin" element={<PageTransition><Admin /></PageTransition>} />
          <Route path="/privacy" element={<PageTransition><Privacy /></PageTransition>} />
          <Route path="/terms" element={<PageTransition><Terms /></PageTransition>} />
          <Route path="/methodology" element={<PageTransition><Methodology /></PageTransition>} />
          {landingPages.map((cfg) => (
            <Route
              key={cfg.slug}
              path={`/best-credit-card-for-${cfg.slug}`}
              element={<PageTransition><CategoryLanding config={cfg} /></PageTransition>}
            />
          ))}
          <Route path="*" element={<PageTransition><NotFound /></PageTransition>} />
        </Routes>
      </Suspense>
    </AnimatePresence>
  );
};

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
            <AnimatedRoutes />
          </ErrorBoundary>
        </main>
        <SiteFooter />
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
