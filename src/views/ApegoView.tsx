import React, { useMemo } from 'react';
import { useCoKam } from '../context/CoKamContext';
import { TIPOS, TIPO_MAP, type StatusTone } from '../types/cokam';
import { apegoOf, apegoTone, kamIds, nameOf, sumApego } from '../utils/calculations';
import { fmtDate, fmtMonth, fmtMonthShort, fmtPct0, monthOf, shiftMonth, today } from '../utils/dates';
import { Btn, EmptyState, ModelAccordion, MonthNavigator, SectionCard, StatTile, StatusText } from '../components/ui/Primitives';

const BAR_TONE: Record<StatusTone, string> = {
  ok: 'bg-emerald-600 dark:bg-emerald-500',
  warn: 'bg-amber-500',
  bad: 'bg-rose-600 dark:bg-rose-500',
  curso: 'bg-sky-500',
  na: 'bg-slate-200 dark:bg-slate-800',
};

export const ApegoView: React.FC = () => {
  const { ds, month, setMonth, userId, isGerente, openDrawer } = useCoKam();
  const ids = useMemo(() => (isGerente ? kamIds(ds) : ds.kams[userId] ? [userId] : []), [ds, isGerente, userId]);

  const data = useMemo(() => {
    const rows = ids.map((u) => ({ u, r: apegoOf(ds, u, month) }));
    const tot = sumApego(rows.map((x) => x.r));
    const ms = [-5, -4, -3, -2, -1, 0].map((k) => shiftMonth(month, k));

    const tipos = TIPOS.map((tp) => {
      const its = rows.flatMap(({ r }) => r.items.filter((i) => i.a.tipo === tp.id));
      const n = (c: 'fecha' | 'reprog' | 'no' | 'pend') => its.filter((i) => i.c === c).length;
      const venc = n('fecha') + n('reprog') + n('no');
      return {
        tp,
        total: its.length,
        fecha: n('fecha'),
        no: n('no'),
        apego: venc ? n('fecha') / venc : null,
      };
    }).filter((x) => x.total > 0);

    const misses = rows
      .flatMap(({ u, r }) => r.items.filter((i) => i.c === 'no').map((i) => ({ u, a: i.a })))
      .sort((x, y) => x.a.fecha.localeCompare(y.a.fecha));

    return { rows, tot, ms, tipos, misses };
  }, [ds, ids, month]);

  const open = month >= monthOf(today());

  return (
    <div className="space-y-6">
      <MonthNavigator month={month} onChange={setMonth} />

      <ModelAccordion
        title="Apego al plan"
        intro="Mide si el KAM ejecuta lo que planificó cuando lo planificó. Separa lo cumplido en fecha, lo movido con aprobación, lo no realizado y el trabajo fuera del plan."
        parts={[
          {
            heading: 'Apego al plan',
            content: (
              <p>
                <strong className="text-slate-900 dark:text-slate-100">
                  Realizadas en fecha planificada ÷ planificadas vencidas.
                </strong>{' '}
                Las futuras aún no cuentan.
              </p>
            ),
          },
          {
            heading: 'Cumplimiento del plan',
            content: (
              <p>
                <strong className="text-slate-900 dark:text-slate-100">
                  (En fecha + reprogramadas con aprobación) ÷ planificadas vencidas.
                </strong>{' '}
                Muestra cuánto del plan se completó aunque cambiara el día.
              </p>
            ),
          },
          {
            heading: 'Clasificación',
            content: (
              <ul className="list-disc pl-4 space-y-1">
                <li>En fecha: realizada sin cambio de fecha</li>
                <li>Reprogramada: movida con aprobación del gerente y realizada</li>
                <li>No realizada: fecha vencida sin registro</li>
                <li>No programada: fuera del plan (no entra en la fórmula)</li>
              </ul>
            ),
          },
          {
            heading: 'Umbrales (propuesta)',
            content: (
              <div className="flex flex-wrap gap-3">
                <StatusText tone="ok" label="≥90 %" />
                <StatusText tone="warn" label="80–89 %" />
                <StatusText tone="bad" label="<80 %" />
              </div>
            ),
          },
          {
            heading: 'Mes de imputación',
            content: <p>Cada actividad cuenta en el mes en que se planificó originalmente, aunque se haya movido.</p>,
          },
          {
            heading: 'Competencia',
            content: (
              <p>
                10 Disciplina de proceso y 1 Planificación de cuenta. Alto trabajo no programado indica plan débil, no
                falta de esfuerzo.
              </p>
            ),
          },
        ]}
      />

      {!ids.length ? (
        <EmptyState
          title={isGerente ? 'Todavía no hay KAM registrados' : 'Indica tus cuentas en Programación'}
          description="El apego se calcula automáticamente con la programación de cada KAM."
        />
      ) : (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-3.5">
            <StatTile
              value={fmtPct0(data.tot.apego)}
              label={`${isGerente ? 'Apego equipo' : 'Mi apego'} (${data.tot.fecha}/${data.tot.venc})`}
              tone={data.tot.apego == null ? 'default' : data.tot.apego >= 0.9 ? 'good' : 'alert'}
            />
            <StatTile
              value={fmtPct0(data.tot.cumpl)}
              label="Cumplimiento (con reprogramadas)"
              tone={data.tot.cumpl == null ? 'default' : data.tot.cumpl >= 0.9 ? 'good' : 'alert'}
            />
            <StatTile value={data.tot.no} label="No realizadas" tone={data.tot.no > 0 ? 'alert' : 'good'} />
            <StatTile value={data.tot.pend} label={open ? 'Pendientes del mes' : 'Pendientes'} />
            <StatTile value={data.tot.noprog} label="Fuera del plan" />
          </div>

          <SectionCard
            title={`Planificado contra realizado · ${fmtMonth(month)}`}
            subtitle="Cada barra representa el plan del mes de un KAM; el porcentaje muestra su apego en fecha sobre actividades vencidas."
            headerRight={
              <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500">
                <span className="inline-flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-xs bg-emerald-600" /> En fecha</span>
                <span className="inline-flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-xs bg-sky-600" /> Reprogramada</span>
                <span className="inline-flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-xs bg-rose-600" /> No realizada</span>
                <span className="inline-flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-xs border border-dashed border-slate-400" /> Pendiente</span>
              </div>
            }
          >
            <div className="space-y-3.5">
              {data.rows.map(({ u, r }) => (
                <div key={u} className="grid grid-cols-1 md:grid-cols-[12rem_1fr_7.5rem] gap-2 md:gap-4 items-center">
                  <div className="min-w-0">
                    <div className="font-semibold text-sm text-slate-900 dark:text-slate-100 truncate">{nameOf(u)}</div>
                    <div className="text-xs text-slate-500">
                      {r.total} planificadas{r.noprog > 0 ? ` · ${r.noprog} fuera de plan` : ''}
                    </div>
                  </div>
                  <div className="h-7 rounded-md bg-slate-100 dark:bg-slate-800/80 flex gap-0.5 overflow-hidden">
                    {r.total === 0 ? (
                      <span className="px-2.5 text-xs text-slate-400 self-center">Sin plan</span>
                    ) : (
                      <>
                        {r.fecha > 0 && (
                          <div style={{ flex: r.fecha }} title={`En fecha: ${r.fecha}`} className="bg-emerald-600 dark:bg-emerald-500 text-white font-mono text-xs flex items-center justify-center min-w-[1.5rem]">
                            {r.fecha}
                          </div>
                        )}
                        {r.reprog > 0 && (
                          <div style={{ flex: r.reprog }} title={`Reprogramadas: ${r.reprog}`} className="bg-sky-600 text-white font-mono text-xs flex items-center justify-center min-w-[1.5rem]">
                            {r.reprog}
                          </div>
                        )}
                        {r.no > 0 && (
                          <div style={{ flex: r.no }} title={`No realizadas: ${r.no}`} className="bg-rose-600 text-white font-mono text-xs flex items-center justify-center min-w-[1.5rem]">
                            {r.no}
                          </div>
                        )}
                        {r.pend > 0 && (
                          <div style={{ flex: r.pend }} title={`Pendientes: ${r.pend}`} className="border border-dashed border-slate-400/70 text-slate-600 dark:text-slate-300 font-mono text-xs flex items-center justify-center min-w-[1.5rem]">
                            {r.pend}
                          </div>
                        )}
                      </>
                    )}
                  </div>
                  <div className="flex md:flex-col md:items-end justify-between gap-1">
                    <StatusText tone={apegoTone(r.apego)} label={fmtPct0(r.apego)} />
                    <span className="text-[11px] text-slate-500 font-mono">cumpl. {fmtPct0(r.cumpl)}</span>
                  </div>
                </div>
              ))}
            </div>
          </SectionCard>

          <SectionCard title="Detalle por KAM y tendencia (6 meses)">
            <div className="overflow-x-auto thin-scroll -mx-5 px-5">
              <table className="w-full min-w-[820px] border-collapse text-sm">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-left text-xs font-medium text-slate-500">
                    <th className="py-2 pr-3">KAM</th>
                    <th className="py-2 px-2 text-right">Planif.</th>
                    <th className="py-2 px-2 text-right">Vencidas</th>
                    <th className="py-2 px-2 text-right">En fecha</th>
                    <th className="py-2 px-2 text-right">Reprog.</th>
                    <th className="py-2 px-2 text-right">No real.</th>
                    <th className="py-2 px-2 text-right">Fuera plan</th>
                    <th className="py-2 px-2">Apego</th>
                    <th className="py-2 px-2">Cumpl.</th>
                    <th className="py-2 pl-2">Últimos 6 meses</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {data.rows.map(({ u, r }) => (
                    <tr key={u}>
                      <td className="py-2.5 pr-3 font-medium text-slate-900 dark:text-slate-100">{nameOf(u)}</td>
                      <td className="py-2.5 px-2 text-right font-mono text-xs tabular-nums">{r.total}</td>
                      <td className="py-2.5 px-2 text-right font-mono text-xs tabular-nums">{r.venc}</td>
                      <td className="py-2.5 px-2 text-right font-mono text-xs tabular-nums">{r.fecha}</td>
                      <td className="py-2.5 px-2 text-right font-mono text-xs tabular-nums">{r.reprog}</td>
                      <td className={`py-2.5 px-2 text-right font-mono text-xs tabular-nums ${r.no > 0 ? 'font-semibold text-rose-600 dark:text-rose-400' : ''}`}>
                        {r.no}
                      </td>
                      <td className="py-2.5 px-2 text-right font-mono text-xs tabular-nums">{r.noprog}</td>
                      <td className="py-2.5 px-2"><StatusText tone={apegoTone(r.apego)} label={fmtPct0(r.apego)} /></td>
                      <td className="py-2.5 px-2"><StatusText tone={apegoTone(r.cumpl)} label={fmtPct0(r.cumpl)} hideIcon /></td>
                      <td className="py-2.5 pl-2">
                        <div className="flex items-end gap-1 h-9">
                          {data.ms.map((m) => {
                            const p = apegoOf(ds, u, m).apego;
                            return (
                              <div key={m} className="flex flex-col items-center justify-end h-full w-4 gap-0.5" title={`${fmtMonth(m)}: ${fmtPct0(p)}`}>
                                <div className="w-2.5 flex-1 flex items-end">
                                  <span
                                    style={{ height: `${p == null ? 10 : Math.max(12, p * 100)}%` }}
                                    className={`w-full rounded-t-[2px] ${BAR_TONE[apegoTone(p)]}`}
                                  />
                                </div>
                                <span className="text-[9px] text-slate-400 uppercase">{fmtMonthShort(m).slice(0, 3)}</span>
                              </div>
                            );
                          })}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </SectionCard>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-start">
            <SectionCard title="Apego por tipo de actividad">
              <div className="overflow-x-auto thin-scroll -mx-5 px-5">
                <table className="w-full min-w-[400px] border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-slate-800 text-left text-xs font-medium text-slate-500">
                      <th className="py-2 pr-3">Tipo</th>
                      <th className="py-2 px-2 text-right">Planif.</th>
                      <th className="py-2 px-2 text-right">En fecha</th>
                      <th className="py-2 px-2 text-right">No real.</th>
                      <th className="py-2 pl-2">Apego</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {data.tipos.map((x) => (
                      <tr key={x.tp.id}>
                        <td className="py-2.5 pr-3">
                          <div className="font-medium text-slate-900 dark:text-slate-100 text-xs sm:text-sm">{x.tp.n}</div>
                          {x.tp.ind && <div className="text-[11px] text-slate-500">{x.tp.ind}</div>}
                        </td>
                        <td className="py-2.5 px-2 text-right font-mono text-xs tabular-nums">{x.total}</td>
                        <td className="py-2.5 px-2 text-right font-mono text-xs tabular-nums">{x.fecha}</td>
                        <td className="py-2.5 px-2 text-right font-mono text-xs tabular-nums">{x.no}</td>
                        <td className="py-2.5 pl-2"><StatusText tone={apegoTone(x.apego)} label={fmtPct0(x.apego)} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </SectionCard>

            <SectionCard title="Actividades vencidas sin realizar">
              {data.misses.length === 0 ? (
                <p className="text-sm text-slate-500">Todo lo planificado con fecha vencida se realizó.</p>
              ) : (
                <div className="space-y-2.5">
                  {data.misses.map(({ u, a }) => (
                    <div
                      key={`${u}-${a.id}`}
                      className="rounded-lg border border-slate-200 dark:border-slate-800 p-3 flex items-start justify-between gap-3"
                    >
                      <div className="space-y-0.5 text-xs min-w-0">
                        <div className="font-semibold text-slate-900 dark:text-slate-100 font-mono">{fmtDate(a.fecha)}</div>
                        <div className="text-slate-700 dark:text-slate-300">
                          {isGerente ? `${nameOf(u)} · ` : ''}
                          {TIPO_MAP[a.tipo]?.n} · {a.cuenta}
                        </div>
                        {TIPO_MAP[a.tipo]?.ind && (
                          <div className="text-amber-700 dark:text-amber-400">Afecta: {TIPO_MAP[a.tipo].ind}</div>
                        )}
                      </div>
                      <Btn size="sm" onClick={() => openDrawer({ type: 'actividad', actId: a.id, kam: a.kam })}>
                        Ver
                      </Btn>
                    </div>
                  ))}
                </div>
              )}
            </SectionCard>
          </div>
        </>
      )}
    </div>
  );
};
