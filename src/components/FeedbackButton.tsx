import { useEffect, useState } from "react";
import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import { MessageSquareWarning, Loader2, ShieldAlert } from "lucide-react";
import { track } from "@/lib/analytics";
import {
  containsSensitiveData,
  isHttpUrl,
  isDuplicateSubmission,
  rememberSubmission,
  getCooldownRemaining,
  markSubmitted,
  FEEDBACK_COOLDOWN_MS,
} from "@/lib/feedbackValidation";

interface Props {
  cardId?: string;
  cardName?: string;
  category?: string;
  /** Where this button is rendered — sent with `feedback_opened` for funnel analytics. */
  surface?: string;
  /** Visual variant. `floating` renders a fixed bottom-right pill. */
  variant?: "inline" | "floating";
}


const ISSUE_TYPES = [
  { value: "wrong_rate", label: "Reward rate looks wrong" },
  { value: "missing_cap", label: "A monthly/category cap is missing" },
  { value: "wrong_exclusion", label: "This category should be excluded (or shouldn't be)" },
  { value: "outdated", label: "Card terms are outdated / changed" },
  { value: "other", label: "Something else" },
];

const schema = z.object({
  issueType: z.string().min(1, "Pick what looks wrong"),
  message: z
    .string()
    .trim()
    .min(10, "Add a few words so we can investigate")
    .max(2000, "Keep feedback under 2000 characters"),
  sourceUrl: z
    .string()
    .trim()
    .max(500, "URL too long")
    .url("Enter a valid URL")
    .optional()
    .or(z.literal("")),
  email: z
    .string()
    .trim()
    .max(254, "Email too long")
    .email("Enter a valid email")
    .optional()
    .or(z.literal("")),
});

export default function FeedbackButton({ cardId, cardName, category, surface, variant = "inline" }: Props) {
  const [open, setOpen] = useState(false);
  const [issueType, setIssueType] = useState("");
  const [message, setMessage] = useState("");
  const [sourceUrl, setSourceUrl] = useState("");
  const [email, setEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);
  // Hide the floating pill when the page footer scrolls into view so it never
  // covers footer nav links (Terms, Cards, etc.).
  const [footerVisible, setFooterVisible] = useState(false);
  useEffect(() => {
    if (variant !== "floating" || typeof window === "undefined") return;
    const footer = document.querySelector("footer");
    if (!footer || !("IntersectionObserver" in window)) return;
    const io = new IntersectionObserver(
      (entries) => setFooterVisible(entries.some((e) => e.isIntersecting)),
      { rootMargin: "0px 0px -8px 0px", threshold: 0 },
    );
    io.observe(footer);
    return () => io.disconnect();
  }, [variant]);

  const reset = () => {
    setIssueType("");
    setMessage("");
    setSourceUrl("");
    setEmail("");
  };


  async function handleSubmit() {
    if (submitting) return; // double-click guard
    const parsed = schema.safeParse({ issueType, message, sourceUrl, email });
    if (!parsed.success) {
      toast.error(parsed.error.issues[0]?.message ?? "Please review your input");
      return;
    }
    // Sensitive-data check on free-text fields
    const sensitive = containsSensitiveData(`${parsed.data.message} ${parsed.data.sourceUrl ?? ""}`);
    if (!sensitive.ok) {
      toast.error(sensitive.reason ?? "Please remove sensitive data");
      return;
    }
    if (parsed.data.sourceUrl && !isHttpUrl(parsed.data.sourceUrl)) {
      toast.error("Source link must start with http:// or https://");
      return;
    }
    // Cooldown
    const remaining = getCooldownRemaining();
    if (remaining > 0) {
      toast.error(`Please wait ${Math.ceil(remaining / 1000)}s before submitting again`);
      return;
    }
    // Duplicate detection
    const dedupeKey = { cardId: cardId ?? null, issueType: parsed.data.issueType, message: parsed.data.message };
    if (isDuplicateSubmission(dedupeKey)) {
      toast.error("You've already sent this feedback. Thanks!");
      return;
    }
    setSubmitting(true);
    try {
      const { error } = await supabase.from("reward_feedback").insert({
        card_id: cardId ?? null,
        card_name: cardName ?? null,
        category: category ?? null,
        issue_type: parsed.data.issueType,
        message: parsed.data.message,
        source_url: parsed.data.sourceUrl || null,
        email: parsed.data.email || null,
        user_agent: typeof navigator !== "undefined" ? navigator.userAgent : null,
      });
      if (error) throw error;
      markSubmitted();
      rememberSubmission(dedupeKey);
      // Analytics: only safe, low-cardinality fields
      track("feedback_submitted", { issue_type: parsed.data.issueType, card_id: cardId ?? null });
      toast.success("Thanks! We'll review this against the issuer's terms.");
      reset();
      setOpen(false);
    } catch (e: unknown) {
      console.error("feedback submit failed", e);
      const msg = (e as { message?: string })?.message ?? "";
      if (/too many feedback/i.test(msg)) {
        toast.error("You've sent a lot of feedback recently. Please try again in a few minutes.");
      } else if (/card number|CVV|OTP|PIN|credentials/i.test(msg)) {
        toast.error("Please remove card numbers, CVV, OTP, PIN, or banking credentials.");
      } else {
        toast.error("Couldn't send feedback. Please try again in a moment.");
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(v) => {
        setOpen(v);
        if (v) {
          track("feedback_opened", { surface: surface ?? null, card_id: cardId ?? null });
        } else {
          reset();
        }
      }}
    >
      <DialogTrigger asChild>
        {variant === "floating" ? (
          <button
            type="button"
            aria-label="Send feedback about SpendSmart"
            aria-hidden={footerVisible || undefined}
            tabIndex={footerVisible ? -1 : 0}
            className={`fixed right-4 bottom-20 sm:bottom-4 z-40 inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-full bg-foreground text-background text-xs font-medium shadow-lg hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40 transition-all duration-200 ${
              footerVisible ? "opacity-0 pointer-events-none translate-y-2" : "opacity-100"
            }`}
          >
            <MessageSquareWarning aria-hidden className="w-3.5 h-3.5" />
            Feedback
          </button>
        ) : (
          <button
            type="button"
            className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground transition-colors underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40 rounded"
          >
            <MessageSquareWarning aria-hidden className="w-3.5 h-3.5" />
            Is this reward estimate wrong?
          </button>
        )}

      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="font-display text-xl">Tell us what's off</DialogTitle>
          <DialogDescription className="text-xs">
            We use feedback to verify against issuer MITC and update our dataset. Don't share card numbers, OTPs, or statement details.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3">
          <div className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/5 px-3 py-2 text-[11px] text-destructive">
            <ShieldAlert aria-hidden className="w-3.5 h-3.5 mt-0.5 shrink-0" />
            <span>Never share card numbers, CVV, OTP, PIN, or banking passwords. Submissions with sensitive data are blocked.</span>
          </div>

          {(cardName || category) && (
            <div className="rounded-lg border border-border bg-secondary/30 px-3 py-2 text-xs text-muted-foreground">
              {cardName && <div><span className="text-foreground font-medium">{cardName}</span></div>}
              {category && <div>Category: <span className="text-foreground">{category}</span></div>}
            </div>
          )}

          <div className="space-y-1.5">
            <label htmlFor="fb-issue" className="text-xs font-medium text-foreground">What seems wrong?</label>
            <Select value={issueType} onValueChange={setIssueType}>
              <SelectTrigger id="fb-issue"><SelectValue placeholder="Pick one" /></SelectTrigger>
              <SelectContent>
                {ISSUE_TYPES.map((t) => (
                  <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="fb-msg" className="text-xs font-medium text-foreground">Details</label>
            <Textarea
              id="fb-msg"
              value={message}
              onChange={(e) => setMessage(e.target.value.slice(0, 2000))}
              placeholder="e.g. HDFC Millennia caps grocery cashback at ₹1,000/month, not unlimited."
              rows={4}
              maxLength={2000}
            />
            <p className="text-[10px] text-muted-foreground text-right">{message.length}/2000</p>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="fb-src" className="text-xs font-medium text-foreground">Source link <span className="text-muted-foreground font-normal">(optional)</span></label>
            <Input
              id="fb-src"
              type="url"
              inputMode="url"
              value={sourceUrl}
              onChange={(e) => setSourceUrl(e.target.value.slice(0, 500))}
              placeholder="https://www.hdfcbank.com/..."
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="fb-email" className="text-xs font-medium text-foreground">Email <span className="text-muted-foreground font-normal">(optional, only if you want a reply)</span></label>
            <Input
              id="fb-email"
              type="email"
              inputMode="email"
              value={email}
              onChange={(e) => setEmail(e.target.value.slice(0, 254))}
              placeholder="you@example.com"
            />
          </div>
        </div>

        <DialogFooter className="gap-2 sm:gap-2">
          <Button variant="outline" onClick={() => setOpen(false)} disabled={submitting}>Cancel</Button>
          <Button onClick={handleSubmit} disabled={submitting || !issueType || message.trim().length < 10}>
            {submitting && <Loader2 aria-hidden className="w-4 h-4 animate-spin" />}
            Send feedback
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
