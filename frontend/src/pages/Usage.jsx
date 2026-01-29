import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

export default function Usage() {
  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Token Usage</CardTitle>
          <CardDescription>Focus on daily usage trends and forecasted limits.</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="rounded-2xl border border-dashed border-slate-200/70 bg-white/60 px-6 py-10 text-center text-sm text-muted">
            Add usage trend charts and per-queue breakdowns here.
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
