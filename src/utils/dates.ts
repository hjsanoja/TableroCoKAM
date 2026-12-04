import type { KamProfile } from '../types/cokam';

export const MESES = [
  'enero',
  'febrero',
  'marzo',
  'abril',
  'mayo',
  'junio',
  'julio',
  'agosto',
  'septiembre',
  'octubre',
  'noviembre',
  'diciembre',
];

export const DIAS = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'];

export const pad = (n: number): string => String(n).padStart(2, '0');

export const ymd = (d: Date): string => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

export const today = (): string => ymd(new Date());

export const monthOf = (s: string): string => s.slice(0, 7);

/** Parse YYYY-MM-DD anchored at local noon to prevent DST day-shift bugs */
export const parseDate = (s: string): Date => {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1, 12, 0, 0);
};

export const fmtDate = (s?: string | null): string => {
  if (!s) return '—';
  const d = parseDate(s);
  return `${DIAS[d.getDay()]} ${d.getDate()} ${MESES[d.getMonth()].slice(0, 3)}`;
};

export const fmtMonth = (m: string): string => {
  const [y, mo] = m.split('-').map(Number);
  return `${MESES[(mo || 1) - 1]} ${y}`;
};

export const fmtMonthShort = (m: string): string => {
  const [y, mo] = m.split('-').map(Number);
  return `${MESES[(mo || 1) - 1].slice(0, 3)} ${String(y).slice(2)}`;
};

export const shiftMonth = (m: string, delta: number): string => {
  const [y, mo] = m.split('-').map(Number);
  const d = new Date(y, (mo || 1) - 1 + delta, 1, 12, 0, 0);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;
};

export const daysInMonth = (m: string): number => {
  const [y, mo] = m.split('-').map(Number);
  return new Date(y, mo, 0).getDate();
};

export const lastDayOfMonth = (m: string): string => `${m}-${pad(daysInMonth(m))}`;

export const addDays = (s: string, n: number): string => {
  const d = parseDate(s);
  d.setDate(d.getDate() + n);
  return ymd(d);
};

export const daysBetween = (a: string, b: string): number => {
  return Math.round((parseDate(b).getTime() - parseDate(a).getTime()) / 86_400_000);
};

export const fmtStamp = (iso?: string | null): string => {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return `${d.getDate()} ${MESES[d.getMonth()].slice(0, 3)}, ${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

export const fmtPct = (v: number): string =>
  `${(Math.round(v * 1000) / 10).toLocaleString('es-VE', {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  })} %`;

export const fmtPct0 = (v: number | null | undefined): string =>
  v == null ? '—' : `${Math.round(v * 100)} %`;

export const fmtNum = (v: number): string => Math.round(v).toLocaleString('es-VE');

export const fmtSize = (bytes: number): string =>
  bytes >= 1_048_576
    ? `${(bytes / 1_048_576).toFixed(1).replace('.', ',')} MB`
    : `${Math.max(1, Math.round(bytes / 1024))} KB`;

export const newId = (): string => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

/** Unicode-safe slug stripping combining diacritics properly */
export const slug = (s: string): string =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^A-Za-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .toLowerCase();

export const celulaOf = (p?: KamProfile | null): string =>
  p && p.titular && p.respaldada ? [p.titular, p.respaldada].sort().join(' · ') : '';

export const refDate = (month: string): string => {
  const t = today();
  return month >= monthOf(t) ? t : lastDayOfMonth(month);
};

export const workday = (m: string, day: number): string => {
  const [y, mo] = m.split('-').map(Number);
  const clamped = Math.min(day, daysInMonth(m));
  let dt = new Date(y, mo - 1, clamped, 12, 0, 0);
  while (dt.getDay() === 0 || dt.getDay() === 6) dt.setDate(dt.getDate() + 1);
  if (dt.getMonth() !== mo - 1) {
    dt = new Date(y, mo - 1, clamped, 12, 0, 0);
    while (dt.getDay() === 0 || dt.getDay() === 6) dt.setDate(dt.getDate() - 1);
  }
  return ymd(dt);
};

export const prevWorkday = (s: string): string => {
  const dt = parseDate(s);
  dt.setDate(dt.getDate() - 1);
  while (dt.getDay() === 0 || dt.getDay() === 6) dt.setDate(dt.getDate() - 1);
  return ymd(dt);
};
