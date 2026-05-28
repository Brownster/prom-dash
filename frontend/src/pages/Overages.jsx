import { useEffect, useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { AlertCircle, CheckCircle2, RefreshCw } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';

const numberFormatter = new Intl.NumberFormat(undefined, { notation: 'compact', maximumFractionDigits: 1 });

function formatNumber(value) {
  return numberFormatter.format(value || 0);
}

function formatMoney(value, currency = 'EUR') {
  return new Intl.NumberFormat(undefined, {
    style: 'currency',
    currency: currency || 'EUR',
    maximumFractionDigits: 0,
  }).format(value || 0);
}

function formatBillingPeriod(overview) {
  if (!overview?.billingPeriodStartDate || !overview?.billingPeriodEndDate) return 'Current billing period';
  const start = new Date(overview.billingPeriodStartDate.replace(' ', 'T'));
  const end = new Date(overview.billingPeriodEndDate.replace(' ', 'T'));
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return 'Current billing period';
  const formatter = new Intl.DateTimeFormat(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
  return `${formatter.format(start)} - ${formatter.format(end)}`;
}

export default function Overages() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [lastUpdated, setLastUpdated] = useState(null);

  const fetchOverages = async () => {
    try {
      setLoading(true);
      const response = await fetch('/api/metrics/overages');
      if (!response.ok) throw new Error('Could not load items needing attention');
      setData(await response.json());
      setLastUpdated(new Date());
      setError(null);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOverages();
  }, []);

  const incidents = data?.incidents ?? [];
  const overview = data?.overview ?? {};

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="text-sm text-muted">
          <span className="font-medium text-ink">{formatBillingPeriod(overview)}</span>
          {lastUpdated && <span className="ml-3">Last updated {lastUpdated.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>}
        </div>
        <button
          type="button"
          onClick={fetchOverages}
          className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-ink transition hover:bg-slate-50"
        >
          <RefreshCw className="h-4 w-4" />
          Refresh
        </button>
      </div>

      {error && (
        <Alert variant="destructive" className="flex items-start gap-3">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <AlertDescription>
            <p>{error}</p>
            <button
              type="button"
              onClick={fetchOverages}
              className="mt-3 inline-flex items-center gap-2 rounded-lg border border-red-200 bg-white/70 px-3 py-1.5 text-xs font-medium text-red-900 transition hover:bg-white"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Retry
            </button>
          </AlertDescription>
        </Alert>
      )}

      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted">Possible Extra Cost</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-semibold text-red-600">
              {loading ? '...' : formatMoney(data?.estimatedOverageCost, overview.currency)}
            </div>
            <p className="mt-1 text-xs text-muted">this billing period</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted">Billing Items</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-semibold">{loading ? '...' : incidents.length}</div>
            <p className="mt-1 text-xs text-muted">above included amount</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted">Status</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2 text-2xl font-semibold">
              {!loading && incidents.length === 0 && <CheckCircle2 className="h-6 w-6 text-emerald-600" />}
              {loading ? '...' : incidents.length > 0 ? 'Check' : 'Clear'}
            </div>
            <p className="mt-1 text-xs text-muted">right now</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Items Needing Attention</CardTitle>
          <CardDescription>These billing items are currently over their included amount.</CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <EmptyState message="Loading billing usage..." />
          ) : incidents.length > 0 ? (
            <div className="space-y-3">
              {incidents.map((incident) => (
                <div
                  key={incident.id || incident.location}
                  className="flex items-center justify-between rounded-xl border border-red-100 bg-red-50/70 px-4 py-3"
                >
                  <div>
                    <p className="font-medium text-red-950">{incident.product || incident.location}</p>
                    <p className="text-xs text-red-700">
                      Used {formatNumber(incident.usage)} of {formatNumber(incident.limit)} included
                    </p>
                  </div>
                  <div className="text-right text-lg font-semibold text-red-700">
                    <div>{formatMoney(incident.estimatedOverageCost, overview.currency)}</div>
                    <div className="text-xs font-medium text-red-600">{formatNumber(incident.value)} over</div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <EmptyState message="Everything is currently within the included amounts." />
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function EmptyState({ message }) {
  return (
    <div className="rounded-2xl border border-dashed border-slate-200/70 bg-white/60 px-6 py-10 text-center text-sm text-muted">
      {message}
    </div>
  );
}
