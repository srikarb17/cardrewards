import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { CreditCard, Gift, ArrowRight, ListChecks, Calculator, Trophy, ShieldCheck, Sparkles, ChevronRight } from 'lucide-react';
import { useSeo } from '@/hooks/useSeo';
import { landingPages } from '@/data/landingPages';
import { allCards } from '@/data/cards';
import { popularCards, formatAnnualFee } from '@/lib/cardDiscovery';

const SAMPLE_SCENARIOS = [
  {
    spend: 'Spending ₹2,000 on groceries',
    best: { rank: 1, name: 'HDFC Millennia', issuer: 'HDFC · cashback', reward: '₹100', reason: 'Best because category multiplier applies' },
    runners: [
      { rank: 2, name: 'ICICI Amazon Pay', issuer: 'ICICI · cashback', reward: '₹40' },
      { rank: 3, name: 'HDFC Infinia', issuer: 'HDFC · rewards', reward: '₹17' },
    ],
  },
  {
    spend: 'Spending ₹15,000 on flights',
    best: { rank: 1, name: 'Axis Atlas', issuer: 'Axis · travel', reward: '₹1,500', reason: 'Best because 5x EDGE Miles on travel' },
    runners: [
      { rank: 2, name: 'HDFC Infinia', issuer: 'HDFC · rewards', reward: '₹750' },
      { rank: 3, name: 'Amex Plat Travel', issuer: 'Amex · travel', reward: '₹600' },
    ],
  },
  {
    spend: 'Spending ₹3,000 on Amazon',
    best: { rank: 1, name: 'Amazon Pay ICICI', issuer: 'ICICI · cashback', reward: '₹150', reason: 'Best because 5% on Amazon for Prime members' },
    runners: [
      { rank: 2, name: 'HDFC Millennia', issuer: 'HDFC · cashback', reward: '₹150' },
      { rank: 3, name: 'SBI Cashback', issuer: 'SBI · cashback', reward: '₹150' },
    ],
  },
];

const Home = () => {
  useSeo({
    title: 'SpendSmart — Best Credit Card Rewards Calculator India',
    description: 'Select the cards you own and instantly see which one gives the best reward for any spend or redemption. Built for 80+ Indian credit cards.',
    canonicalPath: '/',
    jsonLd: {
      '@context': 'https://schema.org',
      '@type': 'WebApplication',
      name: 'SpendSmart',
      url: 'https://www.bsrikar.com/',
      applicationCategory: 'FinanceApplication',
      operatingSystem: 'Web',
      description: 'Indian credit card rewards calculator. Compare your own cards by real estimated reward value for every spend and redemption.',
      offers: { '@type': 'Offer', price: '0', priceCurrency: 'INR' },
    },
  });
  return (
    <div className="min-h-screen bg-background flex flex-col pt-14">
      {/* Hero */}
      <div className="flex flex-col items-center px-5 sm:px-8 pt-16 md:pt-24 pb-12 md:pb-16">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: [0.25, 0.46, 0.45, 0.94] }}
          className="text-center max-w-2xl mx-auto mb-10 md:mb-12"
        >
          <p className="section-label mb-4 md:mb-5">For Indian credit card holders</p>
          <h1 className="font-display text-4xl sm:text-5xl md:text-6xl text-foreground tracking-tight leading-[1.1] mb-5 md:mb-6">
            Stop guessing which card<br />
            <span className="italic text-muted-foreground">to swipe.</span>
          </h1>
          <p className="text-muted-foreground text-base sm:text-lg leading-relaxed max-w-lg mx-auto">
            Tell SpendSmart which cards you own and what you're about to spend on. We rank your cards by real estimated rupee return — caps and exclusions included.
          </p>

          {/* Trust row */}
          <div className="mt-6 flex flex-wrap items-center justify-center gap-x-2 gap-y-1.5 text-[11px] text-muted-foreground">
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5" />
              Built for Indian credit cards
            </span>
            <span aria-hidden className="text-muted-foreground/40">·</span>
            <span>Estimates include caps &amp; exclusions</span>
            <span aria-hidden className="text-muted-foreground/40">·</span>
            <span>Always verify issuer terms</span>
          </div>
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

        {/* Optimizer entry — flagship feature */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.35 }}
          className="w-full max-w-4xl mx-auto mt-4 md:mt-6"
        >
          <Link
            to="/optimizer"
            className="block premium-card-interactive p-5 sm:p-6 group"
          >
            <div className="flex items-start gap-4">
              <div className="w-10 h-10 rounded-xl bg-emerald/10 text-emerald flex items-center justify-center shrink-0">
                <Sparkles className="w-5 h-5" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="section-label mb-1">New · Flagship</p>
                <h2 className="font-display text-xl sm:text-2xl text-foreground tracking-tight mb-1.5">
                  Portfolio Optimizer
                </h2>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  Enter your monthly spends and see the best 1-3 card combo for you — net of fees, caps and exclusions. Find out exactly how much you're leaving on the table.
                </p>
              </div>
              <ArrowRight className="w-4 h-4 text-muted-foreground group-hover:translate-x-0.5 transition-transform shrink-0 mt-1" />
            </div>
          </Link>
        </motion.div>
      </div>

      {/* Explainer video */}
      <section className="w-full max-w-5xl mx-auto px-5 sm:px-8 pb-4 md:pb-8">
        <div className="rounded-2xl overflow-hidden border border-border bg-card shadow-sm">
          <video
            src="/video/spendsmart-explainer.mp4"
            className="w-full h-auto block"
            autoPlay
            muted
            loop
            playsInline
            preload="metadata"
            aria-label="SpendSmart explainer — Spend Optimizer and Redeem Optimizer in 18 seconds"
          />
        </div>
        <p className="mt-3 text-center text-xs text-muted-foreground">
          18s · See how SpendSmart picks the best card and the best redemption.
        </p>
      </section>

      {/* How it works */}
      <section className="w-full max-w-5xl mx-auto px-5 sm:px-8 py-12 md:py-16">

        <div className="text-center mb-10 md:mb-12">
          <p className="section-label mb-3">How SpendSmart works</p>
          <h2 className="font-display text-2xl sm:text-3xl md:text-4xl text-foreground tracking-tight">
            Three steps. No sign-up.
          </h2>
        </div>
        <ol className="grid grid-cols-1 md:grid-cols-3 gap-4 md:gap-6">
          <Step
            n={1}
            icon={<ListChecks className="w-5 h-5" />}
            title="Select the cards you own"
            body="Pick from 80+ Indian credit cards across HDFC, ICICI, Axis, SBI, Amex and more. Your selection stays in your browser."
          />
          <Step
            n={2}
            icon={<Calculator className="w-5 h-5" />}
            title="Enter spend amount and category"
            body="Tell us what you're about to buy — groceries, fuel, travel, online shopping, dining and more."
          />
          <Step
            n={3}
            icon={<Trophy className="w-5 h-5" />}
            title="See the best card and full ranked comparison"
            body="Get the winning card, your effective return percentage, and a ranked breakdown of every card you own."
          />
        </ol>
      </section>

      {/* Popular cards */}
      <section className="w-full max-w-5xl mx-auto px-5 sm:px-8 pb-12 md:pb-16">
        <div className="flex items-end justify-between gap-4 mb-5">
          <div>
            <p className="section-label mb-2">Popular cards</p>
            <h2 className="font-display text-2xl sm:text-3xl text-foreground tracking-tight">
              Browse before you apply
            </h2>
          </div>
          <Link
            to="/cards"
            className="inline-flex items-center gap-1.5 text-xs sm:text-sm text-muted-foreground hover:text-foreground transition-colors shrink-0"
          >
            See all cards <ChevronRight aria-hidden className="w-4 h-4" />
          </Link>
        </div>
        <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4" role="list">
          {popularCards(allCards, 6).map((c) => (
            <li key={c.id}>
              <Link
                to="/cards"
                className="block premium-card-interactive p-4 sm:p-5 h-full"
                aria-label={`Browse ${c.name}`}
              >
                <p className="text-[10px] uppercase tracking-wider text-muted-foreground">{c.issuer}</p>
                <p className="font-display text-base sm:text-lg text-foreground tracking-tight truncate">{c.name}</p>
                <p className="mt-1.5 text-[11px] text-muted-foreground">
                  {c.type === 'cashback' ? 'Cashback' : c.type === 'travel' ? 'Travel' : 'Rewards'} · {formatAnnualFee(c.annualFee)}
                </p>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      {/* Sample preview */}
      <section className="w-full max-w-3xl mx-auto px-5 sm:px-8 pb-12 md:pb-16">
        <p className="section-label mb-4 text-center">A peek at the result</p>
        <div className="premium-card-elevated p-5 sm:p-6">
          <PreviewContent />
          <Link
            to="/spend"
            className="mt-5 inline-flex items-center gap-2 text-sm font-medium text-foreground hover:gap-3 transition-all"
          >
            <Sparkles className="w-4 h-4" />
            Try it with your own cards
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
        <p className="text-[10px] text-muted-foreground/60 text-center mt-3 leading-relaxed">
          Illustrative example. Actual rewards depend on MCC code, monthly cap, billing cycle and exclusions.
        </p>
      </section>

      {/* Popular guides */}
      <section className="w-full max-w-4xl mx-auto px-5 sm:px-8 pb-16 md:pb-20">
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

      {/* Footer */}
      <footer className="px-5 sm:px-8 py-6 text-center mt-auto">
        <p className="text-[11px] text-muted-foreground/60 max-w-md mx-auto leading-relaxed">
          Built for Indian credit cards. Rewards are estimates and should be verified with the issuer.
        </p>
      </footer>
    </div>
  );
};

const PreviewContent = () => {
  const [index, setIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const shouldReduce = useReducedMotion();

  const nextIndex = useCallback(() => {
    setIndex((prev) => (prev + 1) % SAMPLE_SCENARIOS.length);
  }, []);

  useEffect(() => {
    if (shouldReduce) return;
    if (isPaused) return;
    const timer = setInterval(nextIndex, 4000);
    return () => clearInterval(timer);
  }, [shouldReduce, isPaused, nextIndex]);

  if (shouldReduce) {
    return <ScenarioView scenario={SAMPLE_SCENARIOS[0]} />;
  }

  return (
    <div
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
    >
      <AnimatePresence mode="wait">
        <motion.div
          key={index}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.4 }}
        >
          <ScenarioView scenario={SAMPLE_SCENARIOS[index]} />
        </motion.div>
      </AnimatePresence>
    </div>
  );
};

const ScenarioView = ({ scenario }: { scenario: typeof SAMPLE_SCENARIOS[number] }) => (
  <>
    <p className="text-[11px] uppercase tracking-wide text-muted-foreground mb-4">
      {scenario.spend}
    </p>

    {/* Best card row */}
    <div className="flex items-start justify-between gap-4 pb-4 mb-3 border-b border-border">
      <div className="flex items-start gap-3 min-w-0">
        <div className="w-8 h-8 rounded-lg bg-emerald text-emerald-foreground flex items-center justify-center text-xs font-bold font-mono flex-shrink-0">
          {scenario.best.rank}
        </div>
        <div className="min-w-0">
          <p className="font-medium text-sm text-foreground truncate">{scenario.best.name}</p>
          <p className="text-[11px] text-muted-foreground">{scenario.best.issuer}</p>
          <span className="mt-1 inline-block text-[10px] uppercase tracking-wide text-muted-foreground">
            {scenario.best.reason}
          </span>
        </div>
      </div>
      <p className="font-mono font-semibold text-lg tabular-nums text-emerald flex-shrink-0">{scenario.best.reward}</p>
    </div>

    {/* Runners-up */}
    <div className="space-y-2.5">
      {scenario.runners.map((r) => (
        <SampleRow key={r.rank} rank={r.rank} name={r.name} issuer={r.issuer} reward={r.reward} />
      ))}
    </div>
  </>
);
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

const Step = ({
  n, icon, title, body,
}: {
  n: number; icon: React.ReactNode; title: string; body: string;
}) => (
  <li className="premium-card p-5 sm:p-6 h-full">
    <div className="flex items-center gap-3 mb-3">
      <span className="w-8 h-8 rounded-lg bg-secondary text-foreground flex items-center justify-center text-xs font-mono font-semibold">
        {n}
      </span>
      <span className="text-foreground">{icon}</span>
    </div>
    <h3 className="font-display text-lg text-foreground tracking-tight mb-2">{title}</h3>
    <p className="text-sm text-muted-foreground leading-relaxed">{body}</p>
  </li>
);

const SampleRow = ({
  rank, name, issuer, reward,
}: {
  rank: number; name: string; issuer: string; reward: string;
}) => (
  <div className="flex items-center justify-between gap-3">
    <div className="flex items-center gap-3 min-w-0">
      <div className="w-8 h-8 rounded-lg bg-secondary text-muted-foreground flex items-center justify-center text-xs font-bold font-mono flex-shrink-0">
        {rank}
      </div>
      <div className="min-w-0">
        <p className="font-medium text-sm text-foreground truncate">{name}</p>
        <p className="text-[11px] text-muted-foreground">{issuer}</p>
      </div>
    </div>
    <p className="font-mono font-semibold text-sm tabular-nums text-foreground flex-shrink-0">{reward}</p>
  </div>
);

export default Home;
