import { useState } from 'react';
import { Loader2, CheckCircle2, Flag } from 'lucide-react';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogTrigger, DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { track } from '@/lib/analytics';

interface Props {
  cardId: string;
  cardName: string;
  category?: string;
  /** Accepted for call-site compatibility; never sent or shown. */
  amount?: number;
  /** Accepted for call-site compatibility; never sent or shown. */
  shownReward?: number;
  merchant?: string;
  questionedField?: string;
  displayedStatus?: string;
  sourceUrl?: string;
  trigger?: React.ReactNode;
}

const MAX_EXPECTED = 200;
const MAX_COMMENT = 1000;
const MAX_EMAIL = 254;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const ReportRewardDialog = ({ cardId, cardName, category, merchant, questionedField, displayedStatus, sourceUrl, trigger }: Props) => {
  const [open, setOpen] = useState(false);
  const [expected, setExpected] = useState('');
  const [comment, setComment] = useState('');
  const [email, setEmail] = useState('');
  const [emailError, setEmailError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);

  const reset = () => {
    setExpected(''); setComment(''); setEmail('');
    setEmailError(null); setDone(false);
  };

  const handleOpenChange = (next: boolean) => {
    setOpen(next);
    if (next) {
      track('feedback_opened', { surface: 'report_reward', card_id: cardId, category: category ?? null });
    } else {
      setTimeout(reset, 200);
    }
  };


  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedExpected = expected.trim();
    const trimmedComment = comment.trim();
    const trimmedEmail = email.trim();

    if (
      trimmedExpected.length > MAX_EXPECTED ||
      trimmedComment.length > MAX_COMMENT ||
      trimmedEmail.length > MAX_EMAIL
    ) {
      toast.error('One of the fields is too long.');
      return;
    }
    if (trimmedEmail && !EMAIL_RE.test(trimmedEmail)) {
      setEmailError('Please enter a valid email address.');
      return;
    }
    setEmailError(null);

    setSubmitting(true);
    const { error } = await supabase.from('reward_reports').insert({
      card_id: cardId,
      card_name: cardName,
      category: category ?? null,
      merchant: merchant ?? null,
      questioned_field: questionedField ?? null,
      displayed_status: displayedStatus ?? null,
      source_url: sourceUrl ?? null,
      calculated_at: new Date().toISOString(),
      expected_reward: trimmedExpected || null,
      comment: trimmedComment || null,
      email: trimmedEmail || null,
      user_agent: typeof navigator !== 'undefined' ? navigator.userAgent : null,
    });
    setSubmitting(false);

    if (error) {
      toast.error('Could not submit report. Please try again.');
      return;
    }
    track('reward_report_submitted', { card_id: cardId, category: category ?? null });
    setDone(true);
    toast.success('Thanks. This helps us fix the data.');
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        {trigger ?? (
          <button
            type="button"
            className="inline-flex items-center gap-1.5 text-[11px] font-medium text-muted-foreground hover:text-foreground underline-offset-2 hover:underline transition-colors"
          >
            <Flag className="w-3 h-3" />
            Reward looks wrong?
          </button>
        )}
      </DialogTrigger>
      <DialogContent className="w-[calc(100vw-2rem)] max-w-md sm:max-w-md max-h-[90vh] overflow-y-auto">
        {done ? (
          <div className="py-4 text-center space-y-3">
            <CheckCircle2 className="w-10 h-10 mx-auto text-foreground" />
            <DialogHeader>
              <DialogTitle className="text-center">Report received</DialogTitle>
              <DialogDescription className="text-center">
                Thanks. This helps us fix the data.
              </DialogDescription>
            </DialogHeader>
            <Button onClick={() => handleOpenChange(false)} className="w-full sm:w-auto min-h-[44px]">Close</Button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <DialogHeader>
              <DialogTitle>Report incorrect reward</DialogTitle>
              <DialogDescription>
                Tell us what looks off and we'll investigate.
              </DialogDescription>
            </DialogHeader>

            {/* Read-only context */}
            <div className="rounded-lg border border-border bg-secondary/30 p-3 space-y-1.5 text-[12px]">
              <div className="flex justify-between gap-3"><span className="text-muted-foreground">Card</span><span className="font-medium text-foreground text-right">{cardName}</span></div>
              {category && (
                <div className="flex justify-between gap-3"><span className="text-muted-foreground">Category</span><span className="font-medium text-foreground text-right">{category}</span></div>
              )}
              {merchant && (
                <div className="flex justify-between gap-3"><span className="text-muted-foreground">Merchant</span><span className="font-medium text-foreground text-right">{merchant}</span></div>
              )}
              {displayedStatus && (
                <div className="flex justify-between gap-3"><span className="text-muted-foreground">Data status shown</span><span className="font-medium text-foreground text-right">{displayedStatus}</span></div>
              )}
              <p className="text-[11px] text-muted-foreground pt-1">Your spend amount and saved cards are not included. Reports are reviewed against official issuer sources before any rule changes.</p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="rr-expected">
                What did you expect? <span className="text-muted-foreground font-normal">(optional)</span>
              </Label>
              <Input
                id="rr-expected"
                value={expected}
                onChange={(e) => setExpected(e.target.value)}
                placeholder="e.g. ₹250 / 5% / 10x points"
                maxLength={MAX_EXPECTED}
                className="min-h-[44px]"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="rr-comment">Comment <span className="text-muted-foreground font-normal">(optional)</span></Label>
              <Textarea
                id="rr-comment"
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Link to issuer T&C, merchant context, etc."
                maxLength={MAX_COMMENT}
                rows={3}
              />
              <p className="text-[10px] text-muted-foreground text-right">{comment.length}/{MAX_COMMENT}</p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="rr-email">
                Email <span className="text-muted-foreground font-normal">(optional, so we can follow up)</span>
              </Label>
              <Input
                id="rr-email"
                type="email"
                inputMode="email"
                autoComplete="email"
                value={email}
                onChange={(e) => { setEmail(e.target.value); if (emailError) setEmailError(null); }}
                placeholder="you@example.com"
                maxLength={MAX_EMAIL}
                aria-invalid={emailError ? true : undefined}
                aria-describedby={emailError ? 'rr-email-error' : undefined}
                className="min-h-[44px]"
              />
              {emailError && (
                <p id="rr-email-error" className="text-[11px] text-destructive">{emailError}</p>
              )}
            </div>

            <DialogFooter className="gap-2 sm:gap-0">
              <Button type="button" variant="ghost" onClick={() => handleOpenChange(false)} disabled={submitting} className="min-h-[44px]">Cancel</Button>
              <Button type="submit" disabled={submitting} className="min-h-[44px]">
                {submitting && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                Submit report
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
};

export default ReportRewardDialog;
