import { Link, useLocation } from 'react-router-dom';
import { Coins } from 'lucide-react';
import ThemeToggle from './ThemeToggle';
import logo from '@/assets/logo.png';

const TopNav = () => {
  const location = useLocation();
  const isRedeem = location.pathname === '/redeem';

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 bg-background/80 backdrop-blur-md border-b border-border/50">
      <div className="max-w-2xl mx-auto px-4 sm:px-5 h-14 flex items-center justify-between gap-3">
        <Link to="/" className="flex items-center gap-2 sm:gap-2.5 font-display text-base sm:text-lg text-foreground tracking-tight shrink-0">
          <img
            src={logo}
            alt="SpendSmart logo"
            width={32}
            height={32}
            loading="lazy"
            className="w-6 h-6 sm:w-7 sm:h-7 dark:invert"
          />
          SpendSmart
        </Link>
        <div className="flex items-center gap-1 min-w-0">
          <Link
            to="/redeem"
            className={`flex items-center gap-1.5 px-2.5 sm:px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors duration-200 ${
              isRedeem
                ? 'bg-foreground text-background'
                : 'text-muted-foreground hover:text-foreground hover:bg-secondary'
            }`}
          >
            <Coins className="w-3.5 h-3.5 shrink-0" />
            <span className="hidden sm:inline">View Best Redemption Options</span>
            <span className="sm:hidden">Redeem</span>
          </Link>
          <ThemeToggle />
        </div>
      </div>
    </nav>
  );
};

export default TopNav;
