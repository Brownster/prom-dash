import { NavLink, Outlet } from 'react-router-dom';
import { TrendingUp, Activity, AlertTriangle } from 'lucide-react';

const navItems = [
  { to: '/', label: 'Overview', icon: TrendingUp },
  { to: '/usage', label: 'Usage', icon: Activity },
  { to: '/overages', label: 'Needs Attention', icon: AlertTriangle },
];

export default function DashboardLayout() {
  return (
    <div className="min-h-screen">
      <div className="mx-auto grid min-h-screen max-w-6xl grid-cols-1 gap-6 px-6 py-8 lg:grid-cols-[240px_1fr]">
        <aside className="rounded-3xl border border-white/60 bg-white/70 p-6 shadow-soft backdrop-blur">
          <div className="mb-8">
            <p className="text-xs uppercase tracking-[0.3em] text-muted">Genesys Cloud</p>
            <h1 className="mt-2 text-2xl font-semibold text-ink">Billing View</h1>
            <p className="mt-2 text-sm text-muted">
              A simple view of what is being used and what may cost extra.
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
                <p className="text-xs uppercase tracking-[0.3em] text-muted">Billing overview</p>
                <h2 className="mt-2 text-3xl font-semibold text-ink">Costs at a glance</h2>
                <p className="mt-2 text-sm text-muted">
                  See included amounts, current usage, and items that need a closer look.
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
