import { useState } from 'react';
import { Plus, Loader2, CheckCircle2 } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogTrigger, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

interface Props {
  /** Optional custom trigger; defaults to a subtle inline button. */
  trigger?: React.ReactNode;
  prefillCardName?: string;
  prefillIssuer?: string;
  prefillComments?: string;
}

const MAX_NAME = 160;
const MAX_ISSUER = 120;
const MAX_COMMENTS = 1000;

const RequestCardDialog = ({ trigger, prefillCardName, prefillIssuer, prefillComments }: Props) => {
  const [open, setOpen] = useState(false);
  const [cardName, setCardName] = useState(prefillCardName ?? '');
  const [issuer, setIssuer] = useState(prefillIssuer ?? '');
  const [comments, setComments] = useState(prefillComments ?? '');
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);

  const reset = () => {
    setCardName(prefillCardName ?? '');
    setIssuer(prefillIssuer ?? '');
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
    if (!trimmedName || !trimmedIssuer) {
      toast.error('Card name and issuer are required.');
      return;
    }
    if (trimmedName.length > MAX_NAME || trimmedIssuer.length > MAX_ISSUER || comments.length > MAX_COMMENTS) {
      toast.error('One of the fields is too long.');
      return;
    }

    setSubmitting(true);
    const { error } = await supabase.from('request_card_submissions').insert({
      card_name: trimmedName,
      issuer: trimmedIssuer,
      comments: comments.trim() || null,
      user_agent: typeof navigator !== 'undefined' ? navigator.userAgent : null,
    });
    setSubmitting(false);

    if (error) {
      toast.error('Could not submit request. Please try again.');
      return;
    }
    setDone(true);
    toast.success('Thanks! We\'ll review your card request.');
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
            Can't find your card?
          </button>
        )}
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        {done ? (
          <div className="py-4 text-center space-y-3">
            <CheckCircle2 className="w-10 h-10 mx-auto text-foreground" />
            <DialogHeader>
              <DialogTitle className="text-center">Request received</DialogTitle>
              <DialogDescription className="text-center">
                Thanks for the suggestion — we'll review it and add it to the database soon.
              </DialogDescription>
            </DialogHeader>
            <Button onClick={() => handleOpenChange(false)} className="w-full sm:w-auto">Close</Button>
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
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="req-issuer">Issuer / Bank</Label>
              <Input
                id="req-issuer"
                value={issuer}
                onChange={(e) => setIssuer(e.target.value)}
                placeholder="e.g. HDFC Bank"
                maxLength={MAX_ISSUER}
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="req-comments">Comments <span className="text-muted-foreground font-normal">(optional)</span></Label>
              <Textarea
                id="req-comments"
                value={comments}
                onChange={(e) => setComments(e.target.value)}
                placeholder="Variant, reward structure, or a link to the issuer page…"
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
              >
                Cancel
              </Button>
              <Button type="submit" disabled={submitting}>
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
