import VerificationSummary from "@/components/admin/VerificationSummary";
import ReportResolutionQueue from "@/components/admin/ReportResolutionQueue";
import { useEffect, useState, useCallback, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import { allCards } from "@/data/cards";
import { cardRedemptions } from "@/data/redemptions";
import { getVerificationQueue, ADMIN_INGESTION_NOTE } from "@/data/ingestionWorkflow";
import { invalidateCardCache } from "@/hooks/useCardOverrides";
import { auditCardData, summariseReport, STALE_DAYS } from "@/lib/dataAudit";
import { Loader2, ExternalLink, Check, X, RefreshCw, Inbox, Clock, FileCheck2, ShieldAlert, AlertTriangle, Info } from "lucide-react";
import { useSeo } from "@/hooks/useSeo";
import SeoStats from "@/components/admin/SeoStats";

interface Report {
  id: string;
  source_url: string;
  source_name: string;
  headline: string;
  summary: string | null;
  card_id: string | null;
  card_name_raw: string | null;
  issuer: string | null;
  change_type: string | null;
  suggested_changes: Record<string, unknown> | null;
  confidence: number | null;
  status: string;
  created_at: string;
}

interface AuditEntry {
  id: string;
  card_id: string;
  changed_fields: Record<string, unknown>;
  applied_at: string;
}

interface FeedbackRow {
  id: string;
  card_id: string | null;
  card_name: string | null;
  category: string | null;
  issue_type: string | null;
  message: string;
  source_url: string | null;
  email: string | null;
  status: string;
  created_at: string;
}

interface CardRequestRow {
  id: string;
  card_name: string;
  issuer: string;
  card_variant: string | null;
  source_url: string | null;
  comments: string | null;
  reviewer_note: string | null;
  status: string;
  created_at: string;
}


const sortedCards = [...allCards].sort((a, b) => a.name.localeCompare(b.name));

function formatRelative(iso: string | null): string {
  if (!iso) return "never";
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.round(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.round(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.round(hrs / 24);
  return `${days}d ago`;
}

function StatTile({ icon: Icon, label, value }: { icon: typeof Inbox; label: string; value: string | number }) {
  return (
    <div className="flex items-center gap-3 rounded-lg border border-border bg-card px-4 py-3">
      <Icon className="h-4 w-4 text-muted-foreground" />
      <div>
        <div className="text-[10px] uppercase tracking-wider text-muted-foreground">{label}</div>
        <div className="font-display text-lg leading-tight">{value}</div>
      </div>
    </div>
  );
}

function HealthGroup({
  title,
  cards,
  emptyText,
}: {
  title: string;
  cards: { id: string; name: string; issuer: string; lastVerified?: string }[];
  emptyText: string;
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base flex items-center justify-between">
          <span>{title}</span>
          <Badge variant={cards.length === 0 ? "secondary" : "outline"}>{cards.length}</Badge>
        </CardTitle>
      </CardHeader>
      <CardContent>
        {cards.length === 0 ? (
          <p className="text-xs text-muted-foreground">{emptyText}</p>
        ) : (
          <ul className="divide-y divide-border text-sm">
            {cards.map((c) => (
              <li key={c.id} className="py-2 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="truncate font-medium">{c.name}</p>
                  <p className="text-[11px] text-muted-foreground truncate">{c.issuer} · {c.id}</p>
                </div>
                <span className="text-[11px] text-muted-foreground flex-shrink-0">
                  {c.lastVerified ? `verified ${c.lastVerified}` : "no date"}
                </span>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}

interface DiffRow {
  label: string;
  before: string;
  after: string;
}

function buildDiff(rep: Report): DiffRow[] {
  const sc = (rep.suggested_changes ?? {}) as Record<string, unknown>;
  const seed = rep.card_id ? allCards.find((c) => c.id === rep.card_id) : null;
  const rows: DiffRow[] = [];
  const fmt = (v: unknown) => (v == null ? "—" : typeof v === "object" ? JSON.stringify(v) : String(v));

  if (sc.default_rate != null) rows.push({ label: "Default rate", before: fmt(seed?.defaultRate), after: fmt(sc.default_rate) });
  if (sc.cashback_cap != null) rows.push({ label: "Cashback cap", before: fmt(seed?.cashbackCap), after: fmt(sc.cashback_cap) });
  if (sc.point_conversion != null) rows.push({ label: "Point conversion", before: fmt(seed?.pointConversion), after: fmt(sc.point_conversion) });
  if (sc.travel_conversion != null) rows.push({ label: "Travel conversion", before: fmt(seed?.travelConversion), after: fmt(sc.travel_conversion) });
  if (sc.annual_fee != null) rows.push({ label: "Annual fee", before: fmt(seed?.annualFee), after: fmt(sc.annual_fee) });
  if (sc.category_rates && typeof sc.category_rates === "object") {
    const seedRates = seed?.categoryRates ?? {};
    for (const [k, v] of Object.entries(sc.category_rates as Record<string, unknown>)) {
      rows.push({ label: `Rate: ${k}`, before: fmt(seedRates[k]), after: fmt(v) });
    }
  }
  if (Array.isArray(sc.excluded_categories_added)) {
    rows.push({
      label: "Excluded added",
      before: (seed?.excludedCategories ?? []).join(", ") || "—",
      after: (sc.excluded_categories_added as string[]).join(", "),
    });
  }
  return rows;
}

export default function Admin() {
  useSeo({
    title: "Admin Console | SpendSmart",
    description: "Internal admin dashboard for SpendSmart card data ingestion, verification queue, and reward feedback review.",
    canonicalPath: "/admin",
    noindex: true,
  });
  const navigate = useNavigate();
  const [authChecked, setAuthChecked] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [reports, setReports] = useState<Report[]>([]);
  const [audit, setAudit] = useState<AuditEntry[]>([]);
  const [scanning, setScanning] = useState(false);
  const [linkOverrides, setLinkOverrides] = useState<Record<string, string>>({});
  const [feedback, setFeedback] = useState<FeedbackRow[]>([]);
  const [feedbackLoading, setFeedbackLoading] = useState(false);
  const [feedbackError, setFeedbackError] = useState<string | null>(null);
  const [cardRequests, setCardRequests] = useState<CardRequestRow[]>([]);

  const loadAll = useCallback(async () => {
    setFeedbackLoading(true);
    setFeedbackError(null);
    const [r, a, f, cr] = await Promise.all([
      supabase.from("devaluation_reports").select("*").eq("status", "pending").order("created_at", { ascending: false }),
      supabase.from("rate_change_log").select("*").order("applied_at", { ascending: false }).limit(50),
      supabase.from("reward_feedback").select("*").order("created_at", { ascending: false }).limit(100),
      supabase.from("request_card_submissions").select("*").order("created_at", { ascending: false }).limit(200),
    ]);
    if (r.data) setReports(r.data as Report[]);
    if (a.data) setAudit(a.data as AuditEntry[]);
    if (f.error) setFeedbackError(f.error.message);
    if (f.data) setFeedback(f.data as FeedbackRow[]);
    if (cr.data) setCardRequests(cr.data as CardRequestRow[]);
    setFeedbackLoading(false);
  }, []);

  const checkAdmin = useCallback(async () => {
    const { data: ok, error } = await supabase.rpc("is_admin");
    if (error) {
      console.error("is_admin check failed", error);
      toast.error("Permission check failed", { description: error.message });
    }
    const admin = !!ok;
    setIsAdmin(admin);
    setAuthChecked(true);
    if (admin) {
      loadAll();
    }
  }, [loadAll]);

  useEffect(() => {
    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!session) { setAuthChecked(true); setIsAdmin(false); navigate("/auth"); return; }
      setTimeout(() => checkAdmin(), 0);
    });
    supabase.auth.getSession().then(({ data }) => {
      if (!data.session) { setAuthChecked(true); navigate("/auth"); return; }
      checkAdmin();
    });
    return () => sub.subscription.unsubscribe();
  }, [navigate, checkAdmin]);

  const lastScanIso = useMemo(() => (reports[0]?.created_at ?? null), [reports]);
  const lastAppliedIso = useMemo(() => (audit[0]?.applied_at ?? null), [audit]);
  const health = useMemo(() => auditCardData(allCards, cardRedemptions), []);
  const healthSummary = useMemo(() => summariseReport(health), [health]);

  async function retryCheck() {
    setAuthChecked(false);
    const { data } = await supabase.auth.getSession();
    if (!data.session) { navigate("/auth"); return; }
    await checkAdmin();
  }

  async function runScan() {
    setScanning(true);
    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const accessToken = sessionData.session?.access_token;
      if (!accessToken) throw new Error("Please sign in again before running a scan.");

      const { data, error } = await supabase.functions.invoke("scan-devaluations", {
        headers: { Authorization: `Bearer ${accessToken}` },
        body: { knownCards: allCards.map((c) => ({ id: c.id, name: c.name })) },
      });
      if (error) {
        const rawBody = (await (error as { context?: Response }).context?.clone().text().catch(() => "")) ?? "";
        let message = error.message;
        try {
          const parsed = JSON.parse(rawBody);
          if (parsed?.error) message = parsed.error;
        } catch {
          if (rawBody) message = rawBody;
        }
        throw new Error(message);
      }
      if (data?.error) throw new Error(data.error);
      toast("Scan complete", { description: `Inserted ${data?.inserted ?? 0} new reports (${data?.scanned ?? 0} scanned).` });
      await loadAll();
    } catch (e) {
      console.error("Scan failed", e);
      toast.error("Scan failed", { description: e instanceof Error ? e.message : "Unable to scan right now" });
    } finally {
      setScanning(false);
    }
  }

  async function applyReport(rep: Report) {
    const cardId = rep.card_id ?? linkOverrides[rep.id];
    if (!cardId) {
      toast.error("No card linked", { description: "Pick a card from the dropdown first." });
      return;
    }
    const sc = (rep.suggested_changes ?? {}) as Record<string, unknown>;
    const seed = allCards.find((c) => c.id === cardId);
    if (!seed) return;

    const { data: existing } = await supabase.from("card_overrides").select("*").eq("card_id", cardId).maybeSingle();
    const before = existing ?? {
      category_rates: seed.categoryRates, default_rate: seed.defaultRate, cashback_cap: seed.cashbackCap ?? null,
      point_conversion: seed.pointConversion ?? null, travel_conversion: seed.travelConversion ?? null,
      excluded_categories: seed.excludedCategories ?? null, milestone: seed.milestone ?? null, annual_fee: seed.annualFee,
    };

    const existingRates = (existing?.category_rates as Record<string, number> | null) ?? seed.categoryRates;
    const newCategoryRates = sc.category_rates
      ? { ...existingRates, ...(sc.category_rates as Record<string, number>) }
      : existingRates;
    const existingExcluded = (existing?.excluded_categories as string[] | null) ?? seed.excludedCategories ?? [];
    const newExcluded = sc.excluded_categories_added
      ? Array.from(new Set([...existingExcluded, ...(sc.excluded_categories_added as string[])]))
      : existingExcluded;

    const payload = {
      card_id: cardId,
      category_rates: newCategoryRates,
      default_rate: (sc.default_rate as number) ?? existing?.default_rate ?? seed.defaultRate,
      cashback_cap: (sc.cashback_cap as number) ?? existing?.cashback_cap ?? seed.cashbackCap ?? null,
      point_conversion: (sc.point_conversion as number) ?? existing?.point_conversion ?? seed.pointConversion ?? null,
      travel_conversion: (sc.travel_conversion as number) ?? existing?.travel_conversion ?? seed.travelConversion ?? null,
      excluded_categories: newExcluded,
      milestone: (existing?.milestone ?? seed.milestone ?? null) as never,
      annual_fee: (sc.annual_fee as number) ?? existing?.annual_fee ?? seed.annualFee,
      last_verified: new Date().toISOString().slice(0, 10),
      updated_at: new Date().toISOString(),
    };

    const { error: upErr } = await supabase.from("card_overrides").upsert([payload]);
    if (upErr) { toast.error("Apply failed", { description: upErr.message }); return; }

    await supabase.from("rate_change_log").insert([{
      card_id: cardId,
      changed_fields: { before, after: payload, source: rep.source_url } as never,
      source_report_id: rep.id,
    }]);

    await supabase.from("devaluation_reports").update({ status: "applied", reviewed_at: new Date().toISOString(), card_id: cardId }).eq("id", rep.id);
    invalidateCardCache();
    toast("Applied", { description: `${seed.name} updated.` });
    await loadAll();
  }

  async function dismissReport(rep: Report) {
    await supabase.from("devaluation_reports").update({ status: "dismissed", reviewed_at: new Date().toISOString() }).eq("id", rep.id);
    toast("Dismissed" );
    await loadAll();
  }

  if (!authChecked) return <div className="p-12 text-center"><Loader2 className="animate-spin inline" /></div>;
  if (!isAdmin) return (
    <div className="min-h-screen flex items-center justify-center p-8 text-center">
      <div className="space-y-4">
        <h1 className="font-display text-3xl mb-2">Not authorised</h1>
        <p className="text-muted-foreground mb-4">Your account doesn't have admin access.</p>
        <div className="flex gap-2 justify-center">
          <Button onClick={retryCheck} variant="outline">Retry check</Button>
          <Button onClick={() => supabase.auth.signOut().then(() => navigate("/auth"))}>Sign out</Button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="max-w-6xl mx-auto px-4 pt-20 pb-8">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <h1 className="font-display text-3xl md:text-4xl">Devaluation Inbox</h1>
        <div className="flex gap-2 flex-wrap">
          <Button onClick={runScan} disabled={scanning} variant="default">
            {scanning ? <Loader2 className="animate-spin h-4 w-4" /> : <RefreshCw className="h-4 w-4" />}
            Scan now
          </Button>
          <Button variant="outline" onClick={() => supabase.auth.signOut().then(() => navigate("/auth"))}>Sign out</Button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-6">
        <StatTile icon={Inbox} label="Pending reports" value={reports.length} />
        <StatTile icon={Clock} label="Latest report" value={formatRelative(lastScanIso)} />
        <StatTile icon={FileCheck2} label="Applied (last 50)" value={`${audit.length} · ${formatRelative(lastAppliedIso)}`} />
      </div>

      <Tabs defaultValue="pending">
        <TabsList>
          <TabsTrigger value="pending">Pending ({reports.length})</TabsTrigger>
          <TabsTrigger value="audit">Audit log ({audit.length})</TabsTrigger>
          <TabsTrigger value="health">Data health ({healthSummary.warnings + healthSummary.errors})</TabsTrigger>
          <TabsTrigger value="feedback">Feedback ({feedback.filter((f) => f.status === 'new').length})</TabsTrigger>
          <TabsTrigger value="requests">Card requests ({cardRequests.filter((r) => r.status === 'new').length})</TabsTrigger>
          <TabsTrigger value="seo">SEO</TabsTrigger>
        </TabsList>

        <TabsContent value="pending" className="space-y-4 mt-4">
          {reports.length === 0 && (
            <p className="text-muted-foreground text-center py-12">No pending reports. Click "Scan now" to fetch the latest devaluation news.</p>
          )}
          {reports.map((rep) => {
            const linkedCard = rep.card_id ? allCards.find((c) => c.id === rep.card_id) : null;
            const chosenLink = rep.card_id ?? linkOverrides[rep.id] ?? "";
            const diff = buildDiff(rep.card_id ? rep : { ...rep, card_id: linkOverrides[rep.id] ?? null });
            return (
              <Card key={rep.id}>
                <CardHeader>
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1">
                      <CardTitle className="text-lg">{rep.headline}</CardTitle>
                      <div className="flex flex-wrap gap-2 mt-2 text-xs">
                        <Badge variant="secondary">{rep.source_name}</Badge>
                        {rep.issuer && <Badge variant="outline">{rep.issuer}</Badge>}
                        {rep.change_type && <Badge variant="outline">{rep.change_type}</Badge>}
                        {rep.confidence != null && <Badge variant={rep.confidence > 0.7 ? "default" : "secondary"}>conf {(rep.confidence * 100).toFixed(0)}%</Badge>}
                        <Badge variant="outline">{formatRelative(rep.created_at)}</Badge>
                      </div>
                    </div>
                    <a href={rep.source_url} target="_blank" rel="noopener noreferrer" className="text-muted-foreground hover:text-foreground">
                      <ExternalLink className="h-4 w-4" />
                    </a>
                  </div>
                </CardHeader>
                <CardContent className="space-y-3">
                  {rep.summary && <p className="text-sm">{rep.summary}</p>}

                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="text-muted-foreground">Card:</span>
                    {linkedCard ? (
                      <strong>{linkedCard.name}</strong>
                    ) : (
                      <div className="flex items-center gap-2">
                        <span className="text-destructive">unmatched ({rep.card_name_raw ?? "—"})</span>
                        <Select
                          value={linkOverrides[rep.id] ?? ""}
                          onValueChange={(v) => setLinkOverrides((p) => ({ ...p, [rep.id]: v }))}
                        >
                          <SelectTrigger className="h-8 w-[260px]">
                            <SelectValue placeholder="Link to a card…" />
                          </SelectTrigger>
                          <SelectContent>
                            {sortedCards.map((c) => (
                              <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    )}
                  </div>

                  {diff.length > 0 && chosenLink && (
                    <div className="rounded-md border border-border overflow-hidden">
                      <div className="grid grid-cols-3 text-[10px] uppercase tracking-wider bg-muted px-3 py-1.5 text-muted-foreground">
                        <div>Field</div><div>Before</div><div>After</div>
                      </div>
                      {diff.map((d, i) => (
                        <div key={i} className="grid grid-cols-3 text-xs px-3 py-1.5 border-t border-border">
                          <div className="font-medium">{d.label}</div>
                          <div className="text-muted-foreground line-through">{d.before}</div>
                          <div className="text-reward">{d.after}</div>
                        </div>
                      ))}
                    </div>
                  )}

                  {rep.suggested_changes && (!chosenLink || diff.length === 0) && (
                    <pre className="text-xs bg-muted p-2 rounded overflow-auto max-h-40">{JSON.stringify(rep.suggested_changes, null, 2)}</pre>
                  )}

                  <div className="flex gap-2 pt-2">
                    <Button size="sm" onClick={() => applyReport(rep)} disabled={!chosenLink}>
                      <Check className="h-4 w-4" /> Apply
                    </Button>
                    <Button size="sm" variant="outline" onClick={() => dismissReport(rep)}>
                      <X className="h-4 w-4" /> Dismiss
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </TabsContent>

        <TabsContent value="audit" className="space-y-2 mt-4">
          {audit.length === 0 && <p className="text-muted-foreground text-center py-12">No changes applied yet.</p>}
          {audit.map((a) => {
            const card = allCards.find((c) => c.id === a.card_id);
            return (
              <Card key={a.id}>
                <CardContent className="py-3">
                  <div className="flex justify-between text-sm">
                    <strong>{card?.name ?? a.card_id}</strong>
                    <span className="text-muted-foreground">{new Date(a.applied_at).toLocaleString()}</span>
                  </div>
                  <pre className="text-xs bg-muted mt-2 p-2 rounded overflow-auto max-h-40">{JSON.stringify(a.changed_fields, null, 2)}</pre>
                </CardContent>
              </Card>
            );
          })}
        </TabsContent>

        <TabsContent value="health" className="space-y-4 mt-4">
          <VerificationSummary />
          <ReportResolutionQueue />
          <div className="rounded-lg border border-border bg-secondary/30 p-3 text-xs text-muted-foreground flex items-start gap-2">
            <Info className="h-4 w-4 mt-0.5 flex-shrink-0" />
            <span>
              Display-only audit of <strong>src/data/cards.ts</strong>. Nothing here changes reward logic or computed values.
              Always review the issuer's MITC/T&amp;C before applying any change in the Pending tab.
            </span>
          </div>

          <div className="rounded-lg border border-border bg-card p-3 text-xs flex items-start gap-2">
            <FileCheck2 className="h-4 w-4 mt-0.5 flex-shrink-0 text-reward" />
            <span className="text-foreground">{ADMIN_INGESTION_NOTE}</span>
          </div>

          <Card>
            <CardHeader>
              <CardTitle className="text-base flex items-center justify-between">
                <span>Verification queue</span>
                <Badge variant="outline">{getVerificationQueue().length}</Badge>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-[11px] text-muted-foreground mb-3">
                These cards are tracked but withheld from rankings until each field (earn rate, caps, exclusions, fee, redemption value) is verified from an official issuer source.
              </p>
              <ul className="divide-y divide-border text-sm">
                {getVerificationQueue().map((c) => (
                  <li key={c.id} className="py-2 flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="truncate font-medium">{c.name}</p>
                      <p className="text-[11px] text-muted-foreground">{c.issuer} · {c.id}</p>
                      <p className="text-[11px] text-muted-foreground mt-0.5">{c.reason}</p>
                    </div>
                    <div className="flex flex-col items-end gap-1 flex-shrink-0">
                      {c.officialSourceCandidates.map((url) => (
                        <a
                          key={url}
                          href={url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-[11px] text-muted-foreground hover:text-foreground inline-flex items-center gap-1"
                        >
                          <ExternalLink className="h-3 w-3" /> source
                        </a>
                      ))}
                    </div>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <StatTile icon={FileCheck2} label="Total cards" value={healthSummary.total} />
            <StatTile icon={Clock} label="Missing verified date" value={healthSummary.missingVerified} />
            <StatTile icon={AlertTriangle} label={`Stale (>${STALE_DAYS}d)`} value={healthSummary.stale} />
            <StatTile icon={ShieldAlert} label="No redemption mapping" value={healthSummary.missingRedemption} />
            <StatTile icon={Info} label="No category rates" value={healthSummary.missingCategoryRates} />
            <StatTile icon={Info} label="Cashback w/o caps" value={healthSummary.capLikelyMissing} />
            <StatTile icon={AlertTriangle} label="With warning notes" value={healthSummary.withWarnings} />
            <StatTile icon={ShieldAlert} label="Duplicate / malformed" value={healthSummary.duplicates + healthSummary.malformed + healthSummary.orphanRedemptions} />
          </div>

          <HealthGroup title="Missing lastVerified" cards={health.missingLastVerified} emptyText="All active cards have a verification date." />
          <HealthGroup title={`Stale verification (>${STALE_DAYS} days)`} cards={health.staleVerification} emptyText="No stale verification dates." />
          <HealthGroup title="Missing redemption mapping (non-cashback)" cards={health.missingRedemption} emptyText="Every non-cashback card has a redemption entry." />
          <HealthGroup title="Cashback cards without caps" cards={health.capLikelyMissing} emptyText="No cashback cards missing caps." />
          <HealthGroup title="Missing category rates" cards={health.missingCategoryRates} emptyText="All cards declare category rates." />
          <HealthGroup title="Cards with warning notes" cards={health.withWarnings} emptyText="No active warning notes." />

          {(health.duplicateIds.length > 0 || health.malformedCards.length > 0 || health.orphanRedemptions.length > 0) && (
            <Card>
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2">
                  <ShieldAlert className="h-4 w-4 text-destructive" /> Structural issues
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 text-xs">
                {health.duplicateIds.length > 0 && (
                  <p><strong>Duplicate ids:</strong> {health.duplicateIds.join(", ")}</p>
                )}
                {health.malformedCards.length > 0 && (
                  <p><strong>Malformed cards:</strong> {health.malformedCards.map((c) => c.id || "(blank)").join(", ")}</p>
                )}
                {health.orphanRedemptions.length > 0 && (
                  <p><strong>Orphan redemption entries:</strong> {health.orphanRedemptions.join(", ")}</p>
                )}
              </CardContent>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="feedback" className="space-y-3 mt-4">
          <div className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/5 px-3 py-2 text-xs text-destructive">
            <ShieldAlert aria-hidden className="h-4 w-4 mt-0.5 shrink-0" />
            <span>
              Do not store or request card numbers, CVV, OTP, or banking credentials. Submissions containing these are blocked at insert time. If a row appears to contain sensitive data, dismiss it immediately.
            </span>
          </div>
          {feedbackLoading && (
            <div role="status" aria-live="polite" className="flex items-center justify-center gap-2 py-12 text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> Loading feedback…
            </div>
          )}
          {feedbackError && !feedbackLoading && (
            <div role="alert" className="rounded-lg border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive">
              Couldn't load feedback: {feedbackError}
              <Button size="sm" variant="outline" className="ml-3" onClick={() => loadAll()}>Retry</Button>
            </div>
          )}
          {!feedbackLoading && !feedbackError && feedback.length === 0 && (
            <div className="text-center py-12 text-muted-foreground">
              <Inbox className="h-6 w-6 mx-auto mb-2 opacity-60" aria-hidden />
              <p className="text-sm">No feedback submitted yet.</p>
              <p className="text-xs mt-1">User reports about wrong reward rates will appear here.</p>
            </div>
          )}
          {feedback.map((f) => (
            <Card key={f.id}>
              <CardHeader>
                <div className="flex items-start justify-between gap-3 flex-wrap">
                  <div className="min-w-0">
                    <CardTitle className="text-base truncate">
                      {f.card_name ?? f.card_id ?? "(unspecified card)"}
                    </CardTitle>
                    <div className="flex flex-wrap gap-2 mt-1.5 text-xs">
                      {f.issue_type && <Badge variant="secondary">{f.issue_type}</Badge>}
                      {f.category && <Badge variant="outline">{f.category}</Badge>}
                      <Badge variant={f.status === 'new' ? 'default' : 'outline'}>{f.status}</Badge>
                      <Badge variant="outline">{formatRelative(f.created_at)}</Badge>
                    </div>
                  </div>
                  {f.source_url && (
                    <a href={f.source_url} target="_blank" rel="noopener noreferrer" className="text-muted-foreground hover:text-foreground" aria-label="Open source link">
                      <ExternalLink className="h-4 w-4" />
                    </a>
                  )}
                </div>
              </CardHeader>
              <CardContent className="space-y-2 text-sm">
                <p className="whitespace-pre-wrap">{f.message}</p>
                {f.email && (
                  <p className="text-xs text-muted-foreground">Reply to: <span className="text-foreground">{f.email}</span></p>
                )}
                <div className="flex gap-2 pt-2">
                  {f.status === 'new' && (
                    <>
                      <Button size="sm" variant="outline" onClick={async () => {
                        await supabase.from("reward_feedback").update({ status: 'reviewed', reviewed_at: new Date().toISOString() }).eq('id', f.id);
                        loadAll();
                      }}>Mark reviewed</Button>
                      <Button size="sm" variant="outline" onClick={async () => {
                        await supabase.from("reward_feedback").update({ status: 'actioned', reviewed_at: new Date().toISOString() }).eq('id', f.id);
                        loadAll();
                      }}>Mark actioned</Button>
                      <Button size="sm" variant="ghost" onClick={async () => {
                        await supabase.from("reward_feedback").update({ status: 'dismissed', reviewed_at: new Date().toISOString() }).eq('id', f.id);
                        loadAll();
                      }}>Dismiss</Button>
                    </>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </TabsContent>

        <TabsContent value="requests" className="space-y-3 mt-4">
          {cardRequests.length === 0 && (
            <div className="text-center py-12 text-muted-foreground">
              <Inbox className="h-6 w-6 mx-auto mb-2 opacity-60" aria-hidden />
              <p className="text-sm">No card requests yet.</p>
              <p className="text-xs mt-1">Submissions from "Can't find your card?" will appear here, newest first.</p>
            </div>
          )}
          {cardRequests.map((req) => (
            <Card key={req.id}>
              <CardHeader>
                <div className="flex items-start justify-between gap-3 flex-wrap">
                  <div className="min-w-0">
                    <CardTitle className="text-base truncate">{req.card_name}</CardTitle>
                    <div className="flex flex-wrap gap-2 mt-1.5 text-xs">
                      <Badge variant="secondary">{req.issuer}</Badge>
                      {req.card_variant && <Badge variant="outline">{req.card_variant}</Badge>}
                      <Badge variant={req.status === 'new' ? 'default' : 'outline'}>{req.status}</Badge>
                      <Badge variant="outline">{formatRelative(req.created_at)}</Badge>
                    </div>
                  </div>
                </div>
              </CardHeader>
              {(req.comments || req.source_url || req.reviewer_note || req.status === 'new') && (
                <CardContent className="space-y-2 text-sm">
                  {req.comments && <p className="whitespace-pre-wrap">{req.comments}</p>}
                  {req.source_url && (
                    <a href={req.source_url} target="_blank" rel="noopener noreferrer" className="text-xs underline break-all">
                      {req.source_url}
                    </a>
                  )}
                  {req.reviewer_note && (
                    <p className="text-xs text-muted-foreground whitespace-pre-wrap">Note: {req.reviewer_note}</p>
                  )}
                  {req.status === 'new' && (
                    <div className="flex gap-2 pt-2 flex-wrap">
                      <Button size="sm" variant="outline" onClick={async () => {
                        await supabase.from("request_card_submissions").update({ status: 'reviewed' }).eq('id', req.id);
                        loadAll();
                      }}>Mark reviewed</Button>
                      <Button size="sm" variant="outline" onClick={async () => {
                        await supabase.from("request_card_submissions").update({ status: 'actioned', reviewed_at: new Date().toISOString() }).eq('id', req.id);
                        loadAll();
                      }}>Mark actioned</Button>
                      <Button size="sm" variant="outline" onClick={async () => {
                        await supabase.from("request_card_submissions").update({ status: 'duplicate', reviewed_at: new Date().toISOString() }).eq('id', req.id);
                        loadAll();
                      }}>Duplicate</Button>
                      <Button size="sm" variant="ghost" onClick={async () => {
                        await supabase.from("request_card_submissions").update({ status: 'dismissed' }).eq('id', req.id);
                        loadAll();
                      }}>Dismiss</Button>
                    </div>
                  )}
                </CardContent>
              )}

            </Card>
          ))}
        </TabsContent>

        <TabsContent value="seo" className="mt-4">
          <SeoStats />
        </TabsContent>
      </Tabs>
    </div>
  );
}
