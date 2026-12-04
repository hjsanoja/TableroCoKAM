export type TabId =
  | 'tablero'
  | 'programacion'
  | 'apego'
  | 'presencia'
  | 'contactos'
  | 'blancos'
  | 'reviews'
  | 'meta'
  | 'mapas'
  | 'modelo';

export type ActivityTypeId =
  | 'visita_titular'
  | 'visita_respaldo'
  | 'contacto'
  | 'plan'
  | 'review'
  | 'qbr'
  | 'celula'
  | 'negociacion'
  | 'otra';

export type ActivityStatus = 'programada' | 'aprobada' | 'movida' | 'cambio' | 'noprog';
export type StatusTone = 'ok' | 'bad' | 'warn' | 'curso' | 'na';
export type NivelCompetencia = 'basico' | 'competente' | 'experto';
export type Modalidad = 'presencial' | 'virtual' | 'llamada';
export type NivelJerarquico = 'directivo' | 'tactico' | 'operativo';
export type RolCompra = 'decide' | 'influye' | 'usa' | 'coach';
export type Actitud = 'promotor' | 'pasivo' | 'detractor' | 'desconocida';
export type Influencia = 'alta' | 'media' | 'baja';
export type SesionTipo = 'review' | 'qbr';
export type AsistenciaEstado = 'presente' | 'tarde' | 'justificada' | 'ausente' | 'pendiente' | 'sinregistro' | 'cancelada';
export type UnidadNegocioId = 'ap' | 'otc' | 'gen';
export type ProbabilidadId = 'alta' | 'media' | 'baja';
export type WhiteSpaceEstado = 'fuerte' | 'bajo' | 'blanco' | 'competencia' | 'na' | 'sindato';

export interface KamProfile {
  titular: string;
  respaldada: string;
  alta: string;
}

export interface ActivityRecord {
  fecha: string;
  hora: string;
  mes: string;
  tipo: ActivityTypeId;
  cuenta: string;
  objetivo: string;
  contacto: string;
  creado: string;
  noProgramada?: boolean;
  hecha?: boolean;
  hechaEn?: string;
  modalidad?: Modalidad;
  contactos?: string[];
  aprendizaje?: string;
  resultado?: string;
  proximo?: string;
  proximoFecha?: string;
}

export interface MoveHistoryStep {
  de: string;
  deHora: string;
  a: string;
  aHora: string;
  motivo: string;
  req: string;
  por: string;
  en: string;
}

export interface OfficialRecord {
  kam: string;
  fecha: string;
  hora: string;
  mes: string;
  tipo: ActivityTypeId;
  cuenta: string;
  objetivo: string;
  contacto: string;
  fechaOriginal: string;
  horaOriginal: string;
  movida: boolean;
  historial: MoveHistoryStep[];
  aprobadoPor: string;
  aprobadoEn: string;
}

export interface ChangeRequest {
  act: string;
  de: string;
  deHora: string;
  a: string;
  aHora: string;
  motivo: string;
  creado: string;
}

export interface ChangeDecision {
  estado: 'aprobada' | 'rechazada';
  comentario: string;
  kam: string;
  act: string;
  por: string;
  en: string;
}

export interface ResolvedChangeRequest extends ChangeRequest {
  id: string;
  kam: string;
  dec: ChangeDecision | null;
}

export interface MergedActivity {
  id: string;
  kam: string;
  k?: ActivityRecord;
  o?: OfficialRecord;
  estado: ActivityStatus;
  pending: ResolvedChangeRequest | null;
  fecha: string;
  hora: string;
  mes: string;
  tipo: ActivityTypeId;
  cuenta: string;
  objetivo: string;
  contacto: string;
  hecha: boolean;
  resultado?: string;
  sinRegistro: boolean;
}

export interface ContactRecord {
  cuenta: string;
  cargo: string;
  nombre: string;
  area: string;
  nivel: NivelJerarquico;
  rol: RolCompra;
  actitud: Actitud | 'aliado' | 'neutral';
  influencia: Influencia;
  nota?: string;
  baja?: boolean;
  bajaEn?: string;
  creadoPor: string;
  creadoEn: string;
  actualizadoPor?: string;
  actualizadoEn?: string;
}

export interface EnrichedContact extends Omit<ContactRecord, 'actitud'> {
  id: string;
  actitud: Actitud;
  last: string | null;
  dias: number | null;
  completo: boolean;
  activo: boolean;
  porVencer: boolean;
  kams: Set<string>;
  fuente: 'nps' | 'estimada' | 'none';
  nps: number | null;
  csat: number | null;
  encFecha: string | null;
}

export interface SurveyRecord {
  contacto: string;
  fecha: string;
  nps: number;
  csat?: number;
  canal: 'presencial' | 'llamada' | 'formulario';
  comentario: string;
  por: string;
  creado: string;
}

export interface AttachmentRecord {
  id: string;
  nombre: string;
  tipo: string;
  size: number;
  por: string;
  en: string;
  dataUrl?: string;
  textContent?: string;
}

export interface SesionAcuerdo {
  texto: string;
  resp: string;
  fecha: string;
  hecho: boolean;
}

export interface SesionActa {
  resumen: string;
  minuta: string;
  adjuntos: AttachmentRecord[];
  acuerdos: SesionAcuerdo[];
  registradoPor: string;
  registradoEn: string;
}

export interface SesionRecord {
  tipo: SesionTipo;
  cuenta: string;
  fecha: string;
  hora: string;
  mes: string;
  convocados: string[];
  agenda: string;
  estado: 'convocada' | 'realizada' | 'cancelada';
  asistencia?: Record<string, 'presente' | 'tarde' | 'justificada' | 'ausente'>;
  clienteAsistentes?: string[];
  acta?: SesionActa;
  historial?: Array<{ de: string; a: string; por: string; en: string }>;
  creadoPor: string;
  creadoEn: string;
  canceladaEn?: string;
}

export interface SesionWithId extends SesionRecord {
  id: string;
}

export interface AbsenceNotice {
  motivo: string;
  en: string;
}

export interface CommitmentMark {
  hecho: boolean;
  en: string;
}

export interface VentaUnidad {
  meta: number;
  real: number;
}

export interface VentaRecord {
  cuenta?: string;
  celula?: string;
  mes: string;
  un?: Partial<Record<UnidadNegocioId, VentaUnidad>>;
  meta: number;
  real: number;
  diasCredito?: number;
  diasCalle?: number;
  fillMeta?: number;
  fillReal?: number;
  por: string;
  en: string;
}

export interface WhiteSpaceCell {
  un: UnidadNegocioId;
  region: string;
  ventaCat: number | '';
  ventaLS: number | '';
  partEsperada: number | '';
  estadoManual: '' | 'blanco' | 'competencia' | 'na';
  motivo: string;
  probabilidad: '' | ProbabilidadId;
  nota: string;
  actualizadoPor: string;
  actualizadoEn: string;
}

export interface OpportunityRecord {
  titulo: string;
  celda: string;
  tamano: number | '';
  probabilidad: ProbabilidadId;
  paso: string;
  contacto: string;
  resp: string;
  fecha: string;
  estado: 'abierta' | 'ganada' | 'perdida';
  creadoPor: string;
  creadoEn: string;
  actualizadoEn: string;
}

export interface OpportunityWithId extends OpportunityRecord {
  id: string;
}

export interface AccountMetaDoc {
  cuenta: string;
  regiones: string[];
  ultimaRevision?: {
    fecha: string;
    por: string;
  };
}

export interface MetaWeights {
  ventas: number;
  cobranza: number;
  logistica: number;
}

export interface CelulaResponsables {
  ventas: string;
  cobranza: string;
  logistica: string;
}

export interface CoKamDataset {
  kams: Record<string, KamProfile>;
  acts: Record<string, Record<string, ActivityRecord>>;
  reqs: Record<string, Record<string, ChangeRequest>>;
  ofi: Record<string, OfficialRecord>;
  dec: Record<string, ChangeDecision>;
  ventas: Record<string, VentaRecord>;
  contactos: Record<string, Record<string, ContactRecord>>;
  enc: Record<string, Record<string, SurveyRecord>>;
  ses: Record<string, SesionRecord>;
  aus: Record<string, Record<string, AbsenceNotice>>;
  cmp: Record<string, Record<string, CommitmentMark>>;
  blancos: Record<string, Record<string, WhiteSpaceCell>>;
  opps: Record<string, Record<string, OpportunityRecord>>;
  accDocs: Record<string, AccountMetaDoc>;
  cfg: {
    meta: MetaWeights;
    celulas: Record<string, CelulaResponsables>;
  };
}

export const EX_USERS: Array<{ id: string; name: string; role: 'gerente' | 'kam' }> = [
  { id: 'ex-ger', name: 'Gerente de Cuentas', role: 'gerente' },
  { id: 'ex-nena', name: 'KAM Droguería Nena', role: 'kam' },
  { id: 'ex-cobeca', name: 'KAM Cobeca', role: 'kam' },
  { id: 'ex-farma', name: 'KAM Farmatodo', role: 'kam' },
  { id: 'ex-vital', name: 'KAM Droguería Vital', role: 'kam' },
];

export const TIPOS: Array<{ id: ActivityTypeId; n: string; color: string; ind?: string }> = [
  { id: 'visita_titular', n: 'Visita a cuenta titular', color: '#1d4e6b' },
  { id: 'visita_respaldo', n: 'Visita a cuenta respaldada', color: '#15803d', ind: 'Presencia' },
  { id: 'contacto', n: 'Reunión con contacto clave', color: '#7c3aed', ind: 'Contactos activos' },
  { id: 'plan', n: 'Actualización de plan y mapas', color: '#b45309', ind: 'Plan y mapa' },
  { id: 'review', n: 'Account review', color: '#be123c', ind: 'Reviews y QBR' },
  { id: 'qbr', n: 'QBR con el cliente', color: '#be123c', ind: 'Reviews y QBR' },
  { id: 'celula', n: 'Reunión de célula', color: '#475569' },
  { id: 'negociacion', n: 'Negociación', color: '#0369a1' },
  { id: 'otra', n: 'Otra actividad', color: '#64748b' },
];

export const TIPO_MAP = Object.fromEntries(TIPOS.map((t) => [t.id, t])) as Record<
  ActivityTypeId,
  (typeof TIPOS)[number]
>;

export const CUENTAS = ['Droguería Nena', 'Cobeca', 'Farmatodo', 'Droguería Vital', 'Otra'] as const;
export const CUENTAS_PRINCIPALES = ['Droguería Nena', 'Cobeca', 'Farmatodo', 'Droguería Vital'] as const;

export const ESTADO_LABEL: Record<ActivityStatus, { text: string; tone: StatusTone }> = {
  programada: { text: 'Por aprobar', tone: 'na' },
  aprobada: { text: 'Aprobada', tone: 'ok' },
  movida: { text: 'Movida', tone: 'curso' },
  cambio: { text: 'Cambio solicitado', tone: 'warn' },
  noprog: { text: 'No programada', tone: 'curso' },
};

export const AREAS = [
  'Compras',
  'Gerencia de categoría',
  'Trade marketing',
  'Operaciones y logística',
  'Gerencia de sucursal o zona',
  'Finanzas',
  'Dirección comercial',
] as const;

export const NIVELES: Array<[NivelJerarquico, string]> = [
  ['directivo', 'Directivo (por encima del comprador)'],
  ['tactico', 'Táctico'],
  ['operativo', 'Operativo'],
];

export const ROLES: Array<[RolCompra, string]> = [
  ['decide', 'Decide'],
  ['influye', 'Influye'],
  ['usa', 'Usa / evalúa'],
  ['coach', 'Coach (nos guía)'],
];

export const ACTITUDES: Array<[Actitud, string]> = [
  ['promotor', 'Promotor'],
  ['pasivo', 'Pasivo'],
  ['detractor', 'Detractor'],
  ['desconocida', 'Desconocida'],
];

export const INFLUENCIAS: Array<[Influencia, string]> = [
  ['alta', 'Alta'],
  ['media', 'Media'],
  ['baja', 'Baja'],
];

export const MODALIDADES: Array<[Modalidad, string]> = [
  ['presencial', 'Presencial en la cuenta'],
  ['virtual', 'Videollamada'],
  ['llamada', 'Llamada'],
];

export const CON_CONTACTO: ActivityTypeId[] = [
  'visita_titular',
  'visita_respaldo',
  'contacto',
  'negociacion',
  'qbr',
  'otra',
];

export const CONDICIONES = [
  {
    k: 'presencia' as const,
    n: 'Presencia',
    comp: '11 Trabajo en célula · 10 Proceso y CRM',
    omg: 'compromiso y proceso de ventas',
    accion: 'Fijar la visita mensual en la rutina de célula.',
  },
  {
    k: 'cont' as const,
    n: 'Contactos activos',
    comp: '3 Mapeo de poder (crítica)',
    omg: 'construcción de relaciones y no necesitar aprobación',
    accion: 'Taller de Mapa de Relacionamiento y plan de acceso por contacto.',
  },
  {
    k: 'plan' as const,
    n: 'Plan y mapa',
    comp: '1 Planificación de cuenta · 10 CRM',
    omg: 'gestión de cuentas y dominio del CRM',
    accion: 'Revisión mensual del plan con el líder.',
  },
  {
    k: 'asis' as const,
    n: 'Reviews y QBR',
    comp: '11 Célula · 9 Orquestación · 8 Credibilidad',
    omg: 'compromiso y responsabilidad',
    accion: 'Calendario de reviews y QBR fijado al inicio del trimestre.',
  },
];

export const META_COMP = {
  n: 'Meta combinada',
  comp: '4 Espacio blanco · 6 Valor y margen',
  omg: 'prospección, venta de valor, dinero y cierre',
  accion: 'Revisar el Mapa de Espacios Blancos y el pipeline ponderado de la célula.',
};

export const UNS: Array<[UnidadNegocioId, string]> = [
  ['ap', 'Atención Primaria'],
  ['otc', 'OTC'],
  ['gen', 'Genéricos'],
];

export const AREAS_CELULA: Array<['ventas' | 'cobranza' | 'logistica', string, string]> = [
  ['ventas', 'Unidades de negocio', 'Venta en valor contra meta'],
  ['cobranza', 'Tesorería', 'Cobranza: días de crédito ÷ días calle'],
  ['logistica', 'Logística', 'Nivel de servicio (fill rate) real ÷ meta'],
];

export const PESOS_DEF: MetaWeights = { ventas: 0.6, cobranza: 0.2, logistica: 0.2 };
export const REGIONES_DEF = ['Gran Caracas', 'Centro', 'Occidente', 'Oriente', 'Andes'];

export const PROB_VAL: Record<ProbabilidadId, number> = { alta: 0.7, media: 0.4, baja: 0.15 };
export const PROB_TXT: Record<ProbabilidadId, string> = {
  alta: 'Alta (70 %)',
  media: 'Media (40 %)',
  baja: 'Baja (15 %)',
};

export const MOTIVOS: Array<[string, string]> = [
  ['', 'Sin validar con la cuenta'],
  ['codificacion', 'No está codificado'],
  ['espacio', 'Sin espacio en anaquel'],
  ['quiebres', 'Quiebres de inventario'],
  ['precio', 'Precio o condiciones'],
  ['competencia', 'Acuerdo con la competencia'],
  ['otro', 'Otro'],
];

export const SES_TIPO: Record<SesionTipo, { n: string; s: string; color: string }> = {
  review: { n: 'Account review', s: 'Interna', color: '#be123c' },
  qbr: { n: 'QBR con el cliente', s: 'Con el cliente', color: '#7c3aed' },
};

export const AGENDA_DEF: Record<SesionTipo, string> = {
  review:
    'Avance del plan y meta combinada (10 min)\nOportunidades: fechas vencidas primero (15 min)\nSemáforo de riesgo (10 min)\nCompromisos internos (10 min)',
  qbr:
    'Acuerdos del trimestre (5 min)\nResultados en sus KPI: rotación, margen, fill rate (15 min)\nLo que no funcionó (10 min)\nSus prioridades del próximo trimestre (10 min)\nPlan conjunto y compromisos (10 min)',
};

export const ASIS_META: Record<AsistenciaEstado, { tone: StatusTone; short: string; label: string }> = {
  presente: { tone: 'ok', short: '✓', label: 'Presente' },
  tarde: { tone: 'warn', short: 'T', label: 'Llegó tarde' },
  justificada: { tone: 'curso', short: 'J', label: 'Ausencia justificada' },
  ausente: { tone: 'bad', short: '✕', label: 'Ausente' },
  pendiente: { tone: 'na', short: '·', label: 'Pendiente' },
  sinregistro: { tone: 'warn', short: '?', label: 'Sin registrar' },
  cancelada: { tone: 'na', short: '–', label: 'Cancelada' },
};

export function labelOf<T extends string>(arr: Array<[T, string]>, value: string | undefined): string {
  return arr.find(([k]) => k === value)?.[1] ?? '—';
}

export function normActitud(a?: string): Actitud {
  if (a === 'promotor' || a === 'pasivo' || a === 'detractor' || a === 'desconocida') return a;
  if (a === 'aliado' || a === 'neutral') return 'pasivo';
  return 'desconocida';
}
