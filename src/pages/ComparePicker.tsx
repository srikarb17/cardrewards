import { useMemo, useState, useEffect } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { ArrowLeftRight, ArrowRight, Search } from "lucide-react";
import { useSeo } from "@/hooks/useSeo";
import { allCards } from "@/data/cards";
import { popularComparisons } from "@/data/comparisons";
import { canonicalComparePath } from "@/lib/comparison";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";

function CardPicker({
  value,
  onChange,
  label,
  excludeId,
}: {
  value: string | null;
  onChange: (id: string) => void;
  label: string;
  excludeId?: string | null;
}) {
  const [q, setQ] = useState("");
  const selected = allCards.find((c) => c.id === value);
  const filtered = useMemo(() => {
    const s = q.toLowerCase().trim();
    return allCards
      .filter((c) => c.id !== excludeId)
      .filter(
        (c) =>
          !s ||
          c.name.toLowerCase().includes(s) ||
          c.issuer.toLowerCase().includes(s),
      )
      .slice(0, 40);
  }, [q, excludeId]);
  return (
    <div className="rounded-xl border border-border bg-card p-4">
      <p className="section-label mb-2">{label}</p>
      {selected ? (
        <div className="flex items-center justify-between gap-2 mb-3">
          <div>
            <p className="font-display text-lg text-foreground">{selected.name}</p>
            <p className="text-xs text-muted-foreground">{selected.issuer}</p>
          </div>
          <Button variant="ghost" size="sm" onClick={() => onChange("")}>
            Change
          </Button>
        </div>
      ) : (
        <>
          <div className="relative mb-2">
            <Search aria-hidden className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              className="pl-8"
              placeholder="Search a card…"
              value={q}
              onChange={(e) => setQ(e.target.value)}
            />
          </div>
          <ul className="max-h-64 overflow-y-auto divide-y divide-border rounded-md border border-border">
            {filtered.map((c) => (
              <li key={c.id}>
                <button
                  type="button"
                  onClick={() => onChange(c.id)}
                  className="w-full text-left px-3 py-2 hover:bg-secondary transition-colors"
                >
                  <p className="text-sm text-foreground">{c.name}</p>
                  <p className="text-[11px] text-muted-foreground">{c.issuer}</p>
                </button>
              </li>
            ))}
            {filtered.length === 0 && (
              <li className="px-3 py-3 text-xs text-muted-foreground">No matches.</li>
            )}
          </ul>
        </>
      )}
    </div>
  );
}

export default function ComparePicker() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const [a, setA] = useState<string | null>(params.get("a"));
  const [b, setB] = useState<string | null>(params.get("b"));

  useEffect(() => {
    setA(params.get("a"));
    setB(params.get("b"));
  }, [params]);

  useSeo({
    title: "Compare credit cards side by side — SpendSmart",
    description:
      "Pick any two Indian credit cards and see rewards, caps, fees and which one wins for every spend category. Free, unbiased, verified data.",
    canonicalPath: "/compare",
  });

  const canCompare = !!a && !!b && a !== b;

  function goCompare() {
    if (!canCompare) return;
    navigate(canonicalComparePath(a!, b!));
  }

  return (
    <div className="min-h-screen bg-background pt-14">
      <section className="max-w-4xl mx-auto px-5 sm:px-8 py-10 md:py-14">
        <p className="section-label mb-2">Card comparison</p>
        <h1 className="font-display text-3xl sm:text-4xl md:text-5xl text-foreground tracking-tight mb-4">
          Compare any two Indian credit cards
        </h1>
        <p className="text-muted-foreground max-w-2xl leading-relaxed mb-8">
          Pick two cards and we'll line up their reward rates, caps and exclusions category by category — verified against issuer terms.
        </p>

        <div className="grid gap-4 md:grid-cols-[1fr_auto_1fr] items-start">
          <CardPicker value={a} onChange={(v) => setA(v || null)} label="Card A" excludeId={b} />
          <div className="flex md:flex-col items-center justify-center py-2 md:py-8">
            <Button
              variant="outline"
              size="icon"
              onClick={() => {
                setA(b);
                setB(a);
              }}
              aria-label="Swap cards"
            >
              <ArrowLeftRight aria-hidden className="h-4 w-4" />
            </Button>
          </div>
          <CardPicker value={b} onChange={(v) => setB(v || null)} label="Card B" excludeId={a} />
        </div>

        <div className="mt-6 flex justify-center">
          <Button size="lg" disabled={!canCompare} onClick={goCompare}>
            Compare cards
            <ArrowRight aria-hidden className="ml-1 h-4 w-4" />
          </Button>
        </div>

        <div className="mt-14">
          <p className="section-label mb-3">Popular comparisons</p>
          <div className="flex flex-wrap gap-2">
            {popularComparisons.slice(0, 8).map(([x, y]) => {
              const cx = allCards.find((c) => c.id === x);
              const cy = allCards.find((c) => c.id === y);
              if (!cx || !cy) return null;
              return (
                <Link key={`${x}-${y}`} to={canonicalComparePath(x, y)}>
                  <Badge variant="outline" className="text-xs cursor-pointer hover:bg-secondary py-1.5 px-3">
                    {cx.name} vs {cy.name}
                  </Badge>
                </Link>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}
