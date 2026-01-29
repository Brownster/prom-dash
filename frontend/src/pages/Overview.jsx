import { useEffect, useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';
import { AlertCircle } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';

export default function Overview() {
  const [tokenData, setTokenData] = useState(null);
  const [overageData, setOverageData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      
      // Fetch token usage data
      const tokenRes = await fetch('/api/metrics/token-usage');
      if (!tokenRes.ok) throw new Error('Failed to fetch token usage');
      const tokenJson = await tokenRes.json();
      setTokenData(tokenJson);

      // Fetch overage data
      const overageRes = await fetch('/api/metrics/overages');
      if (!overageRes.ok) throw new Error('Failed to fetch overages');
      const overageJson = await overageRes.json();
      setOverageData(overageJson);

      setError(null);
    } catch (err) {
      setError(err.message);
      console.error('Dashboard fetch error:', err);
    } finally {
      setLoading(false);
    }
  };

  // Placeholder data - replace with real data from API
  const placeholderTokenUsage = [
    { location: 'North America', usage: 45000, limit: 50000 },
    { location: 'Europe', usage: 32000, limit: 40000 },
    { location: 'Asia Pacific', usage: 28000, limit: 35000 },
    { location: 'South America', usage: 15000, limit: 20000 },
  ];

  const placeholderOverages = [
    { date: 'Jan 1', overages: 2 },
    { date: 'Jan 2', overages: 1 },
    { date: 'Jan 3', overages: 3 },
    { date: 'Jan 4', overages: 0 },
    { date: 'Jan 5', overages: 2 },
    { date: 'Jan 6', overages: 4 },
    { date: 'Jan 7', overages: 1 },
  ];

  return (
    <div className="space-y-8">
      {error && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>{error}</AlertDescription>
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
            <CardTitle className="text-sm font-medium text-muted">Total Usage</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-semibold">120K</div>
            <p className="mt-1 text-xs text-muted">of 145K tokens</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted">Active Locations</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-semibold">4</div>
            <p className="mt-1 text-xs text-muted">regions monitored</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted">Overages (7d)</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-semibold text-red-600">13</div>
            <p className="mt-1 text-xs text-muted">incidents detected</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted">Capacity Used</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-semibold">83%</div>
            <p className="mt-1 text-xs text-muted">overall utilization</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Token Usage by Location</CardTitle>
            <CardDescription>Current usage vs. allocated limit</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={placeholderTokenUsage}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="location" />
                <YAxis />
                <Tooltip />
                <Legend />
                <Bar dataKey="usage" fill="#1d4ed8" name="Usage" />
                <Bar dataKey="limit" fill="#e2e8f0" name="Limit" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Overage Incidents (7 days)</CardTitle>
            <CardDescription>Locations exceeding allocated tokens</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={placeholderOverages}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="date" />
                <YAxis />
                <Tooltip />
                <Line
                  type="monotone"
                  dataKey="overages"
                  stroke="#ef4444"
                  strokeWidth={2}
                  dot={{ fill: '#ef4444' }}
                />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Location Details</CardTitle>
          <CardDescription>Detailed metrics for each monitored location</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b text-left text-muted">
                  <th className="py-2 pr-4 font-medium">Location</th>
                  <th className="py-2 pr-4 text-right font-medium">Current Usage</th>
                  <th className="py-2 pr-4 text-right font-medium">Limit</th>
                  <th className="py-2 pr-4 text-right font-medium">Utilization</th>
                  <th className="py-2 text-right font-medium">Status</th>
                </tr>
              </thead>
              <tbody>
                {placeholderTokenUsage.map((row) => {
                  const utilization = Math.round((row.usage / row.limit) * 100);
                  const status = utilization > 90 ? 'Critical' : utilization > 75 ? 'Warning' : 'Healthy';
                  const statusColor =
                    status === 'Critical'
                      ? 'text-red-600'
                      : status === 'Warning'
                      ? 'text-yellow-600'
                      : 'text-emerald-600';
                  return (
                    <tr key={row.location} className="border-b last:border-0">
                      <td className="py-3 pr-4">{row.location}</td>
                      <td className="py-3 pr-4 text-right">{row.usage.toLocaleString()}</td>
                      <td className="py-3 pr-4 text-right">{row.limit.toLocaleString()}</td>
                      <td className="py-3 pr-4 text-right">{utilization}%</td>
                      <td className={`py-3 text-right font-medium ${statusColor}`}>{status}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
