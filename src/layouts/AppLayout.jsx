import React, { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  CalendarCheck,
  CalendarClock,
  CheckSquare,
  ClipboardList,
  Compass,
  FolderCog,
  History,
  LayoutDashboard,
  Menu,
  PackageCheck,
  Search,
  Shirt,
  Sparkles,
  UserCheck,
  Wrench,
  X,
} from 'lucide-react';
import { GuidedTour, shouldAutoStartTour } from '../components/GuidedTour';
import { ToastContainer } from '../components/ui/ToastContainer';
import { useVestia } from '../context/VestiaContext';
import { DEMO_PROFILES } from '../domain/constants';

const NAV_GROUPS = [
  {
    label: 'Operación diaria',
    items: [
      { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
      { to: '/buscador', label: 'Buscador rápido', icon: Search },
    ],
  },
  {
    label: 'Catálogo y stock',
    items: [
      { to: '/inventario', label: 'Vestuarios y unidades', icon: Shirt },
      { to: '/categorias', label: 'Categorías y ajustes', icon: FolderCog },
    ],
  },
  {
    label: 'Ciclo de alquiler',
    items: [
      { to: '/reservas', label: 'Reservas', icon: CalendarClock },
      { to: '/alquileres', label: 'Alquileres y devoluciones', icon: PackageCheck },
    ],
  },
  {
    label: 'Control',
    items: [
      { to: '/historial', label: 'Historial de movimientos', icon: History },
    ],
  },
];

export function AppLayout() {
  const { activeProfile, setActiveProfileId, units, rentals, laundry, repairs } = useVestia();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [globalQuery, setGlobalQuery] = useState('');
  const [tourOpen, setTourOpen] = useState(() => shouldAutoStartTour());
  const navigate = useNavigate();

  const handleGlobalSearch = (e) => {
    e.preventDefault();
    const q = globalQuery.trim();
    navigate(q ? `/buscador?q=${encodeURIComponent(q)}` : '/buscador');
    setMobileNavOpen(false);
  };

  const pendingReturnsCount = rentals.filter((r) => r.status === 'active' || r.status === 'partial_return').length;
  const openLaundryCount = laundry.filter((l) => l.status !== 'completed').length;
  const openRepairsCount = repairs.filter((r) => r.status !== 'completed').length;

  const getBadgeCount = (to) => {
    if (to === '/devoluciones') return pendingReturnsCount;
    if (to === '/lavanderia') return openLaundryCount;
    if (to === '/reparaciones') return openRepairsCount;
    return 0;
  };

  const sidebarContent = (
    <div className="flex h-full flex-col bg-white border-r border-slate-200">
      <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-600 text-white shadow-sm">
            <ClipboardList className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-sm font-bold leading-tight text-slate-900">
              Gestión de vestuario
            </h1>
            <p className="text-[11px] font-medium text-slate-500">
              Inventario y alquileres
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setMobileNavOpen(false)}
          className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 lg:hidden"
          aria-label="Cerrar menú"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <nav className="flex-1 space-y-5 overflow-y-auto px-3 py-4">
        {NAV_GROUPS.map((group) => (
          <div key={group.label}>
            <p className="mb-1.5 px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              {group.label}
            </p>
            <div className="space-y-0.5">
              {group.items.map((item) => {
                const Icon = item.icon;
                const badge = getBadgeCount(item.to);
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    onClick={() => setMobileNavOpen(false)}
                    className={({ isActive }) =>
                      `flex items-center justify-between rounded-lg px-3 py-2 text-sm font-medium transition ${
                        isActive
                          ? 'bg-indigo-50 text-indigo-700'
                          : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                      }`
                    }
                  >
                    <span className="flex items-center gap-2.5">
                      <Icon className="h-4 w-4 shrink-0" />
                      <span>{item.label}</span>
                    </span>
                    {badge > 0 && (
                      <span className="rounded-full bg-slate-200/80 px-2 py-0.5 text-[11px] font-semibold text-slate-700">
                        {badge}
                      </span>
                    )}
                  </NavLink>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      <div className="border-t border-slate-200 bg-slate-50/70 p-3.5">
        <div className="rounded-lg border border-amber-200 bg-amber-50/80 px-3 py-2 text-xs text-amber-900">
          <p className="font-semibold">Entorno Demo (localStorage)</p>
          <p className="mt-0.5 text-[11px] text-amber-800">
            Datos ficticios guardados solo en este navegador. {units.length} unidades cargadas.
          </p>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#dce3ec] text-slate-900">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 lg:block">{sidebarContent}</aside>

      {/* Mobile Drawer */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/50"
            onClick={() => setMobileNavOpen(false)}
          />
          <div className="relative z-10 w-72 max-w-[85vw]">{sidebarContent}</div>
        </div>
      )}

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 border-b border-slate-300 bg-slate-50/95 backdrop-blur">
          <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
            <div className="flex flex-1 items-center gap-3 min-w-[220px]">
              <button
                type="button"
                onClick={() => setMobileNavOpen(true)}
                className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
                aria-label="Abrir menú"
              >
                <Menu className="h-5 w-5" />
              </button>

              <form onSubmit={handleGlobalSearch} data-tour="global-search" className="relative flex-1 max-w-xl">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={globalQuery}
                  onChange={(e) => setGlobalQuery(e.target.value)}
                  placeholder="Buscar vestuario, personaje o código (ej. BLN-001)..."
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2 pl-9 pr-20 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                />
                <button
                  type="submit"
                  className="absolute right-1.5 top-1/2 -translate-y-1/2 rounded-md bg-indigo-600 px-2.5 py-1 text-xs font-medium text-white hover:bg-indigo-700"
                >
                  Buscar
                </button>
              </form>
            </div>

            {/* Guided Tour Trigger & Simulated Profile Selector */}
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setTourOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100"
              >
                <Compass className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Guía paso a paso</span>
              </button>

              <div
                data-tour="profile-selector"
                className="flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5"
              >
                <UserCheck className="h-4 w-4 text-indigo-600 shrink-0" />
                <div className="hidden sm:block text-[11px] text-slate-500">Perfil demo:</div>
                <select
                  value={activeProfile.id}
                  onChange={(e) => setActiveProfileId(e.target.value)}
                  className="bg-transparent text-xs font-semibold text-slate-800 focus:outline-none"
                  aria-label="Selector de perfil simulado"
                >
                  {DEMO_PROFILES.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>
          <div className="border-t border-slate-100 bg-slate-50/70 px-4 py-1.5 text-xs text-slate-500 sm:px-6 flex flex-wrap items-center justify-between gap-2">
            <span>
              Responsable activo: <strong className="text-slate-700">{activeProfile.staffName}</strong>
            </span>
            <span className="hidden md:inline text-slate-400">{activeProfile.description}</span>
          </div>
        </header>

        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8">
          <Outlet />
        </main>
      </div>

      <ToastContainer />
      <GuidedTour open={tourOpen} onClose={() => setTourOpen(false)} />
    </div>
  );
}
