import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Loader2, RefreshCw, ExternalLink, AlertCircle } from "lucide-react";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
  Legend,
} from "recharts";

interface SaRow {
  keys: string[];
  clicks: number;
  impressions: number;
  ctr: number;
  position: number;
}
interface Sitemap {
  path: string;
  lastSubmitted?: string;
  lastDownloaded?: string;
  isPending?: boolean;
  warnings?: string;
  errors?: string;
  contents?: { type: string; submitted: string; indexed: string }[];
}
interface GscData {
  range?: { startDate: string; endDate: string };
  byDate?: { rows?: SaRow[] };
  byQuery?: { rows?: SaRow[] };
  byPage?: { rows?: SaRow[] };
  sitemaps?: { sitemap?: Sitemap[] };
}

function sum(rows: SaRow[] | undefined, key: "clicks" | "impressions") {
  return (rows ?? []).reduce((a, r) => a + (r[key] ?? 0), 0);
}

export default function SeoStats() {
  const [data, setData] = useState<GscData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const accessToken = sessionData.session?.access_token;
      if (!accessToken) throw new Error("Please sign in again to load Search Console data.");

      const { data: res, error: err } = await supabase.functions.invoke("gsc-stats", {
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      if (err) {
        const rawBody = (await (err as { context?: Response }).context?.clone().text().catch(() => "")) ?? "";
        let message = err.message;
        try {
          const parsed = JSON.parse(rawBody);
          if (parsed?.error) message = parsed.error;
        } catch {
          if (rawBody) message = rawBody;
        }
        throw new Error(message);
      }
      if (res?.error) throw new Error(res.error);
      setData(res as GscData);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const dateRows = data?.byDate?.rows ?? [];
  const chartData = dateRows.map((r) => ({
    date: r.keys[0]?.slice(5) ?? "",
    clicks: r.clicks,
    impressions: r.impressions,
    position: Number(r.position?.toFixed(1) ?? 0),
  }));
  const totalClicks = sum(dateRows, "clicks");
  const totalImpr = sum(dateRows, "impressions");
  const avgCtr = totalImpr ? ((totalClicks / totalImpr) * 100).toFixed(2) : "0.00";
  const avgPos =
    dateRows.length
      ? (dateRows.reduce((a, r) => a + r.position * r.impressions, 0) / (totalImpr || 1)).toFixed(1)
      : "—";

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="font-display text-xl">Search Console</h3>
          <p className="text-xs text-muted-foreground">
            {data?.range
              ? `${data.range.startDate} → ${data.range.endDate} (28d, ~2d Google lag)`
              : "Loading…"}
          </p>
        </div>
        <Button size="sm" variant="outline" onClick={load} disabled={loading} className="gap-2">
          {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />}
          Refresh
        </Button>
      </div>

      {error && (
        <div className="flex items-start gap-3 p-4 border border-destructive/30 bg-destructive/5 rounded text-sm">
          <AlertCircle className="w-4 h-4 text-destructive shrink-0 mt-0.5" />
          <div className="space-y-1">
            <div className="font-medium">Couldn't load Search Console data</div>
            <div className="text-xs text-muted-foreground break-all">{error}</div>
          </div>
        </div>
      )}

      {loading && !data && (
        <div className="flex justify-center py-16">
          <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
        </div>
      )}

      {data && (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <Stat label="Clicks (28d)" value={totalClicks.toLocaleString()} />
            <Stat label="Impressions (28d)" value={totalImpr.toLocaleString()} />
            <Stat label="Avg CTR" value={`${avgCtr}%`} />
            <Stat label="Avg position" value={avgPos} />
          </div>

          <Card>
            <CardHeader>
              <CardTitle className="text-sm font-medium">Clicks & impressions</CardTitle>
            </CardHeader>
            <CardContent>
              {chartData.length === 0 ? (
                <p className="text-sm text-muted-foreground py-8 text-center">
                  No traffic yet. Google typically starts reporting 3–7 days after verification.
                </p>
              ) : (
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={chartData} margin={{ top: 5, right: 10, bottom: 0, left: -10 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                      <XAxis dataKey="date" stroke="hsl(var(--muted-foreground))" fontSize={11} />
                      <YAxis yAxisId="left" stroke="hsl(var(--muted-foreground))" fontSize={11} />
                      <YAxis yAxisId="right" orientation="right" stroke="hsl(var(--muted-foreground))" fontSize={11} />
                      <Tooltip
                        contentStyle={{
                          background: "hsl(var(--card))",
                          border: "1px solid hsl(var(--border))",
                          fontSize: 12,
                        }}
                      />
                      <Legend wrapperStyle={{ fontSize: 11 }} />
                      <Line yAxisId="left" type="monotone" dataKey="clicks" stroke="hsl(var(--primary))" strokeWidth={2} dot={false} />
                      <Line yAxisId="right" type="monotone" dataKey="impressions" stroke="hsl(var(--reward))" strokeWidth={2} dot={false} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              )}
            </CardContent>
          </Card>

          <div className="grid lg:grid-cols-2 gap-4">
            <TopList title="Top queries" rows={data.byQuery?.rows} keyLabel="Query" />
            <TopList title="Top pages" rows={data.byPage?.rows} keyLabel="Page" isUrl />
          </div>

          <Card>
            <CardHeader>
              <CardTitle className="text-sm font-medium">Sitemaps</CardTitle>
            </CardHeader>
            <CardContent>
              {!data.sitemaps?.sitemap?.length ? (
                <p className="text-sm text-muted-foreground">No sitemaps submitted.</p>
              ) : (
                <div className="space-y-2">
                  {data.sitemaps.sitemap.map((s) => {
                    const submitted = s.contents?.[0]?.submitted ?? "—";
                    const indexed = s.contents?.[0]?.indexed ?? "—";
                    const hasErr = Number(s.errors ?? 0) > 0;
                    return (
                      <div key={s.path} className="flex items-center justify-between gap-3 text-xs border border-border rounded p-3">
                        <div className="min-w-0">
                          <a href={s.path} target="_blank" rel="noopener noreferrer" className="font-mono truncate block hover:underline">
                            {s.path.replace(/^https?:\/\//, "")}
                          </a>
                          <div className="text-muted-foreground mt-1">
                            Submitted {submitted} URLs · indexed {indexed} ·{" "}
                            {s.lastDownloaded ? `last fetched ${new Date(s.lastDownloaded).toLocaleDateString()}` : "not yet fetched"}
                          </div>
                        </div>
                        <Badge variant={hasErr ? "destructive" : s.isPending ? "outline" : "secondary"}>
                          {hasErr ? `${s.errors} errors` : s.isPending ? "Pending" : "OK"}
                        </Badge>
                      </div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-border bg-card px-4 py-3">
      <div className="text-[10px] uppercase tracking-wider text-muted-foreground">{label}</div>
      <div className="font-display text-2xl leading-tight mt-1">{value}</div>
    </div>
  );
}

function TopList({ title, rows, keyLabel, isUrl }: { title: string; rows?: SaRow[]; keyLabel: string; isUrl?: boolean }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-sm font-medium">{title}</CardTitle>
      </CardHeader>
      <CardContent>
        {!rows?.length ? (
          <p className="text-sm text-muted-foreground">No data yet.</p>
        ) : (
          <div className="space-y-1.5">
            <div className="grid grid-cols-[1fr_auto_auto_auto] gap-3 text-[10px] uppercase tracking-wider text-muted-foreground pb-1 border-b border-border">
              <span>{keyLabel}</span>
              <span className="text-right">Clicks</span>
              <span className="text-right">Impr.</span>
              <span className="text-right">Pos.</span>
            </div>
            {rows.map((r, idx) => {
              const k = r.keys[0] ?? "";
              return (
                <div key={k || idx} className="grid grid-cols-[1fr_auto_auto_auto] gap-3 text-xs items-center py-1">

                  {isUrl ? (
                    <a href={k} target="_blank" rel="noopener noreferrer" className="truncate hover:underline flex items-center gap-1">
                      {k.replace(/^https?:\/\/(www\.)?/, "")}
                      <ExternalLink className="w-3 h-3 shrink-0 opacity-60" />
                    </a>
                  ) : (
                    <span className="truncate">{k}</span>
                  )}
                  <span className="text-right tabular-nums">{r.clicks}</span>
                  <span className="text-right tabular-nums text-muted-foreground">{r.impressions}</span>
                  <span className="text-right tabular-nums text-muted-foreground">{r.position?.toFixed(1)}</span>
                </div>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
