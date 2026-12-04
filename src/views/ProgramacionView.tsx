import React, { useMemo } from 'react';
import { Check, Plus } from 'lucide-react';
import { useCoKam } from '../context/CoKamContext';
import {
  ESTADO_LABEL,
  SES_TIPO,
  TIPO_MAP,
  type MergedActivity,
  type SesionWithId,
} from '../types/cokam';
import { actsOf, asisState, kamIds, nameOf, reqsOf, scoreOf, sesList, shortName } from '../utils/calculations';
import { fmtDate, fmtMonth, monthOf, today, ymd } from '../utils/dates';
import { DecisionFormInline } from '../components/drawers/DrawerHost';
import { Btn, EmptyState, InfoBanner, MonthNavigator, SectionCard, StatTile, StatusText } from '../components/ui/Primitives';

type CalendarItem = { kind: 'act'; act: MergedActivity } | { kind: 'ses'; ses: SesionWithId };

const STATUS_DOT: Record<MergedActivity['estado'], string> = {
  programada: 'bg-slate-400',
  aprobada: 'bg-emerald-600',
  movida: 'bg-sky-600',
  cambio: 'bg-amber-500',
  noprog: 'bg-sky-600',
};

export const ProgramacionView: React.FC = () => {
  const {
    ds,
    month,
    setMonth,
    userId,
    isGerente,
    filterKam,
    setFilterKam,
    openDrawer,
    approveMonth,
    decideReq,
  } = useCoKam();

  const kids = useMemo(() => kamIds(ds), [ds]);
  const hasProf = Boolean(ds.kams[userId]);
  const t = today();

  const activeFilter = filterKam !== 'todos' && !ds.kams[filterKam] ? 'todos' : filterKam;

  const calendarData = useMemo(() => {
    const acts = isGerente
      ? (activeFilter === 'todos' ? kids : [activeFilter]).flatMap((u) => actsOf(ds, u))
      : hasProf
        ? actsOf(ds, userId)
        : [];
    const ses = sesList(ds, month).filter((s) =>
      s.estado !== 'cancelada' &&
      (isGerente
        ? activeFilter === 'todos' || s.convocados.includes(activeFilter)
        : s.convocados.includes(userId)),
    );

    const byDay = new Map<string, CalendarItem[]>();
    ses.forEach((s) => {
      const arr = byDay.get(s.fecha) || [];
      arr.push({ kind: 'ses', ses: s });
      byDay.set(s.fecha, arr);
    });
    acts.forEach((a) => {
      const arr = byDay.get(a.fecha) || [];
      arr.push({ kind: 'act', act: a });
      byDay.set(a.fecha, arr);
    });

    const [y, m] = month.split('-').map(Number);
    const first = new Date(y, m - 1, 1, 12, 0, 0);
    const start = new Date(first);
    start.setDate(1 - ((first.getDay() + 6) % 7));

    const cells: Array<{ date: string; dayNum: number; out: boolean; items: CalendarItem[] }> = [];
    for (let i = 0; i < 42; i++) {
      const d = new Date(start);
      d.setDate(start.getDate() + i);
      if (i >= 35 && i % 7 === 0 && d.getMonth() !== m - 1) break;
      const dateStr = ymd(d);
      cells.push({
        date: dateStr,
        dayNum: d.getDate(),
        out: d.getMonth() !== m - 1,
        items: byDay.get(dateStr) || [],
      });
    }

    const agendaDays = [...byDay.keys()]
      .filter((d) => monthOf(d) === month)
      .sort()
      .map((date) => ({ date, items: byDay.get(date)! }));

    return { cells, agendaDays };
  }, [ds, month, isGerente, activeFilter, kids, hasProf, userId]);

  const showKamName = isGerente && activeFilter === 'todos';

  const renderCalendarItem = (item: CalendarItem, key: string) => {
    if (item.kind === 'ses') {
      const s = item.ses;
      const tp = SES_TIPO[s.tipo];
      const st = s.convocados.includes(userId) ? asisState(s, userId) : null;
      return (
        <button
          key={key}
          type="button"
          onClick={() => openDrawer({ type: 'sesion', sesId: s.id })}
          title={`${tp.n} · ${s.cuenta}`}
          className="w-full text-left rounded-md bg-brand-50 dark:bg-brand-900/35 border border-brand-200 dark:border-brand-800 px-2 py-1 text-[11px] leading-snug hover:border-brand-500 transition-colors cursor-pointer"
        >
          <div className="truncate font-semibold text-brand-800 dark:text-brand-100">
            <span className="font-mono opacity-75 mr-1">{s.hora}</span>
            {s.tipo === 'qbr' ? 'QBR' : 'Review'}
          </div>
          <div className="truncate text-slate-600 dark:text-slate-300">
            {s.cuenta}
            {st && st !== 'pendiente' ? ` · ${st}` : ''}
          </div>
        </button>
      );
    }

    const a = item.act;
    const tp = TIPO_MAP[a.tipo] || TIPO_MAP.otra;
    const missed = a.fecha < t && !a.hecha;

    return (
      <button
        key={key}
        type="button"
        onClick={() => openDrawer({ type: 'actividad', actId: a.id, kam: a.kam })}
        title={`${tp.n} · ${a.cuenta} · ${ESTADO_LABEL[a.estado].text}`}
        className={`w-full text-left rounded-md px-2 py-1 text-[11px] leading-snug transition-colors cursor-pointer border ${
          missed
            ? 'border-dashed border-rose-400 dark:border-rose-600 bg-rose-50/40 dark:bg-rose-950/20'
            : 'border-slate-200/80 dark:border-slate-800 bg-slate-50/90 dark:bg-[#162026] hover:border-brand-500'
        }`}
      >
        <div className="flex items-center gap-1 min-w-0">
          <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${STATUS_DOT[a.estado]}`} />
          {a.hecha ? (
            <Check className="w-3 h-3 text-emerald-600 dark:text-emerald-400 shrink-0" />
          ) : (
            <span className="font-mono text-[10px] text-slate-500 shrink-0">{a.hora}</span>
          )}
          <span className="truncate font-medium text-slate-800 dark:text-slate-100">
            {showKamName ? `${shortName(a.kam)} · ` : ''}
            {tp.n}
          </span>
        </div>
        <div className="truncate text-[10px] text-slate-500 dark:text-slate-400 pl-2.5">{a.cuenta}</div>
      </button>
    );
  };

  // KAM view without profile
  if (!isGerente && !hasProf) {
    return (
      <div className="space-y-5">
        <MonthNavigator month={month} onChange={setMonth} />
        <EmptyState
          title="Antes de programar, indica tus cuentas"
          description="Así tu programación aparece en el tablero y las visitas a tu cuenta respaldada cuentan para Presencia."
          action={
            <Btn variant="primary" onClick={() => openDrawer({ type: 'perfil' })}>
              Configurar mis cuentas
            </Btn>
          }
        />
      </div>
    );
  }

  // Gerente view with no KAMs
  if (isGerente && !kids.length) {
    return (
      <div className="space-y-5">
        <MonthNavigator month={month} onChange={setMonth} />
        <EmptyState
          title="Todavía no hay KAM registrados"
          description="Cuando cada KAM configure sus cuentas aparecerá su programación aquí."
        />
      </div>
    );
  }

  const kamScore = !isGerente ? scoreOf(ds, userId, month) : null;
  const kamReqs = !isGerente ? reqsOf(ds, userId) : [];
  const kamProf = !isGerente ? ds.kams[userId] : null;

  const allReqs = isGerente ? kids.flatMap((u) => reqsOf(ds, u)) : [];
  const pendReqs = allReqs.filter((r) => !r.dec).sort((a, b) => (a.creado || '').localeCompare(b.creado || ''));
  const recentDone = allReqs
    .filter((r) => r.dec)
    .sort((a, b) => (b.dec?.en || '').localeCompare(a.dec?.en || ''))
    .slice(0, 5);

  return (
    <div className="space-y-6">
      <MonthNavigator
        month={month}
        onChange={setMonth}
        action={
          isGerente ? (
            <select
              aria-label="Filtrar por KAM"
              value={activeFilter}
              onChange={(e) => setFilterKam(e.target.value)}
              className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#11191E] px-3 py-2 text-xs sm:text-sm text-slate-800 dark:text-slate-100"
            >
              <option value="todos">Todo el equipo</option>
              {kids.map((u) => (
                <option key={u} value={u}>
                  {nameOf(u)}
                </option>
              ))}
            </select>
          ) : (
            <Btn variant="primary" onClick={() => openDrawer({ type: 'programar' })}>
              <Plus className="w-4 h-4" />
              Programar actividad
            </Btn>
          )
        }
      />

      {!isGerente && kamProf && kamScore && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
            <span>
              Titular de <strong className="text-slate-800 dark:text-slate-200">{kamProf.titular}</strong> · Co-KAM de{' '}
              <strong className="text-slate-800 dark:text-slate-200">{kamProf.respaldada}</strong>
            </span>
            <button
              type="button"
              onClick={() => openDrawer({ type: 'perfil' })}
              className="text-brand-600 dark:text-brand-200 font-medium hover:underline cursor-pointer"
            >
              Cambiar cuentas
            </button>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
            <StatTile value={kamScore.total} label="Actividades del mes" />
            <StatTile
              value={kamScore.porAprobar}
              label="Por aprobar del gerente"
              tone={kamScore.porAprobar > 0 ? 'alert' : 'good'}
            />
            <StatTile value={kamReqs.filter((r) => !r.dec).length} label="Cambios pendientes" />
            <StatTile
              value={`${kamScore.visH} de ${kamScore.visN}`}
              label={`Visitas a ${kamProf.respaldada} realizadas`}
              tone={kamScore.visN > 0 ? 'good' : 'alert'}
            />
          </div>

          {kamScore.visN === 0 && month >= monthOf(t) && (
            <InfoBanner
              tone="warn"
              action={
                <Btn size="sm" variant="primary" onClick={() => openDrawer({ type: 'programar', preTipo: 'visita_respaldo' })}>
                  Programar visita
                </Btn>
              }
            >
              Aún no programas la visita mensual a <strong>{kamProf.respaldada}</strong> (indicador de Presencia).
            </InfoBanner>
          )}
        </>
      )}

      {/* Legend */}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-slate-500 dark:text-slate-400">
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-slate-400" /> Por aprobar
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-emerald-600" /> Aprobada
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-sky-600" /> Movida
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-amber-500" /> Cambio solicitado
        </span>
        <span className="inline-flex items-center gap-1.5">
          <Check className="w-3.5 h-3.5 text-emerald-600" /> Realizada
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-xs border border-dashed border-rose-500 inline-block" /> No realizada
        </span>
      </div>

      {/* Desktop Calendar Grid */}
      <div className="hidden md:block bg-white dark:bg-[#11191E] border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
        <div className="grid grid-cols-7 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60">
          {['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'].map((d) => (
            <div key={d} className="py-2 text-center text-xs font-medium text-slate-500 dark:text-slate-400">
              {d}
            </div>
          ))}
        </div>
        <div className="grid grid-cols-7 divide-x divide-y divide-slate-200/80 dark:divide-slate-800/80">
          {calendarData.cells.map((cell) => {
            const isToday = cell.date === t;
            const canQuickAdd = !isGerente && !cell.out && cell.date >= t;
            return (
              <div
                key={cell.date}
                onDoubleClick={() => {
                  if (canQuickAdd) openDrawer({ type: 'programar', preDate: cell.date });
                }}
                className={`min-h-[7.5rem] p-2 flex flex-col gap-1 min-w-0 ${
                  cell.out ? 'bg-slate-50/70 dark:bg-slate-900/35' : 'bg-white dark:bg-[#11191E]'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span
                    className={`font-mono text-xs tabular-nums ${
                      isToday
                        ? 'px-1.5 py-0.5 rounded bg-brand-600 text-white font-semibold'
                        : cell.out
                          ? 'text-slate-400 dark:text-slate-600'
                          : 'text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {cell.dayNum}
                  </span>
                  {canQuickAdd && (
                    <button
                      type="button"
                      onClick={() => openDrawer({ type: 'programar', preDate: cell.date })}
                      aria-label={`Programar el ${cell.date}`}
                      className="w-5 h-5 grid place-items-center rounded text-slate-400 hover:text-brand-600 hover:bg-slate-100 dark:hover:bg-slate-800 opacity-0 hover:opacity-100 focus:opacity-100 transition-opacity cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
                {cell.items.slice(0, 3).map((item, idx) => renderCalendarItem(item, `${cell.date}-${idx}`))}
                {cell.items.length > 3 && (
                  <button
                    type="button"
                    onClick={() =>
                      openDrawer({ type: 'dayList', date: cell.date, items: cell.items, showKam: showKamName })
                    }
                    className="text-left text-[11px] font-medium text-brand-600 dark:text-brand-200 hover:underline pt-0.5 cursor-pointer"
                  >
                    +{cell.items.length - 3} más
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Mobile Agenda View */}
      <div className="md:hidden space-y-3">
        {calendarData.agendaDays.length === 0 ? (
          <p className="text-sm text-slate-500">Sin actividades registradas en este mes.</p>
        ) : (
          calendarData.agendaDays.map((day) => (
            <div
              key={day.date}
              className="bg-white dark:bg-[#11191E] border border-slate-200 dark:border-slate-800 rounded-lg p-3.5 space-y-2"
            >
              <div className="text-xs font-semibold capitalize text-slate-800 dark:text-slate-200">
                {fmtDate(day.date)}
              </div>
              <div className="space-y-1.5">
                {day.items.map((item, idx) => renderCalendarItem(item, `mob-${day.date}-${idx}`))}
              </div>
            </div>
          ))
        )}
      </div>

      {/* Bottom Panels */}
      {isGerente ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-start">
          <SectionCard
            title={`Solicitudes de cambio${pendReqs.length ? ` (${pendReqs.length})` : ''}`}
            subtitle="Aprueba o rechaza movimientos de fecha solicitados por el equipo."
          >
            {pendReqs.length === 0 ? (
              <p className="text-xs text-slate-500">No hay cambios pendientes por aprobar.</p>
            ) : (
              <div className="space-y-4">
                {pendReqs.map((r) => {
                  const act = actsOf(ds, r.kam).find((x) => x.id === r.act);
                  return (
                    <div key={r.id} className="space-y-2">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-semibold text-slate-900 dark:text-slate-100">
                          {nameOf(r.kam)} · {act ? TIPO_MAP[act.tipo]?.n : 'Actividad'}
                        </span>
                        {act && (
                          <Btn size="sm" onClick={() => openDrawer({ type: 'actividad', actId: act.id, kam: act.kam })}>
                            Ver detalle
                          </Btn>
                        )}
                      </div>
                      <DecisionFormInline req={r} onDecide={(ok, com) => decideReq(r, ok, com)} />
                    </div>
                  );
                })}
              </div>
            )}

            {recentDone.length > 0 && (
              <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-1.5">
                <div className="text-xs font-medium text-slate-500">Últimas decisiones</div>
                {recentDone.map((r) => (
                  <div key={r.id} className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span>
                      <span className="font-medium">{nameOf(r.kam)}:</span>{' '}
                      <span className="font-mono text-slate-500">
                        <del>{fmtDate(r.de)}</del> → {fmtDate(r.a)}
                      </span>
                    </span>
                    <StatusText
                      tone={r.dec?.estado === 'aprobada' ? 'ok' : 'bad'}
                      label={r.dec?.estado === 'aprobada' ? 'Aprobado' : 'Rechazado'}
                    />
                  </div>
                ))}
              </div>
            )}
          </SectionCard>

          <SectionCard
            title={`Aprobar programación de ${fmtMonth(month)}`}
            subtitle="Al aprobar, la programación queda bloqueada y solo cambia mediante solicitud aprobada."
          >
            <div className="overflow-x-auto thin-scroll -mx-5 px-5">
              <table className="w-full min-w-[440px] border-collapse text-sm">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-left text-xs font-medium text-slate-500">
                    <th className="py-2 pr-3">KAM</th>
                    <th className="py-2 px-2 text-right">Actividades</th>
                    <th className="py-2 px-2">Visita respaldada</th>
                    <th className="py-2 pl-2 text-right">Estado</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {kids.map((u) => {
                    const s = scoreOf(ds, u, month);
                    return (
                      <tr key={u}>
                        <td className="py-2.5 pr-3 font-medium text-slate-900 dark:text-slate-100">{nameOf(u)}</td>
                        <td className="py-2.5 px-2 text-right font-mono text-xs tabular-nums">{s.total}</td>
                        <td className="py-2.5 px-2">
                          <StatusText
                            tone={s.visN > 0 ? 'ok' : 'bad'}
                            label={s.visN > 0 ? `${s.visN} programada${s.visN > 1 ? 's' : ''}` : 'Sin programar'}
                          />
                        </td>
                        <td className="py-2.5 pl-2 text-right">
                          {s.porAprobar > 0 ? (
                            <Btn size="sm" variant="primary" onClick={() => approveMonth(u, month)}>
                              Aprobar {s.porAprobar}
                            </Btn>
                          ) : (
                            <StatusText tone="ok" label="Al día" />
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </SectionCard>
        </div>
      ) : (
        kamReqs.length > 0 && (
          <SectionCard title="Mis solicitudes de cambio">
            <div className="overflow-x-auto thin-scroll -mx-5 px-5">
              <table className="w-full min-w-[560px] border-collapse text-sm">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-left text-xs font-medium text-slate-500">
                    <th className="py-2 pr-3">Cambio</th>
                    <th className="py-2 px-2">Motivo</th>
                    <th className="py-2 px-2">Estado</th>
                    <th className="py-2 pl-2">Comentario del gerente</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {kamReqs.map((r) => (
                    <tr key={r.id}>
                      <td className="py-2.5 pr-3 font-mono text-xs whitespace-nowrap">
                        <del className="text-slate-400">{fmtDate(r.de)}</del> → {fmtDate(r.a)} {r.aHora || ''}
                      </td>
                      <td className="py-2.5 px-2 text-xs text-slate-600 dark:text-slate-300">{r.motivo}</td>
                      <td className="py-2.5 px-2">
                        <StatusText
                          tone={r.dec ? (r.dec.estado === 'aprobada' ? 'ok' : 'bad') : 'warn'}
                          label={r.dec ? (r.dec.estado === 'aprobada' ? 'Aprobado' : 'Rechazado') : 'Pendiente'}
                        />
                      </td>
                      <td className="py-2.5 pl-2 text-xs text-slate-600 dark:text-slate-300">
                        {r.dec?.comentario || '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </SectionCard>
        )
      )}
    </div>
  );
};
