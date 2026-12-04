import React, { useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  Minus,
  X,
  XCircle,
} from 'lucide-react';
import type { NivelCompetencia, StatusTone } from '../../types/cokam';
import type { VisitChecksResult } from '../../utils/calculations';
import { fmtMonth, monthOf, shiftMonth, slug, today } from '../../utils/dates';

const TONE_STYLES: Record<StatusTone, { text: string; Icon: React.FC<{ className?: string }> }> = {
  ok: { text: 'text-emerald-700 dark:text-emerald-400', Icon: CheckCircle2 },
  bad: { text: 'text-rose-700 dark:text-rose-400', Icon: XCircle },
  warn: { text: 'text-amber-700 dark:text-amber-400', Icon: AlertTriangle },
  curso: { text: 'text-sky-700 dark:text-sky-400', Icon: Clock },
  na: { text: 'text-slate-500 dark:text-slate-400', Icon: Minus },
};

const ST_DEFAULT: Record<StatusTone, string> = {
  ok: 'Cumple',
  bad: 'No cumple',
  warn: 'Medio',
  curso: 'En curso',
  na: 'Sin dato',
};

/** Clean unboxed semantic status text paired with an accessible icon (Zero-Pill discipline) */
export const StatusText: React.FC<{
  tone: StatusTone;
  label?: string;
  hideIcon?: boolean;
  className?: string;
}> = ({ tone, label, hideIcon = false, className = '' }) => {
  const { text, Icon } = TONE_STYLES[tone];
  return (
    <span className={`inline-flex items-center gap-1.5 text-xs font-medium whitespace-nowrap tabular-nums ${text} ${className}`}>
      {!hideIcon && <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />}
      <span>{tone === 'na' && !label ? ST_DEFAULT.na : label || ST_DEFAULT[tone]}</span>
    </span>
  );
};

const NIVEL_MAP: Record<NivelCompetencia, { tone: StatusTone; text: string }> = {
  basico: { tone: 'bad', text: 'Básico · no cumple' },
  competente: { tone: 'ok', text: 'Competente · cumple' },
  experto: { tone: 'curso', text: 'Experto' },
};

export const NivelText: React.FC<{ nivel: NivelCompetencia }> = ({ nivel }) => (
  <StatusText tone={NIVEL_MAP[nivel].tone} label={NIVEL_MAP[nivel].text} />
);

export const StatTile: React.FC<{
  value: React.ReactNode;
  label: string;
  tone?: 'default' | 'good' | 'alert';
}> = ({ value, label, tone = 'default' }) => {
  const valColor =
    tone === 'good'
      ? 'text-emerald-700 dark:text-emerald-400'
      : tone === 'alert'
        ? 'text-amber-700 dark:text-amber-400'
        : 'text-slate-900 dark:text-slate-50';
  return (
    <div className="bg-white dark:bg-[#11191E] border border-slate-200 dark:border-slate-800 rounded-lg px-4 py-3.5 flex flex-col gap-1 min-w-0">
      <div className={`font-display text-2xl font-semibold tracking-tight leading-tight tabular-nums ${valColor}`}>
        {value}
      </div>
      <div className="text-xs text-slate-500 dark:text-slate-400 leading-snug">{label}</div>
    </div>
  );
};

export const MonthNavigator: React.FC<{
  month: string;
  onChange: (m: string) => void;
  action?: React.ReactNode;
}> = ({ month, onChange, action }) => {
  const isCurrent = month === monthOf(today());
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div className="flex items-center gap-2">
        <div className="inline-flex items-center bg-white dark:bg-[#11191E] border border-slate-200 dark:border-slate-800 rounded-lg p-0.5">
          <button
            type="button"
            onClick={() => onChange(shiftMonth(month, -1))}
            aria-label="Mes anterior"
            className="w-9 h-9 grid place-items-center rounded-md text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <span
            aria-live="polite"
            className="px-3 text-sm sm:text-base font-display font-semibold capitalize text-slate-900 dark:text-slate-100 min-w-[9.5rem] text-center"
          >
            {fmtMonth(month)}
          </span>
          <button
            type="button"
            onClick={() => onChange(shiftMonth(month, 1))}
            aria-label="Mes siguiente"
            className="w-9 h-9 grid place-items-center rounded-md text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
        {!isCurrent && (
          <button
            type="button"
            onClick={() => onChange(monthOf(today()))}
            className="px-3 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11191E] text-slate-700 dark:text-slate-200 hover:border-brand-500 transition-colors cursor-pointer whitespace-nowrap"
          >
            Hoy
          </button>
        )}
      </div>
      {action && <div className="flex items-center gap-2 flex-wrap">{action}</div>}
    </div>
  );
};

export const SegmentedControl: React.FC<{
  label: string;
  options: Array<{ value: string; label: string }>;
  value: string;
  onChange: (value: string) => void;
}> = ({ label, options, value, onChange }) => (
  <div
    role="group"
    aria-label={label}
    className="inline-flex flex-wrap items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800"
  >
    {options.map((opt) => {
      const active = opt.value === value;
      return (
        <button
          key={opt.value}
          type="button"
          aria-pressed={active}
          onClick={() => onChange(opt.value)}
          className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
            active
              ? 'bg-white dark:bg-[#19242B] text-slate-900 dark:text-white shadow-xs'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
          }`}
        >
          {opt.label}
        </button>
      );
    })}
  </div>
);

export const ModelAccordion: React.FC<{
  title: string;
  intro: string;
  parts: Array<{ heading: string; content: React.ReactNode }>;
}> = ({ title, intro, parts }) => {
  const storageKey = `ckam-modelo-v2-${slug(title)}`;
  const [open, setOpen] = useState<boolean>(() => {
    try {
      return localStorage.getItem(storageKey) === '1';
    } catch {
      return false;
    }
  });

  const toggle = () => {
    setOpen((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(storageKey, next ? '1' : '0');
      } catch {
        // ignore
      }
      return next;
    });
  };

  return (
    <div className="bg-white dark:bg-[#11191E] border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
      <button
        type="button"
        onClick={toggle}
        aria-expanded={open}
        className="w-full px-5 py-3.5 flex items-center justify-between gap-4 text-left hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors cursor-pointer"
      >
        <div className="min-w-0">
          <div className="text-[11px] font-medium text-brand-600 dark:text-brand-200">Guía del indicador</div>
          <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">{title}</h3>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              Regla, niveles, evidencia y competencia
            </span>
          </div>
        </div>
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-brand-600 dark:text-brand-200 shrink-0 whitespace-nowrap">
          <span>{open ? 'Ocultar' : 'Ver modelo'}</span>
          <ChevronDown className={`w-4 h-4 transition-transform duration-150 ${open ? 'rotate-180' : ''}`} />
        </span>
      </button>

      {open && (
        <div className="border-t border-slate-200 dark:border-slate-800 px-5 py-4 space-y-4">
          <p className="text-sm text-slate-600 dark:text-slate-300 max-w-4xl leading-relaxed">{intro}</p>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 pt-1">
            {parts.map((part) => (
              <div
                key={part.heading}
                className="border-t border-slate-200 dark:border-slate-800 pt-3 space-y-1.5 text-sm text-slate-700 dark:text-slate-300"
              >
                <h4 className="text-xs font-semibold text-slate-900 dark:text-slate-100">{part.heading}</h4>
                <div className="text-xs leading-relaxed text-slate-600 dark:text-slate-400">{part.content}</div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export const SectionCard: React.FC<{
  title?: React.ReactNode;
  subtitle?: React.ReactNode;
  headerRight?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}> = ({ title, subtitle, headerRight, children, className = '' }) => (
  <section
    className={`bg-white dark:bg-[#11191E] border border-slate-200 dark:border-slate-800 rounded-lg p-5 space-y-4 min-w-0 ${className}`}
  >
    {(title || headerRight) && (
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-0.5 min-w-0">
          {title && <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">{title}</h3>}
          {subtitle && <p className="text-xs text-slate-500 dark:text-slate-400">{subtitle}</p>}
        </div>
        {headerRight && <div className="flex items-center gap-2 flex-wrap">{headerRight}</div>}
      </div>
    )}
    {children}
  </section>
);

export const EmptyState: React.FC<{
  title: string;
  description: string;
  action?: React.ReactNode;
}> = ({ title, description, action }) => (
  <div className="bg-white dark:bg-[#11191E] border border-slate-200 dark:border-slate-800 rounded-lg px-6 py-12 text-center flex flex-col items-center gap-3">
    <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100">{title}</h3>
    <p className="text-sm text-slate-500 dark:text-slate-400 max-w-md">{description}</p>
    {action && <div className="pt-1">{action}</div>}
  </div>
);

export const VisitCheckList: React.FC<{
  ch: VisitChecksResult;
  showPresencial: boolean;
  showSummary?: boolean;
}> = ({ ch, showPresencial, showSummary = true }) => {
  const items: Array<[boolean, string]> = [
    ...(showPresencial ? ([[ch.presencial, 'Presencial']] as Array<[boolean, string]>) : []),
    [ch.contacto, 'Contacto del mapa'],
    [ch.aprendizaje, 'Aprendizaje'],
    [ch.proximo, 'Próximo paso'],
    [ch.aTiempo, 'Registro ≤7 d'],
  ];
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
      {items.map(([ok, lbl]) => (
        <span
          key={lbl}
          className={`inline-flex items-center gap-1 ${
            ok ? 'text-emerald-700 dark:text-emerald-400' : 'text-rose-700 dark:text-rose-400'
          }`}
        >
          {ok ? <Check className="w-3.5 h-3.5" /> : <X className="w-3.5 h-3.5" />}
          <span>{lbl}</span>
        </span>
      ))}
      {showPresencial && showSummary && (
        <span className="text-slate-300 dark:text-slate-700" aria-hidden="true">
          ·
        </span>
      )}
      {showPresencial && showSummary && (
        <StatusText tone={ch.efectiva ? 'ok' : 'bad'} label={ch.efectiva ? 'Visita efectiva' : 'No efectiva'} hideIcon />
      )}
    </div>
  );
};

export const InfoBanner: React.FC<{
  tone?: 'info' | 'warn';
  children: React.ReactNode;
  action?: React.ReactNode;
}> = ({ tone = 'info', children, action }) => (
  <div
    className={`rounded-lg border px-4 py-3 text-xs sm:text-sm flex flex-wrap items-center justify-between gap-3 ${
      tone === 'warn'
        ? 'bg-amber-50/70 dark:bg-amber-950/25 border-amber-200 dark:border-amber-900/60 text-amber-900 dark:text-amber-200'
        : 'bg-brand-50/80 dark:bg-brand-900/30 border-brand-200/80 dark:border-brand-800/60 text-slate-800 dark:text-slate-200'
    }`}
  >
    <div className="min-w-0 leading-relaxed">{children}</div>
    {action && <div className="shrink-0">{action}</div>}
  </div>
);

export const Btn: React.FC<
  React.ButtonHTMLAttributes<HTMLButtonElement> & {
    variant?: 'primary' | 'secondary' | 'ok' | 'danger' | 'ghost';
    size?: 'sm' | 'md';
  }
> = ({ variant = 'secondary', size = 'md', className = '', type = 'button', ...props }) => {
  const sizeCls = size === 'sm' ? 'px-3 py-1.5 text-xs' : 'px-4 py-2 text-xs sm:text-sm';
  const variantCls = {
    primary:
      'bg-brand-600 hover:bg-brand-700 text-white border border-brand-600 dark:bg-brand-500 dark:hover:bg-brand-600 dark:border-brand-500',
    secondary:
      'bg-white hover:bg-slate-50 text-slate-800 border border-slate-200 dark:bg-[#162026] dark:hover:bg-slate-800 dark:text-slate-100 dark:border-slate-700',
    ok: 'bg-emerald-700 hover:bg-emerald-800 text-white border border-emerald-700',
    danger:
      'bg-white hover:bg-rose-50 text-rose-700 border border-rose-300 dark:bg-transparent dark:hover:bg-rose-950/40 dark:text-rose-400 dark:border-rose-800',
    ghost: 'bg-transparent hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 border border-transparent',
  }[variant];

  return (
    <button
      type={type}
      className={`inline-flex items-center justify-center gap-1.5 font-medium rounded-lg transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${sizeCls} ${variantCls} ${className}`}
      {...props}
    />
  );
};

export const Field: React.FC<{
  label: string;
  htmlFor?: string;
  hint?: string;
  children: React.ReactNode;
}> = ({ label, htmlFor, hint, children }) => (
  <div className="flex flex-col gap-1.5">
    <label htmlFor={htmlFor} className="text-xs font-medium text-slate-700 dark:text-slate-300">
      {label}
    </label>
    {children}
    {hint && <span className="text-[11px] text-slate-500 dark:text-slate-400 leading-snug">{hint}</span>}
  </div>
);

export const inputCls =
  'w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1418] px-3 py-2 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:border-brand-500 focus:bg-white dark:focus:bg-[#11191E] disabled:opacity-60 transition-colors';

export const ToastHost: React.FC<{ toasts: Array<{ id: string; message: string }> }> = ({ toasts }) => {
  if (!toasts.length) return null;
  return (
    <div
      aria-live="polite"
      className="fixed bottom-5 left-1/2 -translate-x-1/2 z-[70] flex flex-col items-center gap-2 pointer-events-none px-4 w-full max-w-md"
    >
      {toasts.map((t) => (
        <div
          key={t.id}
          role="status"
          className="px-4 py-2.5 rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-xs sm:text-sm font-medium shadow-lg pointer-events-auto"
        >
          {t.message}
        </div>
      ))}
    </div>
  );
};
