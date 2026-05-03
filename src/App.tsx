import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import TopNav from "@/components/TopNav";
import Home from "./pages/Home";
import SpendFlow from "./pages/SpendFlow";
import RedeemFlow from "./pages/RedeemFlow";
import Auth from "./pages/Auth";
import Admin from "./pages/Admin";
import NotFound from "./pages/NotFound";
import CategoryLanding from "./pages/CategoryLanding";
import Cards from "./pages/Cards";
import GiftCardDealFlow from "./pages/GiftCardDealFlow";
import { landingPages } from "./data/landingPages";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <TopNav />
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/spend" element={<SpendFlow />} />
          <Route path="/redeem" element={<RedeemFlow />} />
          <Route path="/cards" element={<Cards />} />
          <Route path="/gift-cards" element={<GiftCardDealFlow />} />
          <Route path="/auth" element={<Auth />} />
          <Route path="/admin" element={<Admin />} />
          {landingPages.map((cfg) => (
            <Route
              key={cfg.slug}
              path={`/best-credit-card-for-${cfg.slug}`}
              element={<CategoryLanding config={cfg} />}
            />
          ))}
          <Route path="*" element={<NotFound />} />
        </Routes>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
