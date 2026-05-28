import { useEffect, useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { AlertCircle, CheckCircle2, RefreshCw } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';

const numberFormatter = new Intl.NumberFormat();

function formatNumber(value) {
  return numberFormatter.format(Math.round(value || 0));
}

export default function Overages() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchOverages = async () => {
    try {
      setLoading(true);
      const response = await fetch('/api/metrics/overages');
      if (!response.ok) throw new Error('Could not load items needing attention');
      setData(await response.json());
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

  return (
    <div className="space-y-6">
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
            <CardTitle className="text-sm font-medium text-muted">Need Attention</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-semibold text-red-600">
              {loading ? '...' : data?.activeIncidents ?? 0}
            </div>
            <p className="mt-1 text-xs text-muted">may create extra cost</p>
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
                  key={incident.location}
                  className="flex items-center justify-between rounded-xl border border-red-100 bg-red-50/70 px-4 py-3"
                >
                  <div>
                    <p className="font-medium text-red-950">{incident.product || incident.location}</p>
                    <p className="text-xs text-red-700">
                      Used {formatNumber(incident.usage)} of {formatNumber(incident.limit)} included
                    </p>
                  </div>
                  <div className="text-lg font-semibold text-red-700">
                    {formatNumber(incident.value)}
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
