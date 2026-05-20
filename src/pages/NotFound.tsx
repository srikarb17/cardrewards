import { useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import { ArrowRight, Calculator, Gift, CreditCard } from "lucide-react";
import { useSeo } from "@/hooks/useSeo";

const HELPFUL_LINKS = [
  { to: "/spend", label: "Find best card for a spend", Icon: Calculator },
  { to: "/redeem", label: "Compare redemption options", Icon: Gift },
  { to: "/cards", label: "Browse all cards", Icon: CreditCard },
];

const NotFound = () => {
  const location = useLocation();

  useSeo({
    title: "Page Not Found (404) | SpendSmart",
    description: "The page you are looking for does not exist on SpendSmart. Return home to compare Indian credit card rewards.",
    noindex: true,
  });

  useEffect(() => {
    console.error("404 Error: User attempted to access non-existent route:", location.pathname);
  }, [location.pathname]);

  return (
    <main className="min-h-screen bg-background flex flex-col items-center justify-center px-5 sm:px-8 py-20">
      <div className="max-w-xl w-full text-center">
        <p className="section-label mb-4">Error 404</p>
        <h1 className="font-display text-5xl sm:text-6xl text-foreground tracking-tight leading-[1.1] mb-4">
          Page not found.
        </h1>
        <p className="text-muted-foreground text-base leading-relaxed max-w-md mx-auto mb-10">
          The page you tried to reach doesn't exist — but SpendSmart can still help you pick the right card.
        </p>

        <ul className="space-y-2 text-left">
          {HELPFUL_LINKS.map(({ to, label, Icon }) => (
            <li key={to}>
              <Link
                to={to}
                className="group flex items-center gap-3 px-4 py-3 premium-card hover:border-foreground/30 transition-colors"
              >
                <Icon className="w-4 h-4 text-muted-foreground group-hover:text-foreground transition-colors" />
                <span className="flex-1 text-foreground">{label}</span>
                <ArrowRight className="w-4 h-4 text-muted-foreground group-hover:translate-x-0.5 group-hover:text-foreground transition-all" />
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </main>
  );
};

export default NotFound;
