import { Link, useLocation } from 'react-router-dom';
import { Coins } from 'lucide-react';
import ThemeToggle from './ThemeToggle';
import logo from '@/assets/logo.png';

const TopNav = () => {
  const location = useLocation();
  const isRedeem = location.pathname === '/redeem';

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 bg-background/80 backdrop-blur-md border-b border-border/50">
      <div className="max-w-2xl mx-auto px-5 h-14 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-2 font-display text-lg text-foreground tracking-tight">
          <img
            src={logo}
            alt="SpendSmart logo"
            width={28}
            height={28}
            loading="lazy"
            className="w-7 h-7 dark:invert"
          />
          SpendSmart
        </Link>
        <div className="flex items-center gap-1">
          <Link
            to="/redeem"
            className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors duration-200 ${
              isRedeem
                ? 'bg-foreground text-background'
                : 'text-muted-foreground hover:text-foreground hover:bg-secondary'
            }`}
          >
            <Coins className="w-3.5 h-3.5" />
            View Best Redemption Options
          </Link>
          <ThemeToggle />
        </div>
      </div>
    </nav>
  );
};

export default TopNav;
