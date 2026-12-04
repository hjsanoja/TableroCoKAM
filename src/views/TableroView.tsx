import React, { useMemo } from 'react';
import { useCoKam } from '../context/CoKamContext';
import { CONDICIONES, META_COMP, type StatusTone } from '../types/cokam';
import {
  apegoOf,
  kamIds,
  nameOf,
  reqsOf,
  scoreOf,
  sumApego,
  trimestreOf,
  ventaOf,
} from '../utils/calculations';
import { celulaOf, daysInMonth, fmtMonth, fmtMonthShort, fmtNum, fmtPct, fmtPct0, monthOf, shiftMonth, today } from '../utils/dates';
import { Btn, EmptyState, InfoBanner, MonthNavigator, SectionCard, StatTile, StatusText } from '../components/ui/Primitives';

const CELL_DOT: Record<StatusTone, string> = {
  ok: 'bg-emerald-600 dark:bg-emerald-500',
  bad: 'bg-rose-600 dark:bg-rose-500',
  curso: 'bg-sky-500/60 dark:bg-sky-400/50',
  warn: 'bg-amber-500',
  na: 'bg-slate-200 dark:bg-slate-800',
};

const BAR_FILL: Record<StatusTone, string> = {
  ok: 'bg-emerald-600 dark:bg-emerald-500',
  warn: 'bg-amber-600 dark:bg-amber-500',
  bad: 'bg-rose-600 dark:bg-rose-500',
  curso: 'bg-brand-600 dark:bg-brand-500',
  na: 'bg-transparent',
};

export const TableroView: React.FC = () => {
  const { ds, month, setMonth, userId, isGerente, setFilterKam, setTab, openDrawer } = useCoKam();

  const ids = useMemo(
    () => (isGerente ? kamIds(ds) : ds.kams[userId] ? [userId] : []),
    [ds, isGerente, userId],
  );

  const computed = useMemo(() => {
    const rows = ids.map((u) => ({
      u,
      s: scoreOf(ds, u, month),
      tq: trimestreOf(ds, u, month),
      prof: ds.kams[u],
    }));
    const full = rows.filter((r) => r.s.cumple === 4).length;
    const ap = sumApego(ids.map((u) => apegoOf(ds, u, month)));
    const pend = ids.flatMap((u) => reqsOf(ds, u)).filter((r) => !r.dec).length;
    const cels = [...new Set(rows.map((r) => celulaOf(r.prof)).filter(Boolean))];
    const celOk = cels.filter((c) => {
      const p = ventaOf(ds, c, month)?.pct;
      return p != null && p >= 1;
    }).length;

    const issues: Array<{ u: string; title: string; comp: string; omg: string; accion: string; det?: string }> = [];
    rows.forEach(({ u, s }) => {
      CONDICIONES.forEach((c) => {
        if (s[c.k] === 'bad') {
          const det =
            c.k === 'cont'
              ? `${s.contactos} activos, ${s.cs.areas} áreas, ${s.cs.propios} propios`
              : c.k === 'presencia'
                ? s.pz.visitas.length
                  ? `${s.pz.visitas.length} visita(s), ninguna efectiva`
                  : 'sin visita'
                : c.k === 'asis'
                  ? `${s.revH} de ${s.revN} sesiones`
                  : undefined;
          issues.push({ u, title: c.n, comp: c.comp, omg: c.omg, accion: c.accion, det });
        }
      });
      if (s.metaSt === 'bad' || s.metaSt === 'warn') {
        issues.push({
          u,
          title: META_COMP.n,
          comp: META_COMP.comp,
          omg: META_COMP.omg,
          accion: META_COMP.accion,
          det: s.meta != null ? fmtPct(s.meta) : undefined,
        });
      }
    });

    return { rows, full, ap, pend, cels, celOk, issues };
  }, [ds, ids, month]);

  const open = month >= monthOf(today());

  if (!ids.length) {
    return (
      <div className="space-y-5">
        <MonthNavigator month={month} onChange={setMonth} />
        <EmptyState
          title={isGerente ? 'Todavía no hay KAM registrados' : 'Indica tus cuentas para ver tu tablero'}
          description={
            isGerente
              ? 'El tablero se actualiza automáticamente con la programación de cada KAM.'
              : 'Ve a Programación e indica de qué cuenta eres titular y cuál respaldas.'
          }
          action={
            <Btn variant="primary" onClick={() => setTab('programacion')}>
              Ir a Programación
            </Btn>
          }
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <MonthNavigator
        month={month}
        onChange={setMonth}
        action={
          isGerente ? (
            <Btn onClick={() => openDrawer({ type: 'ventas' })}>Registrar resultados del mes</Btn>
          ) : null
        }
      />

      {/* 4 KPI Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        <StatTile
          value={`${computed.full} de ${computed.rows.length}`}
          label="Co-KAM con las 4 conductas en el mes"
          tone={computed.full === computed.rows.length ? 'good' : open ? 'default' : 'alert'}
        />
        <StatTile
          value={fmtPct0(computed.ap.apego)}
          label={`Apego al plan (${computed.ap.fecha} de ${computed.ap.venc} en fecha)`}
          tone={computed.ap.apego == null ? 'default' : computed.ap.apego >= 0.9 ? 'good' : 'alert'}
        />
        <StatTile
          value={computed.pend}
          label="Cambios de fecha por aprobar"
          tone={computed.pend > 0 ? 'alert' : 'good'}
        />
        <StatTile
          value={`${computed.celOk} de ${computed.cels.length}`}
          label={open ? 'Células sobre meta a la fecha' : 'Células en Completo'}
          tone={computed.celOk === computed.cels.length && computed.cels.length > 0 ? 'good' : 'default'}
        />
      </div>

      {open && (
        <InfoBanner>
          Mes en curso: los indicadores aún abiertos figuran como <strong>En curso</strong> hasta que venza la fecha programada.
        </InfoBanner>
      )}

      {/* Scorecard Table */}
      <SectionCard
        title={`Scorecard Co-KAM · ${fmtMonth(month)}`}
        subtitle={`Calculado con las actividades realizadas en Programación. Una conducta paga su 25 % si cumple los 3 meses del trimestre.${
          isGerente ? ' Haz clic en un KAM para ver su programación.' : ''
        }`}
      >
        <div className="overflow-x-auto thin-scroll -mx-5 px-5">
          <table className="w-full min-w-[920px] border-collapse text-sm">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-left text-xs font-medium text-slate-500 dark:text-slate-400">
                <th className="py-2.5 pr-3">Co-KAM</th>
                {CONDICIONES.map((c) => (
                  <th key={c.k} className="py-2.5 px-2.5">
                    {c.n}
                  </th>
                ))}
                <th className="py-2.5 px-2.5">Meta célula</th>
                <th className="py-2.5 px-2.5 text-right">Conductas</th>
                <th className="py-2.5 px-2.5">Trimestre</th>
                <th className="py-2.5 pl-2.5 text-right">Bono gestión</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
              {computed.rows.map(({ u, s, tq, prof }) => (
                <tr
                  key={u}
                  onClick={
                    isGerente
                      ? () => {
                          setFilterKam(u);
                          setTab('programacion');
                        }
                      : undefined
                  }
                  className={`transition-colors ${
                    isGerente ? 'cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/40' : ''
                  }`}
                >
                  <td className="py-3 pr-3">
                    <div className="font-semibold text-slate-900 dark:text-slate-100">{nameOf(u)}</div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">
                      Respalda {prof?.respaldada || '—'}
                    </div>
                  </td>
                  <td className="py-3 px-2.5">
                    <StatusText
                      tone={s.presencia}
                      label={`${s.pz.efectivas.length} ${s.pz.efectivas.length === 1 ? 'efectiva' : 'efectivas'}`}
                    />
                  </td>
                  <td className="py-3 px-2.5">
                    <StatusText
                      tone={s.cont}
                      label={`${s.contactos}/5 · ${s.cs.areas} áreas · ${s.cs.propios} propios`}
                    />
                  </td>
                  <td className="py-3 px-2.5">
                    <StatusText
                      tone={s.plan}
                      label={s.plan === 'ok' ? 'Actualizado' : s.plan === 'bad' ? 'Pendiente' : 'En curso'}
                    />
                  </td>
                  <td className="py-3 px-2.5">
                    <StatusText tone={s.asis} label={`${s.revH} de ${s.revN}`} />
                  </td>
                  <td className="py-3 px-2.5">
                    <StatusText tone={s.metaSt} label={s.meta == null ? 'Sin dato' : fmtPct(s.meta)} />
                  </td>
                  <td className="py-3 px-2.5 text-right font-mono text-xs tabular-nums text-slate-800 dark:text-slate-200 whitespace-nowrap">
                    {s.cumple} de 4
                  </td>
                  <td className="py-3 px-2.5">
                    <div
                      title={`Filas: Presencia, Contactos, Plan, Reviews. Meses: ${tq.ms.map(fmtMonthShort).join(', ')}`}
                      className="grid grid-cols-3 gap-1 w-fit"
                    >
                      {tq.conds.flatMap((c) =>
                        c.sts.map((st, idx) => (
                          <span key={`${c.k}-${idx}`} className={`w-2.5 h-2.5 rounded-[2px] ${CELL_DOT[st]}`} />
                        )),
                      )}
                    </div>
                  </td>
                  <td className="py-3 pl-2.5 text-right font-mono font-semibold text-sm tabular-nums text-slate-900 dark:text-slate-100 whitespace-nowrap">
                    {tq.cumplidas * 25} %
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </SectionCard>

      {/* Two-Column Detail Split */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-start">
        <SectionCard
          title="Meta combinada por célula"
          subtitle="Ventas, cobranza y logística ponderadas (miles de $). Líneas guía en 90 % y 100 %."
        >
          {computed.cels.length === 0 ? (
            <p className="text-xs text-slate-500">Sin células definidas.</p>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {computed.cels.map((c) => {
                const v = ventaOf(ds, c, month);
                const ms = [shiftMonth(month, -2), shiftMonth(month, -1), month];
                const max = 1.2;
                const pv = v?.pct ?? null;
                const stt: StatusTone = !v
                  ? 'na'
                  : open
                    ? 'curso'
                    : pv != null && pv >= 1
                      ? 'ok'
                      : pv != null && pv >= 0.9
                        ? 'warn'
                        : 'bad';
                const exp = Math.min(1, Number(today().slice(8)) / daysInMonth(month));

                return (
                  <div key={c} className="py-3.5 first:pt-0 last:pb-0 space-y-2.5">
                    <div className="flex items-baseline justify-between gap-2 flex-wrap">
                      <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">{c}</span>
                      <span className="font-mono text-xs text-slate-600 dark:text-slate-400 tabular-nums">
                        {v ? `${fmtNum(v.real)} / ${fmtNum(v.meta)} mil $` : 'Sin registrar'}
                      </span>
                    </div>

                    <div className="relative h-6 rounded-md bg-slate-100 dark:bg-slate-800/80 overflow-visible">
                      <div
                        style={{ width: `${pv == null ? 0 : Math.min(pv / max, 1) * 100}%` }}
                        className={`h-full rounded-md flex items-center justify-end pr-2 font-mono text-[11px] font-medium text-white min-w-[3.4rem] transition-all ${BAR_FILL[stt]}`}
                      >
                        {pv != null ? fmtPct(pv) : ''}
                      </div>
                      <span
                        style={{ left: `${(0.9 / max) * 100}%` }}
                        title="Umbral 90 %"
                        className="absolute -top-1 -bottom-1 border-l border-dashed border-slate-500/60"
                      />
                      <span
                        style={{ left: `${(1 / max) * 100}%` }}
                        title="Meta 100 %"
                        className="absolute -top-1 -bottom-1 border-l border-dashed border-slate-900 dark:border-slate-200 opacity-70"
                      />
                      {open && v && (
                        <span
                          style={{ left: `${(exp / max) * 100}%` }}
                          title="Avance esperado a hoy"
                          className="absolute -top-1.5 -translate-x-1/2 w-0 h-0 border-l-[4px] border-r-[4px] border-t-[5px] border-l-transparent border-r-transparent border-t-slate-900 dark:border-t-slate-100"
                        />
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs">
                      {ms.map((m) => {
                        const x = ventaOf(ds, m === month ? c : c, m);
                        const p = x?.pct ?? null;
                        const sTone: StatusTone =
                          p == null ? 'na' : m >= monthOf(today()) ? 'curso' : p >= 1 ? 'ok' : p >= 0.9 ? 'warn' : 'bad';
                        return (
                          <span key={m} className="inline-flex items-center gap-1.5">
                            <span className="text-slate-500">{fmtMonthShort(m)}</span>
                            <StatusText tone={sTone} label={p == null ? '—' : fmtPct(p)} hideIcon />
                          </span>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </SectionCard>

        <SectionCard
          title="Qué trabajar según el Mapa de Competencias"
          subtitle="Brechas cerradas en el mes y su vínculo con competencias clave y evaluación OMG."
        >
          {computed.issues.length === 0 ? (
            <p className="text-sm text-slate-500 dark:text-slate-400">
              {open
                ? 'Sin brechas cerradas todavía en este mes.'
                : 'Ninguna brecha registrada en el mes. Buen desempeño del equipo.'}
            </p>
          ) : (
            <div className="space-y-3">
              {computed.issues.slice(0, 10).map((item, idx) => (
                <div
                  key={`${item.u}-${item.title}-${idx}`}
                  className="rounded-lg border border-amber-200/80 dark:border-amber-900/50 bg-amber-50/40 dark:bg-amber-950/20 px-3.5 py-3 space-y-1 text-xs"
                >
                  <div className="flex flex-wrap items-baseline gap-1.5">
                    <span className="font-semibold text-slate-900 dark:text-slate-100">{nameOf(item.u)}</span>
                    <span className="text-slate-400">·</span>
                    <span className="font-medium text-amber-800 dark:text-amber-300">{item.title}</span>
                    {item.det && <span className="text-slate-500">({item.det})</span>}
                  </div>
                  <div className="text-slate-600 dark:text-slate-300">
                    <span className="text-slate-500 dark:text-slate-400">Competencia:</span> {item.comp} ·{' '}
                    <span className="text-slate-500 dark:text-slate-400">Revisar en OMG:</span> {item.omg}
                  </div>
                  <div className="text-slate-700 dark:text-slate-200">
                    <span className="text-slate-500 dark:text-slate-400">Acción:</span> {item.accion}
                  </div>
                </div>
              ))}
            </div>
          )}
        </SectionCard>
      </div>
    </div>
  );
};
