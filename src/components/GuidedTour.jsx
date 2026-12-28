import React, { useCallback, useEffect, useLayoutEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { ChevronLeft, ChevronRight, Compass, Sparkles, X } from 'lucide-react';

const TOUR_STORAGE_KEY = 'vestia_v1_tour_seen';

export const TOUR_STEPS = [
  {
    id: 'welcome',
    route: '/',
    target: '[data-tour="dashboard-kpis"]',
    title: '1. Control total en un vistazo',
    description:
      'Aquí ves al instante cuántos modelos tienes, cuántas unidades físicas existen, cuáles están disponibles hoy, alquiladas o reservadas.',
  },
  {
    id: 'search',
    route: '/buscador',
    target: '[data-tour="search-filters"]',
    title: '2. Busca y consulta fechas en segundos',
    description:
      'Busca por personaje, categoría o código (ej. "Blancanieves" o "BLN-001") y activa las fechas para saber al instante si hay stock para tu cliente.',
  },
  {
    id: 'inventory',
    route: '/inventario',
    target: '[data-tour="inventory-header"]',
    title: '3. Modelos y unidades físicas',
    description:
      'Cada modelo agrupa sus unidades reales por talla (BLN-001, BLN-002...). Puedes crear modelos, agregar tallas y ver su ubicación exacta.',
  },
  {
    id: 'reservations',
    route: '/reservas',
    target: '[data-tour="reservations-header"]',
    title: '4. Reservas sin choques de fechas',
    description:
      'Registra reservas confirmadas para apartar unidades en fechas futuras y conviértelas en alquiler cuando el cliente recoja el traje.',
  },
  {
    id: 'rentals',
    route: '/alquileres',
    target: '[data-tour="rentals-header"]',
    title: '5. Entregas y devoluciones ágiles',
    description:
      'Registra la entrega física al cliente y, cuando devuelva las prendas en Devoluciones, vuelven a estar disponibles al instante.',
  },
];

export function GuidedTour({ open, onClose }) {
  const [stepIndex, setStepIndex] = useState(0);
  const [rect, setRect] = useState(null);
  const navigate = useNavigate();
  const location = useLocation();

  const step = TOUR_STEPS[stepIndex] || TOUR_STEPS[0];

  const updateTargetRect = useCallback(() => {
    if (!open || !step.target) {
      setRect(null);
      return;
    }
    const el = document.querySelector(step.target);
    if (!el) {
      setRect(null);
      return;
    }
    el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    const r = el.getBoundingClientRect();
    const pad = 8;
    setRect({
      top: Math.max(0, r.top - pad),
      left: Math.max(0, r.left - pad),
      width: r.width + pad * 2,
      height: r.height + pad * 2,
      bottom: r.bottom + pad,
      right: r.right + pad,
    });
  }, [open, step.target]);

  useEffect(() => {
    if (!open) return;
    if (step.route && location.pathname !== step.route) {
      navigate(step.route);
    }
  }, [open, step.route, location.pathname, navigate]);

  useLayoutEffect(() => {
    if (!open) return;
    const timer = setTimeout(updateTargetRect, 120);
    window.addEventListener('resize', updateTargetRect);
    window.addEventListener('scroll', updateTargetRect, true);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('resize', updateTargetRect);
      window.removeEventListener('scroll', updateTargetRect, true);
    };
  }, [open, stepIndex, location.pathname, updateTargetRect]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e) => {
      if (e.key === 'Escape') handleClose();
      if (e.key === 'ArrowRight' && stepIndex < TOUR_STEPS.length - 1) {
        setStepIndex((i) => i + 1);
      }
      if (e.key === 'ArrowLeft' && stepIndex > 0) {
        setStepIndex((i) => i - 1);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, stepIndex]);

  const handleClose = () => {
    try {
      window.localStorage.setItem(TOUR_STORAGE_KEY, 'true');
    } catch {
      // ignore
    }
    setStepIndex(0);
    onClose?.();
  };

  if (!open) return null;

  // Compute popover position
  let popoverStyle = {};
  if (rect && typeof window !== 'undefined') {
    const spaceBelow = window.innerHeight - rect.bottom;
    const showBelow = spaceBelow > 230 || rect.top < 220;
    const left = Math.min(
      Math.max(16, rect.left),
      Math.max(16, window.innerWidth - 400)
    );
    popoverStyle = showBelow
      ? { top: `${Math.min(rect.bottom + 14, window.innerHeight - 230)}px`, left: `${left}px` }
      : { top: `${Math.max(16, rect.top - 220)}px`, left: `${left}px` };
  }

  return (
    <div className="fixed inset-0 z-[70]" role="dialog" aria-modal="true">
      {/* Blurred backdrop around the spotlight target */}
      {rect ? (
        <>
          {/* Top */}
          <div
            className="fixed left-0 right-0 top-0 bg-slate-900/45 backdrop-blur-[3px] transition-all duration-200"
            style={{ height: `${rect.top}px` }}
            onClick={handleClose}
          />
          {/* Bottom */}
          <div
            className="fixed bottom-0 left-0 right-0 bg-slate-900/45 backdrop-blur-[3px] transition-all duration-200"
            style={{ top: `${rect.bottom}px` }}
            onClick={handleClose}
          />
          {/* Left */}
          <div
            className="fixed left-0 bg-slate-900/45 backdrop-blur-[3px] transition-all duration-200"
            style={{
              top: `${rect.top}px`,
              height: `${rect.height}px`,
              width: `${rect.left}px`,
            }}
            onClick={handleClose}
          />
          {/* Right */}
          <div
            className="fixed right-0 bg-slate-900/45 backdrop-blur-[3px] transition-all duration-200"
            style={{
              top: `${rect.top}px`,
              height: `${rect.height}px`,
              left: `${rect.right}px`,
            }}
            onClick={handleClose}
          />
          {/* Spotlight Ring */}
          <div
            className="pointer-events-none fixed rounded-xl ring-2 ring-indigo-500 ring-offset-2 transition-all duration-200"
            style={{
              top: `${rect.top}px`,
              left: `${rect.left}px`,
              width: `${rect.width}px`,
              height: `${rect.height}px`,
            }}
          />
        </>
      ) : (
        <div
          className="fixed inset-0 bg-slate-900/45 backdrop-blur-[3px]"
          onClick={handleClose}
        />
      )}

      {/* Floating Guide Card */}
      <div
        className={`fixed z-[75] w-[calc(100vw-2rem)] max-w-sm rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl transition-all duration-200 ${
          rect ? '' : 'left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2'
        }`}
        style={rect ? popoverStyle : undefined}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-2.5 py-1 text-[11px] font-semibold text-indigo-700">
            <Compass className="h-3.5 w-3.5" />
            Paso {stepIndex + 1} de {TOUR_STEPS.length}
          </div>
          <button
            type="button"
            onClick={handleClose}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
            aria-label="Cerrar guía"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <h3 className="mt-3 text-base font-bold text-slate-900">{step.title}</h3>
        <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{step.description}</p>

        {/* Progress dots */}
        <div className="mt-4 flex items-center gap-1.5">
          {TOUR_STEPS.map((s, idx) => (
            <button
              key={s.id}
              type="button"
              onClick={() => setStepIndex(idx)}
              className={`h-1.5 rounded-full transition-all ${
                idx === stepIndex ? 'w-5 bg-indigo-600' : 'w-1.5 bg-slate-200 hover:bg-slate-300'
              }`}
              aria-label={`Ir al paso ${idx + 1}`}
            />
          ))}
        </div>

        <div className="mt-4 flex items-center justify-between gap-2 border-t border-slate-100 pt-3">
          <button
            type="button"
            onClick={handleClose}
            className="text-xs font-medium text-slate-500 hover:text-slate-700"
          >
            Saltar guía
          </button>

          <div className="flex items-center gap-2">
            {stepIndex > 0 && (
              <button
                type="button"
                onClick={() => setStepIndex((i) => i - 1)}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                <ChevronLeft className="h-3.5 w-3.5" /> Anterior
              </button>
            )}

            {stepIndex < TOUR_STEPS.length - 1 ? (
              <button
                type="button"
                onClick={() => setStepIndex((i) => i + 1)}
                className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700"
              >
                Siguiente <ChevronRight className="h-3.5 w-3.5" />
              </button>
            ) : (
              <button
                type="button"
                onClick={handleClose}
                className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
              >
                <Sparkles className="h-3.5 w-3.5" /> Finalizar
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export function shouldAutoStartTour() {
  try {
    return !window.localStorage.getItem(TOUR_STORAGE_KEY);
  } catch {
    return false;
  }
}
