import {
  MOVEMENT_TYPES,
  RENTAL_STATUS,
  RESERVATION_STATUS,
  TASK_STATUS,
  UNIT_STATES,
} from '../domain/constants';
import { addDays, todayStr } from '../utils/dateUtils';
import { buildCostumePlaceholder } from '../utils/placeholderImages';

export function createSeedData() {
  const today = todayStr();
  const nowIso = new Date().toISOString();
  const yesterdayIso = new Date(Date.now() - 86400000).toISOString();
  const twoDaysAgoIso = new Date(Date.now() - 2 * 86400000).toISOString();

  const categories = [
    { id: 'cat_fantasia', name: 'Fantasía', description: 'Hadas, princesas, caballeros y seres mágicos', active: true, createdAt: twoDaysAgoIso },
    { id: 'cat_infantiles', name: 'Personajes infantiles', description: 'Cuentos clásicos y personajes para niños', active: true, createdAt: twoDaysAgoIso },
    { id: 'cat_tipicos', name: 'Trajes típicos', description: 'Vestimenta folklórica y danzas regionales', active: true, createdAt: twoDaysAgoIso },
    { id: 'cat_colonial', name: 'Época colonial', description: 'Vestuario virreinal y de época', active: true, createdAt: twoDaysAgoIso },
    { id: 'cat_republicana', name: 'Época republicana', description: 'Trajes históricos del siglo XIX y XX', active: true, createdAt: twoDaysAgoIso },
    { id: 'cat_payasos', name: 'Payasos y arlequines', description: 'Circo, carnaval y comedia', active: true, createdAt: twoDaysAgoIso },
    { id: 'cat_biblicos', name: 'Semana Santa y bíblicos', description: 'Personajes bíblicos, romanos y procesiones', active: true, createdAt: twoDaysAgoIso },
    { id: 'cat_primavera', name: 'Primavera y danza', description: 'Flores, naturaleza y presentaciones escolares', active: true, createdAt: twoDaysAgoIso },
    { id: 'cat_historicos', name: 'Personajes históricos', description: 'Próceres, reyes y figuras históricas', active: true, createdAt: twoDaysAgoIso },
    { id: 'cat_otros', name: 'Otros', description: 'Temáticas especiales y eventos corporativos', active: true, createdAt: twoDaysAgoIso },
  ];

  const subcategories = [
    { id: 'sub_princesas', categoryId: 'cat_fantasia', name: 'Princesas y realeza', active: true, createdAt: twoDaysAgoIso },
    { id: 'sub_caballeros', categoryId: 'cat_fantasia', name: 'Caballeros y piratas', active: true, createdAt: twoDaysAgoIso },
    { id: 'sub_cuentos', categoryId: 'cat_infantiles', name: 'Cuentos clásicos', active: true, createdAt: twoDaysAgoIso },
    { id: 'sub_andinos', categoryId: 'cat_tipicos', name: 'Danzas andinas', active: true, createdAt: twoDaysAgoIso },
    { id: 'sub_costenos', categoryId: 'cat_tipicos', name: 'Danzas costeñas', active: true, createdAt: twoDaysAgoIso },
    { id: 'sub_nobleza', categoryId: 'cat_colonial', name: 'Nobleza colonial', active: true, createdAt: twoDaysAgoIso },
    { id: 'sub_circo', categoryId: 'cat_payasos', name: 'Payasos clásicos', active: true, createdAt: twoDaysAgoIso },
    { id: 'sub_venecianos', categoryId: 'cat_payasos', name: 'Arlequines venecianos', active: true, createdAt: twoDaysAgoIso },
    { id: 'sub_biblicos', categoryId: 'cat_biblicos', name: 'Pastores y túnicas', active: true, createdAt: twoDaysAgoIso },
    { id: 'sub_romanos', categoryId: 'cat_biblicos', name: 'Soldados romanos', active: true, createdAt: twoDaysAgoIso },
    { id: 'sub_flores', categoryId: 'cat_primavera', name: 'Flores y hadas', active: true, createdAt: twoDaysAgoIso },
    { id: 'sub_proceres', categoryId: 'cat_historicos', name: 'Próceres e independencia', active: true, createdAt: twoDaysAgoIso },
  ];

  const sizes = [
    { id: 'sz_inf_4_6', name: 'Infantil 4-6', sortOrder: 1, active: true },
    { id: 'sz_inf_8_10', name: 'Infantil 8-10', sortOrder: 2, active: true },
    { id: 'sz_xs', name: 'XS', sortOrder: 3, active: true },
    { id: 'sz_s', name: 'S', sortOrder: 4, active: true },
    { id: 'sz_m', name: 'M', sortOrder: 5, active: true },
    { id: 'sz_l', name: 'L', sortOrder: 6, active: true },
    { id: 'sz_xl', name: 'XL', sortOrder: 7, active: true },
    { id: 'sz_unica', name: 'Única', sortOrder: 8, active: true },
  ];

  const modelDefs = [
    { id: 'mod_blancanieves', name: 'Blancanieves', codePrefix: 'BLN', categoryId: 'cat_infantiles', subcategoryId: 'sub_cuentos', description: 'Vestido azul y amarillo con capa roja y vincha de lazo.', notes: 'Incluye enagua de tul.', palette: 3 },
    { id: 'mod_cenicienta', name: 'Cenicienta', codePrefix: 'CEN', categoryId: 'cat_fantasia', subcategoryId: 'sub_princesas', description: 'Vestido celeste satinado con mangas abullonadas y guantes.', notes: 'Revisar cierre trasero en cada entrega.', palette: 1 },
    { id: 'mod_reina_colonial', name: 'Reina Colonial', codePrefix: 'RCO', categoryId: 'cat_colonial', subcategoryId: 'sub_nobleza', description: 'Traje virreinal bordado en dorado con miriñaque y mantilla.', notes: 'Prenda delicada, lavado en seco.', palette: 2 },
    { id: 'mod_payaso', name: 'Payaso Multicolor', codePrefix: 'PAY', categoryId: 'cat_payasos', subcategoryId: 'sub_circo', description: 'Overol amplio de colores vivos con cuello plisado y tirantes.', notes: 'Peluca opcional en accesorios.', palette: 6 },
    { id: 'mod_arlequin', name: 'Arlequín Veneciano', codePrefix: 'ARQ', categoryId: 'cat_payasos', subcategoryId: 'sub_venecianos', description: 'Conjunto de rombos blanco y negro con gorro de cascabeles.', notes: 'Cascabeles sujetos con broche.', palette: 5 },
    { id: 'mod_pastor', name: 'Pastor Bíblico', codePrefix: 'PAS', categoryId: 'cat_biblicos', subcategoryId: 'sub_biblicos', description: 'Túnica beige con chaleco de lana sintética y pañuelo.', notes: 'Incluye cayado liviano.', palette: 2 },
    { id: 'mod_marinera', name: 'Traje Típico Marinera', codePrefix: 'MAR', categoryId: 'cat_tipicos', subcategoryId: 'sub_costenos', description: 'Vestido tradicional de marinera norteña con encajes.', notes: 'Alta demanda en festivales escolares.', palette: 6 },
    { id: 'mod_huaylarsh', name: 'Traje Típico Huaylarsh', codePrefix: 'HUA', categoryId: 'cat_tipicos', subcategoryId: 'sub_andinos', description: 'Pollera bordada multicolor, blusa y faja andina.', notes: 'Verificar bordado de faja al devolver.', palette: 5 },
    { id: 'mod_hada_primavera', name: 'Hada de Primavera', codePrefix: 'HAD', categoryId: 'cat_primavera', subcategoryId: 'sub_flores', description: 'Vestido verde pastel con pétalos y alas desmontables.', notes: 'Guardar alas en caja protectora.', palette: 4 },
    { id: 'mod_bolivar', name: 'Simón Bolívar', codePrefix: 'BOL', categoryId: 'cat_historicos', subcategoryId: 'sub_proceres', description: 'Casaca militar azul marino con charreteras doradas y pantalón blanco.', notes: 'Ideal para actuaciones patrias.', palette: 0 },
    { id: 'mod_pirata', name: 'Pirata del Caribe', codePrefix: 'PIR', categoryId: 'cat_fantasia', subcategoryId: 'sub_caballeros', description: 'Camisa blanca de vuelos, chaleco negro, faja roja y sombrero.', notes: 'Espada plástica opcional.', palette: 7 },
    { id: 'mod_romano', name: 'Soldado Romano', codePrefix: 'ROM', categoryId: 'cat_biblicos', subcategoryId: 'sub_romanos', description: 'Túnica roja, pechera simulada en cuero y capa.', notes: 'Limpiar pechera con paño húmedo.', palette: 6 },
    { id: 'mod_aurora', name: 'Princesa Aurora', codePrefix: 'AUR', categoryId: 'cat_fantasia', subcategoryId: 'sub_princesas', description: 'Vestido rosa fucsia con detalles dorados y corona.', notes: 'Corona se entrega en estuche.', palette: 3 },
    { id: 'mod_tapada', name: 'Tapada Limeña', codePrefix: 'TAP', categoryId: 'cat_republicana', subcategoryId: 'sub_nobleza', description: 'Saya plisada y manto negro tradicional republicano.', notes: 'Planchado suave con vapor.', palette: 7 },
    { id: 'mod_caballero', name: 'Caballero Medieval', codePrefix: 'CAB', categoryId: 'cat_fantasia', subcategoryId: 'sub_caballeros', description: 'Túnica con escudo heráldico, capa y cinturón.', notes: 'Resistente para uso escolar.', palette: 0 },
  ];

  const models = modelDefs.map((m) => ({
    id: m.id,
    name: m.name,
    codePrefix: m.codePrefix,
    description: m.description,
    categoryId: m.categoryId,
    subcategoryId: m.subcategoryId,
    photos: [buildCostumePlaceholder(m.name, m.codePrefix, m.palette)],
    notes: m.notes,
    active: true,
    createdAt: twoDaysAgoIso,
  }));

  // 40 physical units with varied sizes, locations, and operational states
  const unitSpecs = [
    // Blancanieves (4)
    { id: 'u_bln_1', code: 'BLN-001', modelId: 'mod_blancanieves', size: 'Infantil 4-6', location: 'Colgador A-01', operationalState: UNIT_STATES.AVAILABLE },
    { id: 'u_bln_2', code: 'BLN-002', modelId: 'mod_blancanieves', size: 'S', location: 'Colgador A-01', operationalState: UNIT_STATES.RENTED },
    { id: 'u_bln_3', code: 'BLN-003', modelId: 'mod_blancanieves', size: 'M', location: 'Colgador A-02', operationalState: UNIT_STATES.AVAILABLE },
    { id: 'u_bln_4', code: 'BLN-004', modelId: 'mod_blancanieves', size: 'L', location: 'Zona Lavandería', operationalState: UNIT_STATES.LAUNDRY },
    // Cenicienta (3)
    { id: 'u_cen_1', code: 'CEN-001', modelId: 'mod_cenicienta', size: 'S', location: 'Colgador A-03', operationalState: UNIT_STATES.AVAILABLE },
    { id: 'u_cen_2', code: 'CEN-002', modelId: 'mod_cenicienta', size: 'M', location: 'Colgador A-03', operationalState: UNIT_STATES.RESERVED },
    { id: 'u_cen_3', code: 'CEN-003', modelId: 'mod_cenicienta', size: 'L', location: 'Colgador A-03', operationalState: UNIT_STATES.AVAILABLE },
    // Reina Colonial (3)
    { id: 'u_rco_1', code: 'RCO-001', modelId: 'mod_reina_colonial', size: 'S', location: 'Vitrina B-01', operationalState: UNIT_STATES.AVAILABLE },
    { id: 'u_rco_2', code: 'RCO-002', modelId: 'mod_reina_colonial', size: 'M', location: 'Vitrina B-01', operationalState: UNIT_STATES.RENTED },
    { id: 'u_rco_3', code: 'RCO-003', modelId: 'mod_reina_colonial', size: 'L', location: 'Taller Costura', operationalState: UNIT_STATES.REPAIR },
    // Payaso Multicolor (3)
    { id: 'u_pay_1', code: 'PAY-001', modelId: 'mod_payaso', size: 'Infantil 8-10', location: 'Perchero C-01', operationalState: UNIT_STATES.AVAILABLE },
    { id: 'u_pay_2', code: 'PAY-002', modelId: 'mod_payaso', size: 'M', location: 'Perchero C-01', operationalState: UNIT_STATES.AVAILABLE },
    { id: 'u_pay_3', code: 'PAY-003', modelId: 'mod_payaso', size: 'L', location: 'Zona Lavandería', operationalState: UNIT_STATES.LAUNDRY },
    // Arlequin (2)
    { id: 'u_arq_1', code: 'ARQ-001', modelId: 'mod_arlequin', size: 'S', location: 'Perchero C-02', operationalState: UNIT_STATES.AVAILABLE },
    { id: 'u_arq_2', code: 'ARQ-002', modelId: 'mod_arlequin', size: 'M', location: 'Perchero C-02', operationalState: UNIT_STATES.RENTED },
    // Pastor Biblico (3)
    { id: 'u_pas_1', code: 'PAS-001', modelId: 'mod_pastor', size: 'Infantil 4-6', location: 'Estante D-01', operationalState: UNIT_STATES.AVAILABLE },
    { id: 'u_pas_2', code: 'PAS-002', modelId: 'mod_pastor', size: 'Infantil 8-10', location: 'Estante D-01', operationalState: UNIT_STATES.AVAILABLE },
    { id: 'u_pas_3', code: 'PAS-003', modelId: 'mod_pastor', size: 'M', location: 'Estante D-01', operationalState: UNIT_STATES.INSPECTION },
    // Marinera (3)
    { id: 'u_mar_1', code: 'MAR-001', modelId: 'mod_marinera', size: 'Infantil 8-10', location: 'Colgador E-01', operationalState: UNIT_STATES.RENTED },
    { id: 'u_mar_2', code: 'MAR-002', modelId: 'mod_marinera', size: 'S', location: 'Colgador E-01', operationalState: UNIT_STATES.AVAILABLE },
    { id: 'u_mar_3', code: 'MAR-003', modelId: 'mod_marinera', size: 'M', location: 'Zona Lavandería', operationalState: UNIT_STATES.LAUNDRY },
    // Huaylarsh (3)
    { id: 'u_hua_1', code: 'HUA-001', modelId: 'mod_huaylarsh', size: 'S', location: 'Colgador E-02', operationalState: UNIT_STATES.AVAILABLE },
    { id: 'u_hua_2', code: 'HUA-002', modelId: 'mod_huaylarsh', size: 'M', location: 'Colgador E-02', operationalState: UNIT_STATES.AVAILABLE },
    { id: 'u_hua_3', code: 'HUA-003', modelId: 'mod_huaylarsh', size: 'L', location: 'Taller Costura', operationalState: UNIT_STATES.REPAIR },
    // Hada de Primavera (3)
    { id: 'u_had_1', code: 'HAD-001', modelId: 'mod_hada_primavera', size: 'Infantil 4-6', location: 'Colgador F-01', operationalState: UNIT_STATES.AVAILABLE },
    { id: 'u_had_2', code: 'HAD-002', modelId: 'mod_hada_primavera', size: 'Infantil 8-10', location: 'Colgador F-01', operationalState: UNIT_STATES.RENTED },
    { id: 'u_had_3', code: 'HAD-003', modelId: 'mod_hada_primavera', size: 'S', location: 'Colgador F-01', operationalState: UNIT_STATES.AVAILABLE },
    // Simon Bolivar (3)
    { id: 'u_bol_1', code: 'BOL-001', modelId: 'mod_bolivar', size: 'Infantil 8-10', location: 'Vitrina G-01', operationalState: UNIT_STATES.AVAILABLE },
    { id: 'u_bol_2', code: 'BOL-002', modelId: 'mod_bolivar', size: 'M', location: 'Vitrina G-01', operationalState: UNIT_STATES.AVAILABLE },
    { id: 'u_bol_3', code: 'BOL-003', modelId: 'mod_bolivar', size: 'L', location: 'Vitrina G-01', operationalState: UNIT_STATES.AVAILABLE },
    // Pirata (2)
    { id: 'u_pir_1', code: 'PIR-001', modelId: 'mod_pirata', size: 'M', location: 'Perchero C-03', operationalState: UNIT_STATES.AVAILABLE },
    { id: 'u_pir_2', code: 'PIR-002', modelId: 'mod_pirata', size: 'L', location: 'Zona Lavandería', operationalState: UNIT_STATES.LAUNDRY },
    // Soldado Romano (2)
    { id: 'u_rom_1', code: 'ROM-001', modelId: 'mod_romano', size: 'M', location: 'Estante D-02', operationalState: UNIT_STATES.AVAILABLE },
    { id: 'u_rom_2', code: 'ROM-002', modelId: 'mod_romano', size: 'L', location: 'Estante D-02', operationalState: UNIT_STATES.AVAILABLE },
    // Princesa Aurora (2)
    { id: 'u_aur_1', code: 'AUR-001', modelId: 'mod_aurora', size: 'Infantil 4-6', location: 'Colgador A-04', operationalState: UNIT_STATES.AVAILABLE },
    { id: 'u_aur_2', code: 'AUR-002', modelId: 'mod_aurora', size: 'S', location: 'Colgador A-04', operationalState: UNIT_STATES.AVAILABLE },
    // Tapada Limena (2)
    { id: 'u_tap_1', code: 'TAP-001', modelId: 'mod_tapada', size: 'S', location: 'Vitrina B-02', operationalState: UNIT_STATES.AVAILABLE },
    { id: 'u_tap_2', code: 'TAP-002', modelId: 'mod_tapada', size: 'M', location: 'Vitrina B-02', operationalState: UNIT_STATES.AVAILABLE },
    // Caballero Medieval (2)
    { id: 'u_cab_1', code: 'CAB-001', modelId: 'mod_caballero', size: 'M', location: 'Perchero C-04', operationalState: UNIT_STATES.AVAILABLE },
    { id: 'u_cab_2', code: 'CAB-002', modelId: 'mod_caballero', size: 'L', location: 'Perchero C-04', operationalState: UNIT_STATES.AVAILABLE },
  ];

  const units = unitSpecs.map((u) => ({
    ...u,
    notes: '',
    active: true,
    createdAt: twoDaysAgoIso,
  }));

  // 4 reservations using dynamic dates relative to today
  const reservations = [
    {
      id: 'res_01',
      code: 'RES-0001',
      customerName: 'Colegio Santa Rosa',
      customerPhone: '987-451-220',
      startDate: addDays(today, 2),
      endDate: addDays(today, 5),
      unitIds: ['u_cen_2', 'u_aur_1'],
      status: RESERVATION_STATUS.CONFIRMED,
      notes: 'Actuación escolar de nivel primaria.',
      createdAt: yesterdayIso,
      createdBy: 'Lucía Mendoza (Atención)',
      convertedRentalId: null,
    },
    {
      id: 'res_02',
      code: 'RES-0002',
      customerName: 'Mariana Torres',
      customerPhone: '991-334-812',
      startDate: addDays(today, 4),
      endDate: addDays(today, 7),
      unitIds: ['u_bol_2'],
      status: RESERVATION_STATUS.CONFIRMED,
      notes: 'Desfile cívico.',
      createdAt: yesterdayIso,
      createdBy: 'Lucía Mendoza (Atención)',
      convertedRentalId: null,
    },
    {
      id: 'res_03',
      code: 'RES-0003',
      customerName: 'Academia Danzas del Sur',
      customerPhone: '945-110-778',
      startDate: addDays(today, 8),
      endDate: addDays(today, 11),
      unitIds: ['u_hua_1', 'u_hua_2'],
      status: RESERVATION_STATUS.CONFIRMED,
      notes: 'Presentación folklórica regional.',
      createdAt: nowIso,
      createdBy: 'Elena Vargas (Admin)',
      convertedRentalId: null,
    },
    {
      id: 'res_04',
      code: 'RES-0004',
      customerName: 'Jorge Salazar',
      customerPhone: '912-887-334',
      startDate: addDays(today, 6),
      endDate: addDays(today, 9),
      unitIds: ['u_pir_1'],
      status: RESERVATION_STATUS.PENDING,
      notes: 'Pendiente de confirmación de talla.',
      createdAt: nowIso,
      createdBy: 'Lucía Mendoza (Atención)',
      convertedRentalId: null,
    },
  ];

  // 5 rentals (dynamic dates: active, partial return, prepared)
  const rentals = [
    {
      id: 'ren_01',
      code: 'ALQ-0001',
      reservationId: null,
      customerName: 'Carla Jiménez',
      customerPhone: '988-221-410',
      startDate: addDays(today, -1),
      expectedReturnDate: addDays(today, 1),
      actualHandoverAt: yesterdayIso,
      handoverBy: 'Carlos Paredes (Almacén)',
      items: [
        { unitId: 'u_bln_2', returnedAt: null, returnCondition: null, returnNotes: '', returnedBy: null },
      ],
      status: RENTAL_STATUS.ACTIVE,
      estimatedAmount: '85',
      notes: 'Cumpleaños infantil.',
      createdAt: yesterdayIso,
    },
    {
      id: 'ren_02',
      code: 'ALQ-0002',
      reservationId: null,
      customerName: 'I.E. San Martín',
      customerPhone: '976-509-112',
      startDate: addDays(today, -2),
      expectedReturnDate: addDays(today, 2),
      actualHandoverAt: twoDaysAgoIso,
      handoverBy: 'Carlos Paredes (Almacén)',
      items: [
        { unitId: 'u_rco_2', returnedAt: null, returnCondition: null, returnNotes: '', returnedBy: null },
        { unitId: 'u_pas_3', returnedAt: yesterdayIso, returnCondition: 'good', returnNotes: 'Devuelto antes de tiempo en buen estado.', returnedBy: 'Carlos Paredes (Almacén)' },
      ],
      status: RENTAL_STATUS.PARTIAL_RETURN,
      estimatedAmount: '190',
      notes: 'Obra teatral escolar (2 trajes).',
      createdAt: twoDaysAgoIso,
    },
    {
      id: 'ren_03',
      code: 'ALQ-0003',
      reservationId: null,
      customerName: 'Eventos Arcoíris',
      customerPhone: '954-778-901',
      startDate: today,
      expectedReturnDate: addDays(today, 3),
      actualHandoverAt: nowIso,
      handoverBy: 'Carlos Paredes (Almacén)',
      items: [
        { unitId: 'u_arq_2', returnedAt: null, returnCondition: null, returnNotes: '', returnedBy: null },
      ],
      status: RENTAL_STATUS.ACTIVE,
      estimatedAmount: '70',
      notes: 'Animación corporativa.',
      createdAt: nowIso,
    },
    {
      id: 'ren_04',
      code: 'ALQ-0004',
      reservationId: null,
      customerName: 'Patricia Mendoza',
      customerPhone: '999-102-445',
      startDate: addDays(today, -1),
      expectedReturnDate: today,
      actualHandoverAt: yesterdayIso,
      handoverBy: 'Carlos Paredes (Almacén)',
      items: [
        { unitId: 'u_mar_1', returnedAt: null, returnCondition: null, returnNotes: '', returnedBy: null },
      ],
      status: RENTAL_STATUS.ACTIVE,
      estimatedAmount: '110',
      notes: 'Concurso de marinera.',
      createdAt: yesterdayIso,
    },
    {
      id: 'ren_05',
      code: 'ALQ-0005',
      reservationId: null,
      customerName: 'Valeria Cruz',
      customerPhone: '934-662-119',
      startDate: addDays(today, -1),
      expectedReturnDate: addDays(today, 2),
      actualHandoverAt: yesterdayIso,
      handoverBy: 'Carlos Paredes (Almacén)',
      items: [
        { unitId: 'u_had_2', returnedAt: null, returnCondition: null, returnNotes: '', returnedBy: null },
      ],
      status: RENTAL_STATUS.ACTIVE,
      estimatedAmount: '65',
      notes: 'Festival de primavera.',
      createdAt: yesterdayIso,
    },
  ];

  // 4 laundry records
  const laundry = [
    {
      id: 'lau_01',
      unitId: 'u_bln_4',
      rentalId: null,
      entryDate: yesterdayIso,
      assignedTo: 'Rosa Quispe (Taller/Lavandería)',
      notes: 'Limpieza de capa y falda amarilla tras evento.',
      status: TASK_STATUS.IN_PROGRESS,
      completedAt: null,
      completedBy: null,
    },
    {
      id: 'lau_02',
      unitId: 'u_pay_3',
      rentalId: null,
      entryDate: yesterdayIso,
      assignedTo: 'Rosa Quispe (Taller/Lavandería)',
      notes: 'Lavado general de overol.',
      status: TASK_STATUS.PENDING,
      completedAt: null,
      completedBy: null,
    },
    {
      id: 'lau_03',
      unitId: 'u_mar_3',
      rentalId: null,
      entryDate: nowIso,
      assignedTo: 'Rosa Quispe (Taller/Lavandería)',
      notes: 'Lavado delicado de encajes y planchado a vapor.',
      status: TASK_STATUS.IN_PROGRESS,
      completedAt: null,
      completedBy: null,
    },
    {
      id: 'lau_04',
      unitId: 'u_pir_2',
      rentalId: null,
      entryDate: nowIso,
      assignedTo: 'Rosa Quispe (Taller/Lavandería)',
      notes: 'Desodorización y lavado de camisa blanca.',
      status: TASK_STATUS.PENDING,
      completedAt: null,
      completedBy: null,
    },
  ];

  // 2 repair records
  const repairs = [
    {
      id: 'rep_01',
      unitId: 'u_rco_3',
      rentalId: null,
      reason: 'Bastilla descosida y ajuste de broche en mantilla.',
      entryDate: yesterdayIso,
      assignedTo: 'Rosa Quispe (Taller/Lavandería)',
      notes: 'Usar hilo dorado fino.',
      status: TASK_STATUS.IN_PROGRESS,
      completedAt: null,
      completedBy: null,
    },
    {
      id: 'rep_02',
      unitId: 'u_hua_3',
      rentalId: null,
      reason: 'Refuerzo de costura en pretina de pollera.',
      entryDate: nowIso,
      assignedTo: 'Rosa Quispe (Taller/Lavandería)',
      notes: 'Revisar cinta de ajuste.',
      status: TASK_STATUS.PENDING,
      completedAt: null,
      completedBy: null,
    },
  ];

  // Initial movement logs
  const movements = [
    {
      id: 'mov_01',
      unitId: 'u_arq_2',
      unitCode: 'ARQ-002',
      modelId: 'mod_arlequin',
      movementType: MOVEMENT_TYPES.HANDOVER,
      previousState: UNIT_STATES.AVAILABLE,
      newState: UNIT_STATES.RENTED,
      actor: 'Carlos Paredes (Almacén)',
      actorRole: 'Almacén',
      timestamp: nowIso,
      notes: 'Entrega física registrada para alquiler ALQ-0003.',
      referenceId: 'ren_03',
    },
    {
      id: 'mov_02',
      unitId: 'u_mar_3',
      unitCode: 'MAR-003',
      modelId: 'mod_marinera',
      movementType: MOVEMENT_TYPES.SENT_LAUNDRY,
      previousState: UNIT_STATES.INSPECTION,
      newState: UNIT_STATES.LAUNDRY,
      actor: 'Rosa Quispe (Taller/Lavandería)',
      actorRole: 'Lavandería y reparación',
      timestamp: nowIso,
      notes: 'Lavado delicado de encajes y planchado a vapor.',
      referenceId: 'lau_03',
    },
    {
      id: 'mov_03',
      unitId: 'u_hua_3',
      unitCode: 'HUA-003',
      modelId: 'mod_huaylarsh',
      movementType: MOVEMENT_TYPES.SENT_REPAIR,
      previousState: UNIT_STATES.INSPECTION,
      newState: UNIT_STATES.REPAIR,
      actor: 'Rosa Quispe (Taller/Lavandería)',
      actorRole: 'Lavandería y reparación',
      timestamp: nowIso,
      notes: 'Refuerzo de costura en pretina de pollera.',
      referenceId: 'rep_02',
    },
    {
      id: 'mov_04',
      unitId: 'u_pas_3',
      unitCode: 'PAS-003',
      modelId: 'mod_pastor',
      movementType: MOVEMENT_TYPES.RETURNED,
      previousState: UNIT_STATES.RENTED,
      newState: UNIT_STATES.INSPECTION,
      actor: 'Carlos Paredes (Almacén)',
      actorRole: 'Almacén',
      timestamp: yesterdayIso,
      notes: 'Devolución parcial ALQ-0002 en buen estado; pasa a revisión.',
      referenceId: 'ren_02',
    },
    {
      id: 'mov_05',
      unitId: 'u_cen_2',
      unitCode: 'CEN-002',
      modelId: 'mod_cenicienta',
      movementType: MOVEMENT_TYPES.RESERVED,
      previousState: UNIT_STATES.AVAILABLE,
      newState: UNIT_STATES.RESERVED,
      actor: 'Lucía Mendoza (Atención)',
      actorRole: 'Atención al cliente',
      timestamp: yesterdayIso,
      notes: 'Reserva confirmada RES-0001 para Colegio Santa Rosa.',
      referenceId: 'res_01',
    },
    {
      id: 'mov_06',
      unitId: 'u_bln_2',
      unitCode: 'BLN-002',
      modelId: 'mod_blancanieves',
      movementType: MOVEMENT_TYPES.HANDOVER,
      previousState: UNIT_STATES.AVAILABLE,
      newState: UNIT_STATES.RENTED,
      actor: 'Carlos Paredes (Almacén)',
      actorRole: 'Almacén',
      timestamp: yesterdayIso,
      notes: 'Entrega física registrada para alquiler ALQ-0001.',
      referenceId: 'ren_01',
    },
  ];

  const settings = {
    prepBufferDays: 1,
    pendingBlocksAvailability: false,
    activeProfileId: 'admin',
  };

  return {
    categories,
    subcategories,
    sizes,
    models,
    units,
    reservations,
    rentals,
    laundry,
    repairs,
    movements,
    settings,
  };
}
