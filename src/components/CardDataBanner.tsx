import { AlertCircle, RefreshCw } from "lucide-react";
import { useMergedCards, invalidateCardCache } from "@/hooks/useCardOverrides";
import { Button } from "@/components/ui/button";

export default function CardDataBanner() {
  const { error } = useMergedCards();
  if (!error) return null;
  return (
    <div className="max-w-3xl mx-auto mb-4 flex items-center gap-3 px-4 py-2.5 border border-reward/30 bg-reward/5 rounded text-xs text-foreground">
      <AlertCircle className="w-4 h-4 text-reward shrink-0" />
      <span className="flex-1">Using last-known card data — couldn't fetch latest updates.</span>
      <Button
        size="sm"
        variant="ghost"
        className="h-7 px-2 text-xs gap-1.5"
        onClick={() => invalidateCardCache()}
      >
        <RefreshCw className="w-3 h-3" />
        Retry
      </Button>
    </div>
  );
}
