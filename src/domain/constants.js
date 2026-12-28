// Centralized domain constants and Spanish UI labels

export const UNIT_STATES = {
  AVAILABLE: 'available',
  RESERVED: 'reserved',
  RENTED: 'rented',
  INSPECTION: 'inspection',
  LAUNDRY: 'laundry',
  REPAIR: 'repair',
  OUT_OF_SERVICE: 'out_of_service',
};

export const UNIT_STATE_META = {
  [UNIT_STATES.AVAILABLE]: {
    label: 'Disponible',
    badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    dotClass: 'bg-emerald-500',
  },
  [UNIT_STATES.RESERVED]: {
    label: 'Reservada',
    badgeClass: 'bg-sky-50 text-sky-700 border-sky-200',
    dotClass: 'bg-sky-500',
  },
  [UNIT_STATES.RENTED]: {
    label: 'Alquilada',
    badgeClass: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    dotClass: 'bg-indigo-500',
  },
  [UNIT_STATES.INSPECTION]: {
    label: 'En revisión',
    badgeClass: 'bg-amber-50 text-amber-700 border-amber-200',
    dotClass: 'bg-amber-500',
  },
  [UNIT_STATES.LAUNDRY]: {
    label: 'En lavandería',
    badgeClass: 'bg-cyan-50 text-cyan-700 border-cyan-200',
    dotClass: 'bg-cyan-500',
  },
  [UNIT_STATES.REPAIR]: {
    label: 'En reparación',
    badgeClass: 'bg-orange-50 text-orange-700 border-orange-200',
    dotClass: 'bg-orange-500',
  },
  [UNIT_STATES.OUT_OF_SERVICE]: {
    label: 'Fuera de servicio',
    badgeClass: 'bg-rose-50 text-rose-700 border-rose-200',
    dotClass: 'bg-rose-500',
  },
};

export const RESERVATION_STATUS = {
  PENDING: 'pending',
  CONFIRMED: 'confirmed',
  CANCELLED: 'cancelled',
  CONVERTED: 'converted',
};

export const RESERVATION_STATUS_META = {
  [RESERVATION_STATUS.PENDING]: {
    label: 'Pendiente',
    badgeClass: 'bg-amber-50 text-amber-700 border-amber-200',
  },
  [RESERVATION_STATUS.CONFIRMED]: {
    label: 'Confirmada',
    badgeClass: 'bg-sky-50 text-sky-700 border-sky-200',
  },
  [RESERVATION_STATUS.CANCELLED]: {
    label: 'Cancelada',
    badgeClass: 'bg-slate-100 text-slate-600 border-slate-200',
  },
  [RESERVATION_STATUS.CONVERTED]: {
    label: 'Convertida en alquiler',
    badgeClass: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  },
};

export const RENTAL_STATUS = {
  PREPARED: 'prepared',
  ACTIVE: 'active',
  PARTIAL_RETURN: 'partial_return',
  COMPLETED: 'completed',
};

export const RENTAL_STATUS_META = {
  [RENTAL_STATUS.PREPARED]: {
    label: 'Por entregar',
    badgeClass: 'bg-amber-50 text-amber-700 border-amber-200',
  },
  [RENTAL_STATUS.ACTIVE]: {
    label: 'En curso (alquilado)',
    badgeClass: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  },
  [RENTAL_STATUS.PARTIAL_RETURN]: {
    label: 'Devolución parcial',
    badgeClass: 'bg-purple-50 text-purple-700 border-purple-200',
  },
  [RENTAL_STATUS.COMPLETED]: {
    label: 'Finalizado',
    badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  },
};

export const RETURN_CONDITIONS = {
  GOOD: 'good',
  LAUNDRY: 'laundry',
  REPAIR: 'repair',
  DAMAGED: 'damaged',
  INCOMPLETE: 'incomplete',
};

export const RETURN_CONDITION_META = {
  [RETURN_CONDITIONS.GOOD]: {
    label: 'Buen estado (vuelve a disponible)',
    shortLabel: 'Buen estado',
    targetState: UNIT_STATES.AVAILABLE,
    badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  },
  [RETURN_CONDITIONS.LAUNDRY]: {
    label: 'Requiere lavandería',
    shortLabel: 'Lavandería',
    targetState: UNIT_STATES.LAUNDRY,
    badgeClass: 'bg-cyan-50 text-cyan-700 border-cyan-200',
  },
  [RETURN_CONDITIONS.REPAIR]: {
    label: 'Requiere reparación',
    shortLabel: 'Reparación',
    targetState: UNIT_STATES.REPAIR,
    badgeClass: 'bg-orange-50 text-orange-700 border-orange-200',
  },
  [RETURN_CONDITIONS.DAMAGED]: {
    label: 'Dañado',
    shortLabel: 'Dañado',
    targetState: UNIT_STATES.REPAIR,
    badgeClass: 'bg-rose-50 text-rose-700 border-rose-200',
  },
  [RETURN_CONDITIONS.INCOMPLETE]: {
    label: 'Incompleto',
    shortLabel: 'Incompleto',
    targetState: UNIT_STATES.OUT_OF_SERVICE,
    badgeClass: 'bg-rose-50 text-rose-700 border-rose-200',
  },
};

export const TASK_STATUS = {
  PENDING: 'pending',
  IN_PROGRESS: 'in_progress',
  COMPLETED: 'completed',
};

export const TASK_STATUS_META = {
  [TASK_STATUS.PENDING]: {
    label: 'Pendiente',
    badgeClass: 'bg-amber-50 text-amber-700 border-amber-200',
  },
  [TASK_STATUS.IN_PROGRESS]: {
    label: 'En proceso',
    badgeClass: 'bg-sky-50 text-sky-700 border-sky-200',
  },
  [TASK_STATUS.COMPLETED]: {
    label: 'Terminado',
    badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  },
};

export const MOVEMENT_TYPES = {
  CREATED: 'creacion',
  UPDATED: 'edicion',
  RESERVED: 'reserva_confirmada',
  HANDOVER: 'entrega_alquiler',
  RETURNED: 'devolucion',
  SENT_LAUNDRY: 'envio_lavanderia',
  DONE_LAUNDRY: 'fin_lavanderia',
  SENT_REPAIR: 'envio_reparacion',
  DONE_REPAIR: 'fin_reparacion',
  INSPECTION_DONE: 'revision_completada',
  LOCATION_CHANGED: 'cambio_ubicacion',
  DEACTIVATED: 'baja',
};

export const MOVEMENT_TYPE_LABELS = {
  [MOVEMENT_TYPES.CREATED]: 'Alta de unidad',
  [MOVEMENT_TYPES.UPDATED]: 'Edición de datos',
  [MOVEMENT_TYPES.RESERVED]: 'Reserva confirmada',
  [MOVEMENT_TYPES.HANDOVER]: 'Entrega en alquiler',
  [MOVEMENT_TYPES.RETURNED]: 'Devolución registrada',
  [MOVEMENT_TYPES.SENT_LAUNDRY]: 'Ingreso a lavandería',
  [MOVEMENT_TYPES.DONE_LAUNDRY]: 'Lavandería finalizada',
  [MOVEMENT_TYPES.SENT_REPAIR]: 'Ingreso a reparación',
  [MOVEMENT_TYPES.DONE_REPAIR]: 'Reparación finalizada',
  [MOVEMENT_TYPES.INSPECTION_DONE]: 'Revisión y preparación completada',
  [MOVEMENT_TYPES.LOCATION_CHANGED]: 'Cambio de ubicación',
  [MOVEMENT_TYPES.DEACTIVATED]: 'Baja / Fuera de servicio',
};

export const DEMO_PROFILES = [
  {
    id: 'admin',
    name: 'Administrador',
    staffName: 'Elena Vargas (Admin)',
    description: 'Acceso total: inventario, categorías, reservas, entregas, devoluciones y configuración.',
    badgeClass: 'bg-slate-800 text-white',
    permissions: ['all'],
  },
  {
    id: 'customer_service',
    name: 'Atención al cliente',
    staffName: 'Lucía Mendoza (Atención)',
    description: 'Buscador rápido, consulta de disponibilidad, reservas y preparación de alquileres.',
    badgeClass: 'bg-sky-700 text-white',
    permissions: ['search', 'availability', 'reservations', 'rentals_prepare', 'inventory_read'],
  },
  {
    id: 'warehouse',
    name: 'Almacén',
    staffName: 'Carlos Paredes (Almacén)',
    description: 'Entregas físicas, recepción de devoluciones, revisión, ubicaciones e inventario.',
    badgeClass: 'bg-indigo-700 text-white',
    permissions: ['handover', 'returns', 'inspection', 'inventory_edit', 'rentals'],
  },
  {
    id: 'laundry',
    name: 'Lavandería y reparación',
    staffName: 'Rosa Quispe (Taller/Lavandería)',
    description: 'Gestión de prendas en lavandería, reparaciones y liberación a disponibilidad.',
    badgeClass: 'bg-cyan-700 text-white',
    permissions: ['laundry', 'repairs', 'inventory_read'],
  },
];
