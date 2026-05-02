import { useState } from 'react';
import { Share2, Copy, Check, MessageCircle, Twitter } from 'lucide-react';
import { track } from '@/lib/analytics';

interface Props {
  amount: number;
  category?: string;
  cardName: string;
  reward: number;
  cardId?: string;
}

const SHARE_URL = 'https://www.bsrikar.com';

function buildShareText({ amount, category, cardName, reward }: Omit<Props, 'cardId'>) {
  const cat = category ? ` ${category}` : '';
  return `For ₹${amount.toLocaleString('en-IN')}${cat}, ${cardName} gives ₹${reward.toLocaleString('en-IN')} rewards. Check yours: ${SHARE_URL}`;
}

function buildSummaryText({ amount, category, cardName, reward }: Omit<Props, 'cardId'>) {
  return [
    `SpendSmart — Best card recommendation`,
    ``,
    `Amount: ₹${amount.toLocaleString('en-IN')}`,
    category ? `Category: ${category}` : null,
    `Best card: ${cardName}`,
    `Estimated reward: ₹${reward.toLocaleString('en-IN')}`,
    ``,
    `Find yours at ${SHARE_URL}`,
  ]
    .filter(Boolean)
    .join('\n');
}

const ShareActions = ({ amount, category, cardName, reward, cardId }: Props) => {
  const [copied, setCopied] = useState<'share' | 'summary' | null>(null);

  const shareText = buildShareText({ amount, category, cardName, reward });
  const summaryText = buildSummaryText({ amount, category, cardName, reward });

  const copy = async (text: string, kind: 'share' | 'summary') => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(kind);
      track('share_action', { kind: `copy_${kind}`, card_id: cardId ?? null });
      setTimeout(() => setCopied(null), 1800);
    } catch {
      // ignore
    }
  };

  const openWhatsApp = () => {
    track('share_action', { kind: 'whatsapp', card_id: cardId ?? null });
    window.open(`https://wa.me/?text=${encodeURIComponent(shareText)}`, '_blank', 'noopener,noreferrer');
  };

  const openTwitter = () => {
    track('share_action', { kind: 'twitter', card_id: cardId ?? null });
    window.open(
      `https://twitter.com/intent/tweet?text=${encodeURIComponent(shareText)}`,
      '_blank',
      'noopener,noreferrer',
    );
  };

  return (
    <div className="border-t border-border pt-4">
      <div className="flex items-center gap-2 mb-3">
        <Share2 className="w-4 h-4 text-foreground" />
        <p className="section-label">Share this result</p>
      </div>
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => copy(shareText, 'share')}
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-secondary hover:bg-accent text-foreground text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40"
        >
          {copied === 'share' ? <Check className="w-3.5 h-3.5 text-emerald" /> : <Copy className="w-3.5 h-3.5" />}
          {copied === 'share' ? 'Copied' : 'Copy share text'}
        </button>
        <button
          type="button"
          onClick={() => copy(summaryText, 'summary')}
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-secondary hover:bg-accent text-foreground text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40"
        >
          {copied === 'summary' ? <Check className="w-3.5 h-3.5 text-emerald" /> : <Copy className="w-3.5 h-3.5" />}
          {copied === 'summary' ? 'Copied' : 'Copy result'}
        </button>
        <button
          type="button"
          onClick={openWhatsApp}
          aria-label="Share on WhatsApp"
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-secondary hover:bg-accent text-foreground text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40"
        >
          <MessageCircle className="w-3.5 h-3.5" />
          WhatsApp
        </button>
        <button
          type="button"
          onClick={openTwitter}
          aria-label="Share on X / Twitter"
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-secondary hover:bg-accent text-foreground text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40"
        >
          <Twitter className="w-3.5 h-3.5" />
          Post on X
        </button>
      </div>
    </div>
  );
};

export default ShareActions;
export { buildShareText, buildSummaryText };
