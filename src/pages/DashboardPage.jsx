import React, { useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  ClipboardCheck,
  History,
  Layers,
  PackageCheck,
  Search,
  Shirt,
  Sparkles,
  Wrench,
} from 'lucide-react';
import {
  RentalStatusBadge,
  ReservationStatusBadge,
  UnitStateBadge,
} from '../components/ui/StatusBadge';
import { useVestia } from '../context/VestiaContext';
import {
  MOVEMENT_TYPE_LABELS,
  RENTAL_STATUS,
  RESERVATION_STATUS,
  UNIT_STATES,
} from '../domain/constants';
import { formatDateDisplay, formatDateTimeDisplay, todayStr } from '../utils/dateUtils';

export function DashboardPage() {
  const { models, units, rentals, reservations, movements } = useVestia();
  const today = todayStr();

  const stats = useMemo(() => {
    const activeModels = models.filter((m) => m.active);
    const activeUnits = units.filter((u) => u.active);
    const countByState = (st) => activeUnits.filter((u) => u.operationalState === st).length;

    return {
      totalModels: activeModels.length,
      totalUnits: activeUnits.length,
      available: countByState(UNIT_STATES.AVAILABLE),
      rented: countByState(UNIT_STATES.RENTED),
      reserved: countByState(UNIT_STATES.RESERVED),
      laundry: countByState(UNIT_STATES.LAUNDRY),
      repair: countByState(UNIT_STATES.REPAIR),
      inspection: countByState(UNIT_STATES.INSPECTION),
    };
  }, [models, units]);

  const upcomingReturns = useMemo(() => {
    return rentals
      .filter((r) => r.status === RENTAL_STATUS.ACTIVE || r.status === RENTAL_STATUS.PARTIAL_RETURN)
      .sort((a, b) => (a.expectedReturnDate < b.expectedReturnDate ? -1 : 1))
      .slice(0, 5);
  }, [rentals]);

  const upcomingReservations = useMemo(() => {
    return reservations
      .filter(
        (r) =>
          (r.status === RESERVATION_STATUS.CONFIRMED || r.status === RESERVATION_STATUS.PENDING) &&
          r.endDate >= today
      )
      .sort((a, b) => (a.startDate < b.startDate ? -1 : 1))
      .slice(0, 5);
  }, [reservations, today]);

  const recentMovements = useMemo(() => {
    return movements.slice(0, 6);
  }, [movements]);

  const kpiCards = [
    { label: 'Modelos activos', value: stats.totalModels, icon: Layers, tone: 'text-slate-700 bg-slate-100', to: '/inventario' },
    { label: 'Unidades físicas', value: stats.totalUnits, icon: Shirt, tone: 'text-indigo-700 bg-indigo-50', to: '/inventario' },
    { label: 'Disponibles hoy', value: stats.available, icon: CheckCircle2, tone: 'text-emerald-700 bg-emerald-50', to: '/buscador' },
    { label: 'Alquiladas', value: stats.rented, icon: PackageCheck, tone: 'text-indigo-700 bg-indigo-50', to: '/alquileres' },
    { label: 'Reservadas', value: stats.reserved, icon: CalendarClock, tone: 'text-sky-700 bg-sky-50', to: '/reservas' },
  ];

  return (
    <div className="space-y-6">
      {/* Header & Quick Actions */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Panel de control</h1>
          <p className="mt-1 text-sm text-slate-500">
            Resumen en tiempo real del inventario físico, devoluciones y reservas próximas.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            to="/buscador"
            className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 shadow-sm hover:bg-slate-50"
          >
            <Search className="h-4 w-4 text-slate-500" />
            Consultar disponibilidad
          </Link>
          <Link
            to="/reservas"
            className="inline-flex items-center gap-2 rounded-lg border border-indigo-200 bg-indigo-50 px-3.5 py-2 text-sm font-medium text-indigo-700 shadow-sm hover:bg-indigo-100"
          >
            <CalendarClock className="h-4 w-4" />
            Nueva reserva
          </Link>
          <Link
            to="/alquileres"
            className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-3.5 py-2 text-sm font-medium text-white shadow-sm hover:bg-indigo-700"
          >
            <PackageCheck className="h-4 w-4" />
            Alquiler directo
          </Link>
        </div>
      </div>

      {/* KPI Grid */}
      <div data-tour="dashboard-kpis" className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
        {kpiCards.map((card) => {
          const Icon = card.icon;
          return (
            <Link
              key={card.label}
              to={card.to}
              className="group rounded-xl border border-slate-200 bg-white p-4 shadow-sm transition hover:border-indigo-200 hover:shadow"
            >
              <div className="flex items-center justify-between">
                <div className={`flex h-9 w-9 items-center justify-center rounded-lg ${card.tone}`}>
                  <Icon className="h-4 w-4" />
                </div>
              </div>
              <p className="mt-3 text-2xl font-bold text-slate-900">{card.value}</p>
              <p className="mt-0.5 text-xs font-medium text-slate-500 group-hover:text-indigo-700">
                {card.label}
              </p>
            </Link>
          );
        })}
      </div>

      {/* Operational Panels */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Pending / Upcoming Returns */}
        <section className="rounded-xl border border-slate-200 bg-white shadow-sm">
          <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Devoluciones pendientes o próximas
              </h2>
              <p className="text-xs text-slate-500">Alquileres activos con prendas por retornar</p>
            </div>
            <Link
              to="/alquileres"
              className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-700"
            >
              Ir a alquileres <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <div className="divide-y divide-slate-100">
            {upcomingReturns.length === 0 ? (
              <p className="px-5 py-8 text-center text-sm text-slate-500">
                No hay devoluciones pendientes en este momento.
              </p>
            ) : (
              upcomingReturns.map((rental) => {
                const pendingItems = rental.items.filter((i) => !i.returnedAt).length;
                const isLate = rental.expectedReturnDate < today;
                const isToday = rental.expectedReturnDate === today;
                return (
                  <div key={rental.id} className="flex items-center justify-between gap-4 px-5 py-3.5">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-semibold text-slate-700">
                          {rental.code}
                        </span>
                        <span className="truncate text-sm font-medium text-slate-900">
                          {rental.customerName}
                        </span>
                      </div>
                      <p className="mt-0.5 text-xs text-slate-500">
                        {pendingItems} unidad(es) pendiente(s) · Prevista:{' '}
                        <span
                          className={`font-semibold ${
                            isLate
                              ? 'text-rose-600'
                              : isToday
                              ? 'text-amber-600'
                              : 'text-slate-700'
                          }`}
                        >
                          {formatDateDisplay(rental.expectedReturnDate)}
                          {isLate ? ' (Vencida)' : isToday ? ' (Hoy)' : ''}
                        </span>
                      </p>
                    </div>
                    <RentalStatusBadge status={rental.status} />
                  </div>
                );
              })
            )}
          </div>
        </section>

        {/* Upcoming Reservations */}
        <section className="rounded-xl border border-slate-200 bg-white shadow-sm">
          <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900">Reservas próximas</h2>
              <p className="text-xs text-slate-500">Salidas programadas y pendientes de entrega</p>
            </div>
            <Link
              to="/reservas"
              className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-700"
            >
              Ver todas <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <div className="divide-y divide-slate-100">
            {upcomingReservations.length === 0 ? (
              <p className="px-5 py-8 text-center text-sm text-slate-500">
                No hay reservas próximas registradas.
              </p>
            ) : (
              upcomingReservations.map((res) => (
                <div key={res.id} className="flex items-center justify-between gap-4 px-5 py-3.5">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-semibold text-slate-700">
                        {res.code}
                      </span>
                      <span className="truncate text-sm font-medium text-slate-900">
                        {res.customerName}
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {res.unitIds.length} unidad(es) · {formatDateDisplay(res.startDate)} al{' '}
                      {formatDateDisplay(res.endDate)}
                    </p>
                  </div>
                  <ReservationStatusBadge status={res.status} />
                </div>
              ))
            )}
          </div>
        </section>
      </div>

      {/* Recent Activity */}
      <section className="rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <div className="flex items-center gap-2">
            <History className="h-4 w-4 text-slate-500" />
            <h2 className="text-base font-semibold text-slate-900">Actividad reciente</h2>
          </div>
          <Link
            to="/historial"
            className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-700"
          >
            Ver historial completo <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-sm">
            <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-5 py-3">Fecha y hora</th>
                <th className="px-5 py-3">Unidad</th>
                <th className="px-5 py-3">Movimiento</th>
                <th className="px-5 py-3">Estado nuevo</th>
                <th className="px-5 py-3">Responsable</th>
                <th className="px-5 py-3">Observación</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 bg-white">
              {recentMovements.map((mov) => (
                <tr key={mov.id} className="hover:bg-slate-50/70">
                  <td className="whitespace-nowrap px-5 py-3 text-xs text-slate-500">
                    {formatDateTimeDisplay(mov.timestamp)}
                  </td>
                  <td className="whitespace-nowrap px-5 py-3 font-mono text-xs font-semibold text-slate-800">
                    {mov.unitCode}
                  </td>
                  <td className="whitespace-nowrap px-5 py-3 text-xs font-medium text-slate-700">
                    {MOVEMENT_TYPE_LABELS[mov.movementType] || mov.movementType}
                  </td>
                  <td className="whitespace-nowrap px-5 py-3">
                    <UnitStateBadge state={mov.newState} />
                  </td>
                  <td className="whitespace-nowrap px-5 py-3 text-xs text-slate-600">
                    {mov.actor}
                  </td>
                  <td className="max-w-xs truncate px-5 py-3 text-xs text-slate-500">
                    {mov.notes || '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
