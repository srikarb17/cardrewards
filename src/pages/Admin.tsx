import { useEffect, useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { toast } from "@/hooks/use-toast";
import { allCards } from "@/data/cards";
import { invalidateCardCache } from "@/hooks/useCardOverrides";
import { Loader2, ExternalLink, Check, X, RefreshCw } from "lucide-react";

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

type SupabaseActionError = {
  code?: string;
  message?: string;
  details?: string | null;
  hint?: string | null;
};

type ClearOverrideRpcRow = {
  success: boolean;
  error_message: string | null;
};

const OVERRIDE_TABLE = "public.card_overrides";
const TEST_CARD_ID = "hdfc-swiggy";

function cleanErrorText(value?: string | null) {
  return value?.replace(/\s*Retrying\.?\s*$/i, "").trim() || "—";
}

function formatSupabaseError(action: string, error: SupabaseActionError) {
  return [
    `${action} failed`,
    `table: ${OVERRIDE_TABLE}`,
    `match: card_id = '${TEST_CARD_ID}'`,
    `code: ${error.code ?? "—"}`,
    `message: ${cleanErrorText(error.message)}`,
    `details: ${cleanErrorText(error.details)}`,
    `hint: ${cleanErrorText(error.hint)}`,
  ].join(" | ");
}

function getRpcResult(data: unknown): ClearOverrideRpcRow | null {
  if (Array.isArray(data)) return (data[0] as ClearOverrideRpcRow | undefined) ?? null;
  return (data as ClearOverrideRpcRow | null) ?? null;
}

export default function Admin() {
  const navigate = useNavigate();
  const [authChecked, setAuthChecked] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [reports, setReports] = useState<Report[]>([]);
  const [audit, setAudit] = useState<AuditEntry[]>([]);
  const [scanning, setScanning] = useState(false);
  const [overrideRow, setOverrideRow] = useState<Record<string, unknown> | null>(null);
  const [lastAction, setLastAction] = useState<string>("(none)");
  const [overrideBusy, setOverrideBusy] = useState(false);

  const refreshOverrideRow = useCallback(async () => {
    const { data, error } = await supabase
      .from("card_overrides")
      .select("*")
      .eq("card_id", "hdfc-swiggy")
      .maybeSingle();
    if (error) {
      setLastAction(`Read failed: ${error.message}`);
      return;
    }
    setOverrideRow(data as Record<string, unknown> | null);
  }, []);

  const loadAll = useCallback(async () => {
    const [r, a] = await Promise.all([
      supabase.from("devaluation_reports").select("*").eq("status", "pending").order("created_at", { ascending: false }),
      supabase.from("rate_change_log").select("*").order("applied_at", { ascending: false }).limit(50),
    ]);
    if (r.data) setReports(r.data as Report[]);
    if (a.data) setAudit(a.data as AuditEntry[]);
  }, []);

  const checkAdmin = useCallback(async () => {
    const { data: sessionData } = await supabase.auth.getSession();
    setUserEmail(sessionData.session?.user.email ?? null);
    const { data: ok, error } = await supabase.rpc("is_admin");
    if (error) {
      console.error("is_admin check failed", error);
      toast({ title: "Permission check failed", description: error.message, variant: "destructive" });
    }
    const admin = !!ok;
    setIsAdmin(admin);
    setAuthChecked(true);
    if (admin) {
      loadAll();
      refreshOverrideRow();
    }
  }, [loadAll, refreshOverrideRow]);

  useEffect(() => {
    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!session) { setAuthChecked(true); setIsAdmin(false); navigate("/auth"); return; }
      // defer to avoid deadlock with supabase client
      setTimeout(() => checkAdmin(), 0);
    });
    supabase.auth.getSession().then(({ data }) => {
      if (!data.session) { setAuthChecked(true); navigate("/auth"); return; }
      checkAdmin();
    });
    return () => sub.subscription.unsubscribe();
  }, [navigate, checkAdmin]);

  async function retryCheck() {
    setAuthChecked(false);
    const { data } = await supabase.auth.getSession();
    if (!data.session) { navigate("/auth"); return; }
    await checkAdmin();
  }

  async function runScan() {
    setScanning(true);
    try {
      const { data, error } = await supabase.functions.invoke("scan-devaluations", {
        body: { knownCards: allCards.map((c) => ({ id: c.id, name: c.name })) },
      });
      if (error) throw error;
      if (data?.error) throw new Error(data.error);
      toast({ title: "Scan complete", description: `Inserted ${data?.inserted ?? 0} new reports (${data?.scanned ?? 0} scanned).` });
      await loadAll();
    } catch (e) {
      console.error("Scan failed", e);
      toast({ title: "Scan failed", description: e instanceof Error ? e.message : "Unable to scan right now", variant: "destructive" });
    } finally {
      setScanning(false);
    }
  }

  async function applyReport(rep: Report) {
    if (!rep.card_id) {
      toast({ title: "No card linked", description: "Link this report to a card first (coming soon — for now use the source link to update manually).", variant: "destructive" });
      return;
    }
    const sc = (rep.suggested_changes ?? {}) as Record<string, unknown>;
    const seed = allCards.find((c) => c.id === rep.card_id);
    if (!seed) return;

    const { data: existing } = await supabase.from("card_overrides").select("*").eq("card_id", rep.card_id).maybeSingle();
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
      card_id: rep.card_id,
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
    if (upErr) { toast({ title: "Apply failed", description: upErr.message, variant: "destructive" }); return; }

    await supabase.from("rate_change_log").insert([{
      card_id: rep.card_id,
      changed_fields: { before, after: payload, source: rep.source_url } as never,
      source_report_id: rep.id,
    }]);

    await supabase.from("devaluation_reports").update({ status: "applied", reviewed_at: new Date().toISOString() }).eq("id", rep.id);
    invalidateCardCache();
    toast({ title: "Applied", description: `${seed.name} updated.` });
    await loadAll();
  }

  async function dismissReport(rep: Report) {
    await supabase.from("devaluation_reports").update({ status: "dismissed", reviewed_at: new Date().toISOString() }).eq("id", rep.id);
    toast({ title: "Dismissed" });
    await loadAll();
  }

  async function createTestOverride() {
    setOverrideBusy(true);
    try {
      const { data: sessionData } = await supabase.auth.getSession();
      if (!sessionData.session) {
        const msg = "Not signed in. Please log in as an admin user.";
        setLastAction(msg);
        toast({ title: "Not signed in", description: msg, variant: "destructive" });
        return;
      }
      if (!isAdmin) {
        const msg = "Your account is not an admin. Cannot write overrides.";
        setLastAction(msg);
        toast({ title: "Not admin", description: msg, variant: "destructive" });
        return;
      }
      const seed = allCards.find((c) => c.id === "hdfc-swiggy");
      if (!seed) {
        const msg = "Seed card 'hdfc-swiggy' not found in static data.";
        setLastAction(msg);
        toast({ title: "Seed missing", description: msg, variant: "destructive" });
        return;
      }
      const payload = {
        card_id: "hdfc-swiggy",
        category_rates: { ...seed.categoryRates, online: 1 },
        default_rate: seed.defaultRate,
        cashback_cap: seed.cashbackCap ?? null,
        point_conversion: seed.pointConversion ?? null,
        travel_conversion: seed.travelConversion ?? null,
        excluded_categories: seed.excludedCategories ?? null,
        milestone: (seed.milestone ?? null) as never,
        annual_fee: seed.annualFee,
        warning_note: "TEST OVERRIDE ACTIVE — remove after testing",
        last_verified: new Date().toISOString().slice(0, 10),
        updated_at: new Date().toISOString(),
        updated_by: sessionData.session.user.id,
      };
      const { error } = await supabase
        .from("card_overrides")
        .upsert([payload], { onConflict: "card_id" });
      if (error) {
        const isRls = /row-level security|permission|denied/i.test(error.message);
        const msg = isRls
          ? `RLS denied: ${error.message}. Verify admin role in user_roles.`
          : `Database write failed: ${error.message}`;
        setLastAction(msg);
        toast({ title: "Failed", description: msg, variant: "destructive" });
        return;
      }
      try {
        await invalidateCardCache();
      } catch (e) {
        const msg = `Cache refresh failed: ${e instanceof Error ? e.message : "unknown"}`;
        setLastAction(msg);
        toast({ title: "Cache warning", description: msg, variant: "destructive" });
      }
      await refreshOverrideRow();
      setLastAction("Created override: online=1%, warning_note set.");
      toast({ title: "Test override saved", description: "Go to calculator and test ₹10,000 online spend." });
    } finally {
      setOverrideBusy(false);
    }
  }

  async function removeTestOverride() {
    setOverrideBusy(true);
    try {
      const { data: sessionData } = await supabase.auth.getSession();
      if (!sessionData.session) {
        const msg = "Not signed in.";
        setLastAction(msg);
        toast({ title: "Not signed in", description: msg, variant: "destructive" });
        return;
      }
      if (!isAdmin) {
        const msg = "Your account is not an admin.";
        setLastAction(msg);
        toast({ title: "Not admin", description: msg, variant: "destructive" });
        return;
      }
      const { error: deleteError } = await supabase
        .from("card_overrides")
        .delete()
        .eq("card_id", TEST_CARD_ID);

      let removalMode = "deleted";
      if (deleteError) {
        console.error("Delete test override failed", deleteError);
        const clearPayload = {
          category_rates: null,
          warning_note: null,
          updated_at: new Date().toISOString(),
        };
        const { error: clearError } = await supabase
          .from("card_overrides")
          .update(clearPayload)
          .eq("card_id", TEST_CARD_ID);

        if (clearError) {
          console.error("Clear test override failed", { deleteError, clearError });
          const { data: rpcData, error: rpcError } = await (supabase.rpc as unknown as (fn: string) => Promise<{ data: unknown; error: SupabaseActionError | null }>)
            ("clear_test_override_hdfc_swiggy");
          const rpcResult = getRpcResult(rpcData);
          if (rpcError || !rpcResult?.success) {
            const msg = [
              formatSupabaseError("Delete", deleteError),
              formatSupabaseError("Clear fallback", clearError),
              rpcError
                ? formatSupabaseError("Emergency RPC", rpcError)
                : `Emergency RPC failed | function: clear_test_override_hdfc_swiggy | message: ${rpcResult?.error_message ?? "No response"}`,
            ].join("\n");
            setLastAction(msg);
            toast({ title: "Failed", description: msg, variant: "destructive" });
            return;
          }
          removalMode = `cleared by emergency RPC (${rpcResult.error_message ?? "success"})`;
        } else {
          removalMode = "cleared after delete fallback";
        }
      }
      try {
        await invalidateCardCache();
      } catch (e) {
        const msg = `Cache refresh failed: ${e instanceof Error ? e.message : "unknown"}`;
        setLastAction(msg);
        toast({ title: "Cache warning", description: msg, variant: "destructive" });
      }
      await refreshOverrideRow();
      const success = `Test override removed. HDFC Swiggy should be back to 5% online cashback. (${removalMode})`;
      setLastAction(success);
      toast({ title: "Test override removed", description: "HDFC Swiggy should be back to 5% online cashback." });
    } finally {
      setOverrideBusy(false);
    }
  }

  async function forceClearTestOverride() {
    setOverrideBusy(true);
    try {
      const { data: sessionData } = await supabase.auth.getSession();
      if (!sessionData.session) {
        const msg = "Not signed in.";
        setLastAction(msg);
        toast({ title: "Not signed in", description: msg, variant: "destructive" });
        return;
      }
      if (!isAdmin) {
        const msg = "Your account is not an admin.";
        setLastAction(msg);
        toast({ title: "Not admin", description: msg, variant: "destructive" });
        return;
      }

      const { data, error } = await (supabase.rpc as unknown as (fn: string) => Promise<{ data: unknown; error: SupabaseActionError | null }>)
        ("clear_test_override_hdfc_swiggy");
      const result = getRpcResult(data);
      if (error || !result?.success) {
        const msg = error
          ? formatSupabaseError("Emergency RPC", error)
          : `Emergency RPC failed | function: clear_test_override_hdfc_swiggy | message: ${result?.error_message ?? "No response"}`;
        setLastAction(msg);
        toast({ title: "Force clear failed", description: msg, variant: "destructive" });
        return;
      }

      await invalidateCardCache();
      await refreshOverrideRow();
      const success = `Test override removed. HDFC Swiggy should be back to 5% online cashback. (${result.error_message ?? "RPC success"})`;
      setLastAction(success);
      toast({ title: "Test override removed", description: "HDFC Swiggy should be back to 5% online cashback." });
    } finally {
      setOverrideBusy(false);
    }
  }


  if (!authChecked) return <div className="p-12 text-center"><Loader2 className="animate-spin inline" /></div>;
  if (!isAdmin) return (
    <div className="min-h-screen flex items-center justify-center p-8 text-center">
      <div className="space-y-4">
        <h1 className="font-serif text-3xl mb-2">Not authorised</h1>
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
      <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
        <h1 className="font-serif text-3xl md:text-4xl">Devaluation Inbox</h1>
        <div className="flex gap-2 flex-wrap">
          <Button onClick={runScan} disabled={scanning} variant="default">
            {scanning ? <Loader2 className="animate-spin h-4 w-4" /> : <RefreshCw className="h-4 w-4" />}
            Scan now
          </Button>
          <Button variant="outline" onClick={() => supabase.auth.signOut().then(() => navigate("/auth"))}>Sign out</Button>
        </div>
      </div>

      <Card className="mb-6 border-dashed">
        <CardHeader>
          <CardTitle className="text-lg">Override Test</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm text-muted-foreground">
            Temporary tool to verify overrides flow into the live calculator. Forces HDFC Swiggy online cashback to 1% (seed is 5%).
          </p>
          <div className="flex flex-wrap gap-2">
            <Button size="sm" onClick={createTestOverride} disabled={overrideBusy}>
              {overrideBusy && <Loader2 className="h-3 w-3 animate-spin mr-1" />}
              Create Test Override for HDFC Swiggy
            </Button>
            <Button size="sm" variant="outline" onClick={removeTestOverride} disabled={overrideBusy}>
              Remove Test Override
            </Button>
            <Button size="sm" variant="secondary" onClick={forceClearTestOverride} disabled={overrideBusy}>
              Force Clear Test Override
            </Button>
            <Button size="sm" variant="ghost" onClick={refreshOverrideRow}>
              Refresh
            </Button>
          </div>

          <div className="rounded-md border bg-muted/30 p-3 text-xs space-y-1">
            <div><strong>Signed-in:</strong> {userEmail ?? "—"}</div>
            <div><strong>isAdmin:</strong> {String(isAdmin)}</div>
            <div><strong>Last action:</strong> {lastAction}</div>
          </div>

          <div>
            <div className="text-xs font-medium mb-1">Current hdfc-swiggy override row:</div>
            <pre className="text-xs bg-muted p-2 rounded overflow-auto max-h-60">
              {overrideRow ? JSON.stringify(overrideRow, null, 2) : "(no override row — using seed values)"}
            </pre>
          </div>
        </CardContent>
      </Card>

      <Tabs defaultValue="pending">
        <TabsList>
          <TabsTrigger value="pending">Pending ({reports.length})</TabsTrigger>
          <TabsTrigger value="audit">Audit log ({audit.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="pending" className="space-y-4 mt-4">
          {reports.length === 0 && (
            <p className="text-muted-foreground text-center py-12">No pending reports. Click "Scan now" to fetch the latest devaluation news.</p>
          )}
          {reports.map((rep) => {
            const linkedCard = rep.card_id ? allCards.find((c) => c.id === rep.card_id) : null;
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
                      </div>
                    </div>
                    <a href={rep.source_url} target="_blank" rel="noreferrer" className="text-muted-foreground hover:text-foreground">
                      <ExternalLink className="h-4 w-4" />
                    </a>
                  </div>
                </CardHeader>
                <CardContent className="space-y-3">
                  <p className="text-sm">{rep.summary}</p>
                  <div className="text-xs text-muted-foreground">
                    Card: {linkedCard ? <strong>{linkedCard.name}</strong> : <span className="text-destructive">unmatched ({rep.card_name_raw ?? "—"})</span>}
                  </div>
                  {rep.suggested_changes && (
                    <pre className="text-xs bg-muted p-2 rounded overflow-auto max-h-40">{JSON.stringify(rep.suggested_changes, null, 2)}</pre>
                  )}
                  <div className="flex gap-2 pt-2">
                    <Button size="sm" onClick={() => applyReport(rep)} disabled={!rep.card_id}>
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
          {audit.map((a) => (
            <Card key={a.id}>
              <CardContent className="py-3">
                <div className="flex justify-between text-sm">
                  <strong>{a.card_id}</strong>
                  <span className="text-muted-foreground">{new Date(a.applied_at).toLocaleString()}</span>
                </div>
                <pre className="text-xs bg-muted mt-2 p-2 rounded overflow-auto max-h-40">{JSON.stringify(a.changed_fields, null, 2)}</pre>
              </CardContent>
            </Card>
          ))}
        </TabsContent>
      </Tabs>
    </div>
  );
}
