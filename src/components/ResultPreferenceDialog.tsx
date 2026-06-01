import { useEffect, useState } from 'react';
import { Sparkles, Settings2 } from 'lucide-react';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogTrigger, DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';
import { track } from '@/lib/analytics';
import {
  getPreferencesForCard,
  loadPreferences,
  setPreference,
  type CardPreferenceDef,
} from '@/lib/userPreferences';

interface Props {
  cardId: string;
  cardName: string;
  /** Custom trigger element. Defaults to a prominent inline button. */
  trigger?: React.ReactNode;
  /** Auto-close on first toggle-on to keep the result page focused. */
  closeOnApply?: boolean;
}

/**
 * Focused dialog that shows ONLY the preference toggles applicable to a
 * single card. Used as a contextual shortcut from the result page so the user
 * doesn't have to navigate back to the card-selection chevron.
 */
const ResultPreferenceDialog = ({ cardId, cardName, trigger, closeOnApply = true }: Props) => {
  const [open, setOpen] = useState(false);
  const [prefs, setPrefs] = useState(() => loadPreferences());
  const cardPrefs: CardPreferenceDef[] = getPreferencesForCard(cardId);

  useEffect(() => {
    if (!open) return;
    setPrefs(loadPreferences());
  }, [open]);

  if (cardPrefs.length === 0) return null;

  const handleToggle = (def: CardPreferenceDef, next: boolean) => {
    const updated = setPreference(prefs, def.cardId, def.key, next);
    setPrefs(updated);
    window.dispatchEvent(new Event('ss:preferences-changed'));
    track('preference_changed', {
      card_id: def.cardId,
      preference_key: def.key,
      value: next,
      source: 'result_panel',
    });
    if (next) {
      toast.success('Preference saved — rate updated.');
      if (closeOnApply) setTimeout(() => setOpen(false), 250);
    } else {
      toast('Preference cleared.');
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {trigger ?? (
          <button
            type="button"
            className="inline-flex items-center gap-1.5 min-h-[44px] sm:min-h-0 sm:py-1.5 px-3 rounded-lg bg-reward/15 hover:bg-reward/25 text-reward text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40"
          >
            <Settings2 className="w-3.5 h-3.5" />
            Set this preference →
          </button>
        )}
      </DialogTrigger>
      <DialogContent className="w-[calc(100vw-2rem)] max-w-md max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-emerald" />
            Apply your card preference
          </DialogTitle>
          <DialogDescription>
            {cardName} — turn on what applies to you and we'll recalculate the
            reward at the higher rate.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3 pt-1">
          {cardPrefs.map((def) => {
            const checked = prefs[def.cardId]?.[def.key] === true;
            return (
              <div
                key={def.key}
                className="flex items-start gap-3 rounded-xl border border-border bg-secondary/30 p-3.5 min-h-[44px]"
              >
                <div className="flex-1 min-w-0">
                  <Label
                    htmlFor={`pref-${def.key}`}
                    className="text-sm font-medium text-foreground cursor-pointer"
                  >
                    {def.label}
                  </Label>
                  <p className="text-[11px] text-muted-foreground mt-0.5 leading-relaxed">
                    {def.helper}
                  </p>
                </div>
                <Switch
                  id={`pref-${def.key}`}
                  checked={checked}
                  onCheckedChange={(v) => handleToggle(def, v)}
                  aria-label={def.label}
                />
              </div>
            );
          })}
        </div>

        <DialogFooter>
          <Button
            type="button"
            variant="ghost"
            onClick={() => setOpen(false)}
            className="min-h-[44px] w-full sm:w-auto"
          >
            Done
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default ResultPreferenceDialog;
