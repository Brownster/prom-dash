import { useEffect, useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';
import { AlertCircle, RefreshCw } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';

const numberFormatter = new Intl.NumberFormat(undefined, { notation: 'compact', maximumFractionDigits: 1 });
const preciseNumberFormatter = new Intl.NumberFormat();

function formatNumber(value) {
  return numberFormatter.format(value || 0);
}

function formatPreciseNumber(value) {
  return preciseNumberFormatter.format(Math.round(value || 0));
}

function formatPercent(value) {
  return `${Math.round(value || 0)}%`;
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

function statusClass(status) {
  switch (status) {
    case 'critical':
      return 'bg-red-100 text-red-700';
    case 'warning':
      return 'bg-yellow-100 text-yellow-800';
    default:
      return 'bg-emerald-100 text-emerald-700';
  }
}

function statusLabel(status) {
  switch (status) {
    case 'critical':
      return 'Over included amount';
    case 'warning':
      return 'Getting close';
    default:
      return 'Within plan';
  }
}

export default function Overview() {
  const [tokenData, setTokenData] = useState(null);
  const [overageData, setOverageData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [lastUpdated, setLastUpdated] = useState(null);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      const [tokenRes, overageRes] = await Promise.all([
        fetch('/api/metrics/token-usage'),
        fetch('/api/metrics/overages'),
      ]);

      if (!tokenRes.ok) throw new Error('Could not load billing usage');
      if (!overageRes.ok) throw new Error('Could not load items needing attention');

      setTokenData(await tokenRes.json());
      setOverageData(await overageRes.json());
      setLastUpdated(new Date());

      setError(null);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const locations = tokenData?.locations ?? [];
  const usageOnly = tokenData?.usageOnly ?? [];
  const allItems = [...locations, ...usageOnly];
  const summary = tokenData?.summary ?? {};
  const overview = tokenData?.overview ?? {};
  const incidents = overageData?.incidents ?? [];
  const hasData = locations.length > 0;
  const itemsInUse = allItems.filter((row) => row.usage > 0).length;
  const includedItems = locations.filter((row) => row.limit > 0).length;
  const highestUsage = locations.reduce((highest, row) => Math.max(highest, row.utilization || 0), 0);

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="text-sm text-muted">
          <span className="font-medium text-ink">{formatBillingPeriod(overview)}</span>
          {lastUpdated && <span className="ml-3">Last updated {lastUpdated.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>}
        </div>
        <button
          type="button"
          onClick={fetchDashboardData}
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
              onClick={fetchDashboardData}
              className="mt-3 inline-flex items-center gap-2 rounded-lg border border-red-200 bg-white/70 px-3 py-1.5 text-xs font-medium text-red-900 transition hover:bg-white"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Retry
            </button>
          </AlertDescription>
        </Alert>
      )}

      {loading && (
        <div className="rounded-2xl border border-slate-200/70 bg-white/80 px-6 py-4 text-sm text-muted shadow-soft">
          Loading dashboard...
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted">Billing Items</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-semibold">{summary.activeLocations ?? 0}</div>
            <p className="mt-1 text-xs text-muted">being tracked</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted">Currently Used</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-semibold">{itemsInUse}</div>
            <p className="mt-1 text-xs text-muted">with usage this period</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted">Possible Extra Cost</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-semibold text-red-600">
              {formatMoney(overageData?.estimatedOverageCost, overview.currency)}
            </div>
            <p className="mt-1 text-xs text-muted">{overageData?.activeIncidents ?? 0} items need attention</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted">Usage Only</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-semibold">{usageOnly.length}</div>
            <p className="mt-1 text-xs text-muted">without an included amount</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
          <CardTitle>Usage Against Included Amounts</CardTitle>
          <CardDescription>
            Current usage compared with what is included in the plan for {includedItems} items. Highest usage is {formatPercent(highestUsage)}.
          </CardDescription>
          </CardHeader>
          <CardContent>
            {hasData ? (
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={locations}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="product" />
                  <YAxis />
                  <Tooltip formatter={(value) => formatPreciseNumber(value)} />
                  <Legend />
                  <Bar dataKey="usage" fill="#1d4ed8" name="Used" />
                  <Bar dataKey="limit" fill="#e2e8f0" name="Included" />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <EmptyState message="No billing usage has been returned yet." />
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Items Needing Attention</CardTitle>
            <CardDescription>Billing items currently above their included amount.</CardDescription>
          </CardHeader>
          <CardContent>
            {incidents.length > 0 ? (
              <div className="space-y-3">
                {incidents.map((incident) => (
                  <div
                    key={incident.id || incident.location}
                    className="flex items-center justify-between rounded-xl border border-red-100 bg-red-50/70 px-4 py-3"
                  >
                    <div>
                      <p className="font-medium text-red-950">{incident.product || incident.location}</p>
                      <p className="text-xs text-red-700">Over included amount</p>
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

      <Card>
        <CardHeader>
          <CardTitle>Billing Details</CardTitle>
          <CardDescription>Each item shows what is included, what has been used, and whether it needs attention.</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b text-left text-muted">
                  <th className="py-2 pr-4 font-medium">Billing item</th>
                  <th className="py-2 pr-4 text-right font-medium">Used</th>
                  <th className="py-2 pr-4 text-right font-medium">Included</th>
                  <th className="py-2 pr-4 text-right font-medium">Used %</th>
                  <th className="py-2 text-right font-medium">Status</th>
                </tr>
              </thead>
              <tbody>
                {locations.map((row) => (
                  <tr key={row.id || row.location} className="border-b last:border-0">
                    <td className="py-3 pr-4">{row.product || row.location}</td>
                    <td className="py-3 pr-4 text-right">{formatNumber(row.usage)}</td>
                    <td className="py-3 pr-4 text-right">{formatNumber(row.limit)}</td>
                    <td className="py-3 pr-4 text-right">{formatPercent(row.utilization)}</td>
                    <td className="py-3 text-right">
                      <span className={`inline-flex min-w-24 justify-center rounded-full px-2.5 py-1 text-xs font-medium ${statusClass(row.status)}`}>
                        {statusLabel(row.status)}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {!hasData && <EmptyState message="No billing details available." />}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Usage Only</CardTitle>
          <CardDescription>
            These items have usage but no included amount in the billing feed, so they are kept separate.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {usageOnly.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b text-left text-muted">
                    <th className="py-2 pr-4 font-medium">Billing item</th>
                    <th className="py-2 pr-4 text-right font-medium">Used</th>
                    <th className="py-2 text-right font-medium">Unit</th>
                  </tr>
                </thead>
                <tbody>
                  {usageOnly.map((row) => (
                    <tr key={row.id || `${row.product}-${row.grouping}-${row.unit}`} className="border-b last:border-0">
                      <td className="py-3 pr-4">{row.product || row.location}</td>
                      <td className="py-3 pr-4 text-right">{formatNumber(row.usage)}</td>
                      <td className="py-3 text-right">{row.unit || '-'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <EmptyState message="No usage-only items right now." />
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
