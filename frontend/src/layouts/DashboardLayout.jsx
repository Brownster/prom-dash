import { NavLink, Outlet } from 'react-router-dom';
import { TrendingUp, Activity, AlertTriangle } from 'lucide-react';

const navItems = [
  { to: '/', label: 'Overview', icon: TrendingUp },
  { to: '/usage', label: 'Token Usage', icon: Activity },
  { to: '/overages', label: 'Overages', icon: AlertTriangle },
];

export default function DashboardLayout() {
  return (
    <div className="min-h-screen">
      <div className="mx-auto grid min-h-screen max-w-6xl grid-cols-1 gap-6 px-6 py-8 lg:grid-cols-[240px_1fr]">
        <aside className="rounded-3xl border border-white/60 bg-white/70 p-6 shadow-soft backdrop-blur">
          <div className="mb-8">
            <p className="text-xs uppercase tracking-[0.3em] text-muted">Genesys Cloud</p>
            <h1 className="mt-2 text-2xl font-semibold text-ink">Customer Metrics</h1>
            <p className="mt-2 text-sm text-muted">
              Clear signals for non-technical teams.
            </p>
          </div>
          <nav className="space-y-2">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.to === '/'}
                  className={({ isActive }) =>
                    [
                      'flex items-center gap-3 rounded-2xl px-4 py-3 text-sm font-medium transition',
                      isActive
                        ? 'bg-ink text-white shadow-soft'
                        : 'text-muted hover:bg-white hover:text-ink',
                    ].join(' ')
                  }
                >
                  <Icon className="h-4 w-4" />
                  {item.label}
                </NavLink>
              );
            })}
          </nav>
        </aside>

        <main className="page-enter space-y-8">
          <div className="rounded-3xl border border-white/60 bg-white/70 p-6 shadow-soft backdrop-blur">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="text-xs uppercase tracking-[0.3em] text-muted">Billing Insights</p>
                <h2 className="mt-2 text-3xl font-semibold text-ink">Operational clarity</h2>
                <p className="mt-2 text-sm text-muted">
                  Track usage, limits, and overages with simple context.
                </p>
              </div>
              <div className="rounded-2xl border border-slate-200/70 bg-white px-4 py-3 text-sm text-muted">
                Updated every 5 minutes
              </div>
            </div>
          </div>

          <Outlet />
        </main>
      </div>
    </div>
  );
}
