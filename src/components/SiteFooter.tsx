import { Link } from "react-router-dom";

export default function SiteFooter() {
  return (
    <footer className="border-t border-border/40 mt-16 py-8 px-5 sm:px-8">
      <div className="max-w-5xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-muted-foreground">
        <p>© {new Date().getFullYear()} SpendSmart. Rewards are estimates — verify with the issuer.</p>
        <nav className="flex items-center gap-5 flex-wrap justify-center">
          <Link to="/methodology" className="hover:text-foreground transition-colors">How it works</Link>
          <Link to="/privacy" className="hover:text-foreground transition-colors">Privacy</Link>
          <Link to="/terms" className="hover:text-foreground transition-colors">Terms</Link>
          <Link to="/cards" className="hover:text-foreground transition-colors">Cards</Link>
        </nav>
      </div>
    </footer>
  );
}
