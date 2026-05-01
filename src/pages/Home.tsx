import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { CreditCard, Gift, ArrowRight } from 'lucide-react';
import { useSeo } from '@/hooks/useSeo';
import { landingPages } from '@/data/landingPages';

const Home = () => {
  useSeo({
    title: 'SpendSmart — Best Credit Card Rewards Calculator India',
    description: 'Select the cards you own and instantly see which one gives the best reward for any spend or redemption. Built for 80+ Indian credit cards.',
    canonicalPath: '/',
    jsonLd: {
      '@context': 'https://schema.org',
      '@type': 'WebApplication',
      name: 'SpendSmart',
      url: 'https://cardrewards.lovable.app/',
      applicationCategory: 'FinanceApplication',
      operatingSystem: 'Web',
      description: 'Indian credit card rewards calculator. Compare your own cards by real estimated reward value for every spend and redemption.',
      offers: { '@type': 'Offer', price: '0', priceCurrency: 'INR' },
    },
  });
  return (
    <div className="min-h-screen bg-background flex flex-col pt-14">
      {/* Hero */}
      <div className="flex-1 flex flex-col items-center justify-center px-5 sm:px-8 py-16 md:py-24">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: [0.25, 0.46, 0.45, 0.94] }}
          className="text-center max-w-2xl mx-auto mb-12 md:mb-16"
        >
          <p className="section-label mb-4 md:mb-5">Smart rewards, made simple</p>
          <h1 className="font-display text-4xl sm:text-5xl md:text-6xl text-foreground tracking-tight leading-[1.1] mb-5 md:mb-6">
            Find the best credit card<br />
            <span className="italic text-muted-foreground">for every Indian spend.</span>
          </h1>
          <p className="text-muted-foreground text-base sm:text-lg leading-relaxed max-w-lg mx-auto">
            Select the cards you own, enter your spend amount and category, and SpendSmart ranks your cards by real estimated reward value.
          </p>
        </motion.div>

        {/* Mode Cards */}
        <div className="w-full max-w-4xl mx-auto grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6">
          <ModeCard
            to="/spend"
            icon={<CreditCard className="w-5 h-5" />}
            title="Use a card now"
            description="Compare the cards you already hold and instantly see which one gives the best return for this purchase."
            cta="Check best card for a spend"
            delay={0.15}
          />
          <ModeCard
            to="/redeem"
            icon={<Gift className="w-5 h-5" />}
            title="Redeem rewards"
            description="See which redemption path gives your points, miles, or cashback the highest real value."
            cta="Compare redemption value"
            delay={0.25}
          />
        </div>
      </div>

        {/* Popular guides */}
        <section className="w-full max-w-4xl mx-auto mt-16 md:mt-20">
          <p className="section-label mb-4 text-center">Popular guides</p>
          <ul className="flex flex-wrap justify-center gap-2">
            {landingPages.map((cfg) => (
              <li key={cfg.slug}>
                <Link
                  to={`/best-credit-card-for-${cfg.slug}`}
                  className="inline-flex text-xs sm:text-sm px-3 py-1.5 rounded-full border border-border text-foreground/80 hover:text-foreground hover:border-foreground/40 transition"
                >
                  Best card for {cfg.category}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </div>

      {/* Footer */}
      <footer className="px-5 sm:px-8 py-6 text-center">
        <p className="text-[11px] text-muted-foreground/60 max-w-md mx-auto leading-relaxed">
          Built for Indian credit cards. Rewards are estimates and should be verified with the issuer.
        </p>
      </footer>
    </div>
  );
};

const ModeCard = ({
  to, icon, title, description, cta, delay
}: {
  to: string; icon: React.ReactNode; title: string; description: string; cta: string; delay: number;
}) => (
  <motion.div
    initial={{ opacity: 0, y: 16 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ duration: 0.5, delay, ease: [0.25, 0.46, 0.45, 0.94] }}
  >
    <Link
      to={to}
      className="block premium-card-interactive p-6 sm:p-8 group h-full"
    >
      <div className="w-10 h-10 rounded-xl bg-secondary flex items-center justify-center text-foreground mb-5">
        {icon}
      </div>
      <h2 className="font-display text-xl sm:text-2xl text-foreground mb-2.5 tracking-tight">
        {title}
      </h2>
      <p className="text-sm text-muted-foreground leading-relaxed mb-6">
        {description}
      </p>
      <span className="inline-flex items-center gap-2 text-sm font-medium text-foreground group-hover:gap-3 transition-all duration-200">
        {cta}
        <ArrowRight className="w-4 h-4" />
      </span>
    </Link>
  </motion.div>
);

export default Home;
