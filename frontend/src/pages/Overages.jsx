import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

export default function Overages() {
  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Overages</CardTitle>
          <CardDescription>Track incidents, causes, and affected locations.</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="rounded-2xl border border-dashed border-slate-200/70 bg-white/60 px-6 py-10 text-center text-sm text-muted">
            Add overage timelines, alerts, and notes here.
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
