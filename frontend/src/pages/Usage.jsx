import { useEffect, useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AlertCircle, RefreshCw } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';

const numberFormatter = new Intl.NumberFormat(undefined, { notation: 'compact', maximumFractionDigits: 1 });

function formatNumber(value) {
  return numberFormatter.format(value || 0);
}

function formatPercent(value) {
  return `${Math.round(value || 0)}%`;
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
      return 'Over included';
    case 'warning':
      return 'Getting close';
    default:
      return 'Within plan';
  }
}

function formatBillingPeriod(overview) {
  if (!overview?.billingPeriodStartDate || !overview?.billingPeriodEndDate) return 'Current billing period';
  const start = new Date(overview.billingPeriodStartDate.replace(' ', 'T'));
  const end = new Date(overview.billingPeriodEndDate.replace(' ', 'T'));
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return 'Current billing period';
  const formatter = new Intl.DateTimeFormat(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
  return `${formatter.format(start)} - ${formatter.format(end)}`;
}

export default function Usage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [lastUpdated, setLastUpdated] = useState(null);

  const fetchUsage = async () => {
    try {
      setLoading(true);
      const response = await fetch('/api/metrics/token-usage');
      if (!response.ok) throw new Error('Could not load billing usage');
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
    fetchUsage();
  }, []);

  const locations = data?.locations ?? [];
  const usageOnly = data?.usageOnly ?? [];
  const allItems = [...locations, ...usageOnly];
  const sortedLocations = [...locations].sort((a, b) => b.utilization - a.utilization);
  const summary = data?.summary ?? {};
  const overview = data?.overview ?? {};
  const itemsInUse = allItems.filter((row) => row.usage > 0).length;
  const includedItems = locations.filter((row) => row.limit > 0).length;
  const highestUsage = locations.reduce((highest, row) => Math.max(highest, row.utilization || 0), 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="text-sm text-muted">
          <span className="font-medium text-ink">{formatBillingPeriod(overview)}</span>
          {lastUpdated && <span className="ml-3">Last updated {lastUpdated.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>}
        </div>
        <button
          type="button"
          onClick={fetchUsage}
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
              onClick={fetchUsage}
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
            <CardTitle className="text-sm font-medium text-muted">Billing Items</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-semibold">
              {loading ? '...' : summary.activeLocations ?? 0}
            </div>
            <p className="mt-1 text-xs text-muted">being tracked</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted">Currently Used</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-semibold">
              {loading ? '...' : itemsInUse}
            </div>
            <p className="mt-1 text-xs text-muted">with usage this period</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted">Usage Only</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-semibold">
              {loading ? '...' : usageOnly.length}
            </div>
            <p className="mt-1 text-xs text-muted">without an included amount</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Usage</CardTitle>
          <CardDescription>
            Billing items ranked by how much of the included amount has been used. {includedItems} items have an included amount. Highest usage is {formatPercent(highestUsage)}.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <EmptyState message="Loading usage..." />
          ) : sortedLocations.length > 0 ? (
            <ResponsiveContainer width="100%" height={320}>
              <BarChart data={sortedLocations} layout="vertical" margin={{ left: 24 }}>
                <CartesianGrid strokeDasharray="3 3" horizontal={false} />
                <XAxis type="number" tickFormatter={formatPercent} />
                <YAxis type="category" dataKey="product" width={150} />
                <Tooltip formatter={(value) => formatPercent(value)} />
                <Bar dataKey="utilization" name="Used" fill="#2563eb" radius={[0, 6, 6, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <EmptyState message="No billing usage has been returned yet." />
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Usage Only</CardTitle>
          <CardDescription>
            These items have usage but no included amount in the billing feed, so they are not treated as overages.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {usageOnly.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b text-left text-muted">
                    <th className="pb-3 pr-4 font-medium">Billing item</th>
                    <th className="pb-3 pr-4 text-right font-medium">Usage</th>
                    <th className="pb-3 text-right font-medium">Unit</th>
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

      <Card>
        <CardHeader>
          <CardTitle>Billing Breakdown</CardTitle>
          <CardDescription>Simple view of each billing item and its current position.</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b text-left text-muted">
                  <th className="pb-3 pr-4 font-medium">Billing item</th>
                  <th className="pb-3 pr-4 text-right font-medium">Usage</th>
                  <th className="pb-3 pr-4 text-right font-medium">Included</th>
                  <th className="pb-3 pr-4 text-right font-medium">Used %</th>
                  <th className="pb-3 text-right font-medium">Status</th>
                </tr>
              </thead>
              <tbody>
                {sortedLocations.map((row) => (
                  <tr key={row.id || row.location} className="border-b last:border-0">
                    <td className="py-3 pr-4">{row.product || row.location}</td>
                    <td className="py-3 pr-4 text-right">{formatNumber(row.usage)}</td>
                    <td className="py-3 pr-4 text-right">{formatNumber(row.limit)}</td>
                    <td className="py-3 pr-4 text-right">{formatPercent(row.utilization)}</td>
                    <td className="py-3 text-right">
                      <span
                        className={`inline-flex min-w-20 justify-center rounded-full px-2.5 py-1 text-xs font-medium ${statusClass(
                          row.status
                        )}`}
                      >
                        {statusLabel(row.status)}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {!loading && sortedLocations.length === 0 && (
            <EmptyState message="No billing details available." />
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
