import { useState } from 'react';
import { Plus, Loader2, CheckCircle2 } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogTrigger, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { track } from '@/lib/analytics';


export type RequestCardSource = 'card_picker' | 'redemption_guide' | 'other';

interface Props {
  /** Optional custom trigger; defaults to a subtle inline button. */
  trigger?: React.ReactNode;
  prefillCardName?: string;
  prefillIssuer?: string;
  prefillComments?: string;
  /** Tags the submission with where it came from. Defaults to 'card_picker'. */
  source?: RequestCardSource;
}

const MAX_NAME = 160;
const MAX_ISSUER = 120;
const MAX_VARIANT = 120;
const MAX_SOURCE = 500;
const MAX_COMMENTS = 1000;
const MAX_EMAIL = 254;
// Pragmatic email regex. Full RFC validation is brittle; this catches obvious mistakes.
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const URL_RE = /^https?:\/\/.+/i;


const RequestCardDialog = ({ trigger, prefillCardName, prefillIssuer, prefillComments, source = 'card_picker' }: Props) => {
  const [open, setOpen] = useState(false);
  const [cardName, setCardName] = useState(prefillCardName ?? '');
  const [issuer, setIssuer] = useState(prefillIssuer ?? '');
  const [variant, setVariant] = useState('');
  const [sourceUrl, setSourceUrl] = useState('');
  const [sourceError, setSourceError] = useState<string | null>(null);
  const [email, setEmail] = useState('');
  const [emailError, setEmailError] = useState<string | null>(null);
  const [comments, setComments] = useState(prefillComments ?? '');
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);

  const reset = () => {
    setCardName(prefillCardName ?? '');
    setIssuer(prefillIssuer ?? '');
    setVariant('');
    setSourceUrl('');
    setSourceError(null);
    setEmail('');
    setEmailError(null);
    setComments(prefillComments ?? '');
    setDone(false);
  };


  const handleOpenChange = (next: boolean) => {
    setOpen(next);
    if (!next) {
      // Reset after close transition
      setTimeout(reset, 200);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = cardName.trim();
    const trimmedIssuer = issuer.trim();
    const trimmedVariant = variant.trim();
    const trimmedSource = sourceUrl.trim();
    const trimmedEmail = email.trim();

    if (!trimmedName) {
      toast.error('Card name is required.');
      return;
    }
    if (
      trimmedName.length > MAX_NAME ||
      trimmedIssuer.length > MAX_ISSUER ||
      trimmedVariant.length > MAX_VARIANT ||
      trimmedSource.length > MAX_SOURCE ||
      comments.length > MAX_COMMENTS ||
      trimmedEmail.length > MAX_EMAIL
    ) {
      toast.error('One of the fields is too long.');
      return;
    }
    if (trimmedSource && !URL_RE.test(trimmedSource)) {
      setSourceError('Please paste a full link starting with https://');
      return;
    }
    setSourceError(null);
    if (trimmedEmail && !EMAIL_RE.test(trimmedEmail)) {
      setEmailError('Please enter a valid email address.');
      return;
    }
    setEmailError(null);

    setSubmitting(true);
    const { error } = await supabase.from('request_card_submissions').insert({
      card_name: trimmedName,
      issuer: trimmedIssuer || null,
      card_variant: trimmedVariant || null,
      source_url: trimmedSource || null,
      comments: comments.trim() || null,
      email: trimmedEmail || null,
      source,
      user_agent: typeof navigator !== 'undefined' ? navigator.userAgent : null,
    });
    setSubmitting(false);

    if (error) {
      toast.error('Could not submit request. Please try again.');
      return;
    }
    track('card_request_submitted', { source });
    setDone(true);
    toast.success('Request received. We will review this card.');

  };


  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        {trigger ?? (
          <button
            type="button"
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-[11px] font-medium text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors"
          >
            <Plus className="w-3 h-3" />
            Can't find your card? Request it
          </button>
        )}
      </DialogTrigger>
      <DialogContent className="w-[calc(100vw-2rem)] max-w-md sm:max-w-md max-h-[90vh] overflow-y-auto">
        {done ? (
          <div className="py-4 text-center space-y-3">
            <CheckCircle2 className="w-10 h-10 mx-auto text-foreground" />
            <DialogHeader>
              <DialogTitle className="text-center">Request received</DialogTitle>
              <DialogDescription className="text-center">
                We have logged {cardName.trim() || 'your card'}. We check every request against the bank's own terms before adding it, so it may take a little while to appear.
              </DialogDescription>

            </DialogHeader>
            <Button onClick={() => handleOpenChange(false)} className="w-full sm:w-auto min-h-[44px]">Close</Button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <DialogHeader>
              <DialogTitle>Request a card</DialogTitle>
              <DialogDescription>
                Tell us which card is missing and we'll look into adding it.
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-2">
              <Label htmlFor="req-card-name">Card name</Label>
              <Input
                id="req-card-name"
                value={cardName}
                onChange={(e) => setCardName(e.target.value)}
                placeholder="e.g. HDFC Marriott Bonvoy"
                maxLength={MAX_NAME}
                required
                autoFocus
                className="min-h-[44px]"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="req-issuer">
                Issuer / Bank <span className="text-muted-foreground font-normal">(optional)</span>
              </Label>
              <Input
                id="req-issuer"
                value={issuer}
                onChange={(e) => setIssuer(e.target.value)}
                placeholder="e.g. HDFC Bank"
                maxLength={MAX_ISSUER}
                className="min-h-[44px]"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="req-email">
                Email <span className="text-muted-foreground font-normal">(optional, so we can follow up)</span>
              </Label>
              <Input
                id="req-email"
                type="email"
                inputMode="email"
                autoComplete="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (emailError) setEmailError(null);
                }}
                placeholder="you@example.com"
                maxLength={MAX_EMAIL}
                aria-invalid={emailError ? true : undefined}
                aria-describedby={emailError ? 'req-email-error' : undefined}
                className="min-h-[44px]"
              />
              {emailError && (
                <p id="req-email-error" className="text-[11px] text-destructive">{emailError}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="req-variant">
                Variant / network <span className="text-muted-foreground font-normal">(optional)</span>
              </Label>
              <Input
                id="req-variant"
                value={variant}
                onChange={(e) => setVariant(e.target.value)}
                placeholder="e.g. Metal, RuPay, Visa Infinite"
                maxLength={MAX_VARIANT}
                className="min-h-[44px]"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="req-source">
                Link to the bank's page <span className="text-muted-foreground font-normal">(optional, helps us verify faster)</span>
              </Label>
              <Input
                id="req-source"
                type="url"
                inputMode="url"
                value={sourceUrl}
                onChange={(e) => {
                  setSourceUrl(e.target.value);
                  if (sourceError) setSourceError(null);
                }}
                placeholder="https://www.bank.in/credit-cards/..."
                maxLength={MAX_SOURCE}
                aria-invalid={sourceError ? true : undefined}
                aria-describedby={sourceError ? 'req-source-error' : undefined}
                className="min-h-[44px]"
              />
              {sourceError && (
                <p id="req-source-error" className="text-[11px] text-destructive">{sourceError}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="req-comments">Anything else? <span className="text-muted-foreground font-normal">(optional)</span></Label>
              <Textarea
                id="req-comments"
                value={comments}
                onChange={(e) => setComments(e.target.value)}
                placeholder="Reward structure, recent changes, or where you saw the card…"
                maxLength={MAX_COMMENTS}
                rows={3}
              />
              <p className="text-[10px] text-muted-foreground text-right">{comments.length}/{MAX_COMMENTS}</p>
            </div>


            <DialogFooter className="gap-2 sm:gap-0">
              <Button
                type="button"
                variant="ghost"
                onClick={() => handleOpenChange(false)}
                disabled={submitting}
                className="min-h-[44px]"
              >
                Cancel
              </Button>
              <Button type="submit" disabled={submitting} className="min-h-[44px]">
                {submitting && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                Submit request
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
};

export default RequestCardDialog;
