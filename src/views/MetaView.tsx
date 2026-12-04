import React, { useMemo } from 'react';
import { SlidersHorizontal } from 'lucide-react';
import { useCoKam } from '../context/CoKamContext';
import { AREAS_CELULA, type StatusTone } from '../types/cokam';
import {
  celulasAll,
  metaCelula,
  metaNivel,
  nameOf,
  NIVEL_META_TXT,
  PAGO_META,
  pesosOf,
} from '../utils/calculations';
import { celulaOf, fmtMonth, fmtMonthShort, fmtNum, fmtPct, monthOf, shiftMonth, slug, today } from '../utils/dates';
import { Btn, EmptyState, ModelAccordion, MonthNavigator, SectionCard, StatTile, StatusText } from '../components/ui/Primitives';

const BAR_BG: Record<StatusTone, string> = {
  ok: 'bg-emerald-600 dark:bg-emerald-500',
  warn: 'bg-amber-600 dark:bg-amber-500',
  bad: 'bg-rose-600 dark:bg-rose-500',
  curso: 'bg-brand-600 dark:bg-brand-500',
  na: 'bg-slate-200 dark:bg-slate-800',
};

export const MetaView: React.FC = () => {
  const { ds, month, setMonth, userId, isGerente, openDrawer } = useCoKam();
  const w = pesosOf(ds);
  const open = month === monthOf(today());
  const ms = useMemo(() => [-5, -4, -3, -2, -1, 0].map((k) => shiftMonth(month, k)), [month]);

  const res = useMemo(() => {
    let cels = celulasAll(ds);
    if (!isGerente) {
      const mine = celulaOf(ds.kams[userId]);
      cels = cels.filter((c) => c.cel === mine);
    }
    return cels.map((c) => ({ c, r: metaCelula(ds, c, month) }));
  }, [ds, month, isGerente, userId]);

  const lvl2 = (r: ReturnType<typeof metaCelula>): StatusTone => (r.open ? metaNivel(r.proy) : r.nivel);
  const cnt = (n: StatusTone) => res.filter((x) => lvl2(x.r) === n).length;

  return (
    <div className="space-y-6">
      <MonthNavigator
        month={month}
        onChange={setMonth}
        action={
          isGerente ? (
            <Btn variant="primary" onClick={() => openDrawer({ type: 'ventas' })}>
              Registrar resultados del mes
            </Btn>
          ) : null
        }
      />

      <ModelAccordion
        title="Cumplimiento de la meta combinada de la célula"
        intro="Mide el resultado del equipo que atiende las cuentas de la célula: unidades de negocio, tesorería y logística ponderadas."
        parts={[
          {
            heading: 'Las tres áreas',
            content: (
              <ul className="list-disc pl-4 space-y-1">
                <li>Unidades de negocio: venta en valor vs. meta (AP, OTC, Genéricos)</li>
                <li>Tesorería: días de crédito ÷ días calle reales</li>
                <li>Logística: fill rate real ÷ meta</li>
              </ul>
            ),
          },
          {
            heading: 'Ponderación vigente',
            content: (
              <p>
                <strong className="text-slate-900 dark:text-slate-100">
                  {Math.round(w.ventas * 100)} % ventas, {Math.round(w.cobranza * 100)} % cobranza y{' '}
                  {Math.round(w.logistica * 100)} % logística.
                </strong>{' '}
                Cada área se topa en 120 % para evitar compensaciones artificiales.
              </p>
            ),
          },
          {
            heading: 'Niveles del Modelo',
            content: (
              <div className="space-y-1">
                <div><StatusText tone="ok" label="Completo (≥100 %)" hideIcon /> · Paga 100 % del componente.</div>
                <div><StatusText tone="warn" label="Medio (90–99 %)" hideIcon /> · Paga 50 % (propuesta).</div>
                <div><StatusText tone="bad" label="Cero (<90 %)" hideIcon /> · No paga.</div>
              </div>
            ),
          },
          {
            heading: 'Mes en curso',
            content: <p>Proyecta el cierre de venta al ritmo diario actual y calcula cuánto falta vender por día restante.</p>,
          },
          {
            heading: 'Competencias',
            content: <p>4 Espacio blanco, 6 Valor y margen, y 9 Orquestación interna con tesorería y logística.</p>,
          },
        ]}
      />

      {res.length === 0 ? (
        <EmptyState
          title="Sin células definidas"
          description="Las células se conforman automáticamente cuando los KAM definen su cuenta titular y respaldada."
        />
      ) : (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
            <StatTile value={cnt('ok')} label={open ? 'Proyectan Completo' : 'Células en Completo'} tone={cnt('ok') > 0 ? 'good' : 'default'} />
            <StatTile value={cnt('warn')} label={open ? 'Proyectan Medio' : 'En Medio'} tone={cnt('warn') > 0 ? 'alert' : 'default'} />
            <StatTile value={cnt('bad')} label={open ? 'Proyectan Cero' : 'En Cero'} tone={cnt('bad') > 0 ? 'alert' : 'good'} />
            {open && res[0].r.diasRest != null && <StatTile value={res[0].r.diasRest} label="Días restantes del mes" />}
          </div>

          {res.map(({ c, r }) => {
            const resp = ds.cfg.celulas[slug(c.cel)] || { ventas: '', cobranza: '', logistica: '' };
            const nv = lvl2(r);
            const comp = {
              ventas: r.open ? (r.proyV != null ? Math.min(r.proyV, 1.2) : null) : r.ventas != null ? Math.min(r.ventas, 1.2) : null,
              cobranza: r.cobranza,
              logistica: r.logistica,
            };
            const wsum = Object.entries(comp)
              .filter(([, x]) => x != null)
              .reduce((s, [k]) => s + r.w[k as keyof typeof r.w], 0);
            const mainP = r.open ? r.proy : r.pct;
            const max = 1.2;
            const qVals = [shiftMonth(month, -2), shiftMonth(month, -1), month]
              .map((m) => metaCelula(ds, c, m))
              .filter((x) => x.pct != null);
            const lowArea = AREAS_CELULA.filter(([k]) => comp[k] != null).sort((a, b) => (comp[a[0]] || 0) - (comp[b[0]] || 0))[0];

            return (
              <SectionCard
                key={c.cel}
                title={`Célula ${c.cel}`}
                subtitle={`KAM: ${c.kams.map(nameOf).join(' y ')}`}
                headerRight={
                  <div className="flex flex-wrap items-center gap-3">
                    <StatusText tone={nv} label={`${r.open ? 'Proyecta ' : ''}${NIVEL_META_TXT[nv]}`} />
                    {!r.open && r.pct != null && (
                      <span className="text-xs text-slate-500">
                        Paga {Math.round(PAGO_META[metaNivel(r.pct) as 'ok' | 'warn' | 'bad'] * 100)} %
                      </span>
                    )}
                    {isGerente && (
                      <Btn size="sm" onClick={() => openDrawer({ type: 'configCelula', cel: c.cel })}>
                        <SlidersHorizontal className="w-3.5 h-3.5" />
                        Áreas y pesos
                      </Btn>
                    )}
                  </div>
                }
              >
                {/* Hero progress + 6-month chart */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
                  <div className="space-y-2.5">
                    <div className="text-xs text-slate-500">
                      {r.open ? 'Meta combinada proyectada al cierre' : 'Meta combinada del mes'}
                    </div>
                    <div className="font-display text-3xl font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                      {mainP == null ? '—' : fmtPct(mainP)}
                    </div>
                    <div className="relative h-7 rounded-md bg-slate-100 dark:bg-slate-800/80">
                      <div
                        style={{ width: `${mainP == null ? 0 : Math.min(mainP / max, 1) * 100}%` }}
                        className={`h-full rounded-md flex items-center justify-end pr-2.5 font-mono text-xs font-medium text-white min-w-[3.5rem] ${BAR_BG[mainP == null ? 'na' : metaNivel(mainP)]}`}
                      >
                        {mainP == null ? '' : fmtPct(mainP)}
                      </div>
                      <span style={{ left: `${(0.9 / max) * 100}%` }} className="absolute -top-1 -bottom-1 border-l border-dashed border-slate-500/60" />
                      <span style={{ left: `${(1 / max) * 100}%` }} className="absolute -top-1 -bottom-1 border-l border-dashed border-slate-900 dark:border-slate-200 opacity-70" />
                    </div>
                    {r.open && r.ventas != null && (
                      <div className="grid grid-cols-3 gap-2 pt-1">
                        <div className="rounded-lg bg-slate-50 dark:bg-slate-900/60 px-3 py-2">
                          <div className="text-[11px] text-slate-500">Venta a la fecha</div>
                          <div className="font-mono text-sm font-semibold tabular-nums">{fmtPct(r.ventas)}</div>
                        </div>
                        <div className="rounded-lg bg-slate-50 dark:bg-slate-900/60 px-3 py-2">
                          <div className="text-[11px] text-slate-500">Esperado hoy</div>
                          <div className="font-mono text-sm font-semibold tabular-nums">
                            {r.esperado != null ? fmtPct(r.esperado) : '—'}
                          </div>
                        </div>
                        <div className="rounded-lg bg-slate-50 dark:bg-slate-900/60 px-3 py-2">
                          <div className="text-[11px] text-slate-500">Falta por día</div>
                          <div className="font-mono text-sm font-semibold tabular-nums">
                            {r.porDia != null ? `${fmtNum(r.porDia)} mil $` : '—'}
                          </div>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* 6-Month Bar Chart */}
                  <div className="space-y-2">
                    <div className="text-xs text-slate-500">Últimos 6 meses (meta combinada)</div>
                    <div className="relative h-20 flex items-end gap-2 border-b border-slate-200 dark:border-slate-800 px-1">
                      <span style={{ bottom: `${(0.9 / max) * 100}%` }} className="absolute left-0 right-0 border-t border-dashed border-slate-400/50 pointer-events-none" />
                      <span style={{ bottom: `${(1 / max) * 100}%` }} className="absolute left-0 right-0 border-t border-dashed border-slate-700/70 dark:border-slate-300/60 pointer-events-none" />
                      {ms.map((m) => {
                        const mr = metaCelula(ds, c, m);
                        const p = mr.pct;
                        const tone: StatusTone = mr.open ? 'curso' : metaNivel(p);
                        return (
                          <div key={m} className="flex-1 h-full flex items-end justify-center" title={`${fmtMonth(m)}: ${p == null ? 'sin dato' : fmtPct(p)}`}>
                            <span
                              style={{ height: `${p == null ? 0 : Math.min(p / max, 1) * 100}%` }}
                              className={`w-7 rounded-t-sm ${BAR_BG[tone]}`}
                            />
                          </div>
                        );
                      })}
                    </div>
                    <div className="flex gap-2 px-1">
                      {ms.map((m) => (
                        <span key={m} className="flex-1 text-center text-[10px] text-slate-400 uppercase">
                          {fmtMonthShort(m).slice(0, 3)}
                        </span>
                      ))}
                    </div>
                    <div className="text-xs text-slate-600 dark:text-slate-300">
                      Promedio del trimestre:{' '}
                      <strong className="font-mono">
                        {qVals.length ? fmtPct(qVals.reduce((s, x) => s + (x.pct || 0), 0) / qVals.length) : '—'}
                      </strong>
                    </div>
                  </div>
                </div>

                {/* Area Breakdown Table */}
                <div className="space-y-2 pt-2">
                  <h4 className="text-xs font-semibold text-slate-800 dark:text-slate-200">Aporte de cada área</h4>
                  <div className="overflow-x-auto thin-scroll -mx-5 px-5">
                    <table className="w-full min-w-[680px] border-collapse text-sm">
                      <thead>
                        <tr className="border-b border-slate-200 dark:border-slate-800 text-left text-xs font-medium text-slate-500">
                          <th className="py-2 pr-3">Área</th>
                          <th className="py-2 px-2">Indicador</th>
                          <th className="py-2 px-2">Dato</th>
                          <th className="py-2 px-2">Cumpl.</th>
                          <th className="py-2 px-2 text-right">Peso</th>
                          <th className="py-2 px-2 text-right">Aporte</th>
                          <th className="py-2 pl-2">Responsable</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                        {AREAS_CELULA.map(([k, n, ind]) => {
                          const x = comp[k];
                          let dato = '—';
                          if (k === 'ventas' && r.meta) dato = `${fmtNum(r.real)} de ${fmtNum(r.meta)} mil $${r.open ? ' (a la fecha)' : ''}`;
                          if (k === 'cobranza' && r.cobs.length) dato = r.cobs.map((y) => `${y.acc.replace('Droguería ', '')}: ${y.calle}/${y.cred} d`).join(' · ');
                          if (k === 'logistica' && r.logs.length) dato = r.logs.map((y) => `${y.acc.replace('Droguería ', '')}: ${y.real}%/${y.meta}%`).join(' · ');
                          return (
                            <tr key={k}>
                              <td className="py-2.5 pr-3 font-medium text-slate-900 dark:text-slate-100">{n}</td>
                              <td className="py-2.5 px-2 text-xs text-slate-600 dark:text-slate-400">
                                {ind}
                                {k === 'ventas' && r.open ? ' (proy.)' : ''}
                              </td>
                              <td className="py-2.5 px-2 text-xs font-mono text-slate-700 dark:text-slate-300">{dato}</td>
                              <td className="py-2.5 px-2">
                                <StatusText tone={x == null ? 'na' : metaNivel(x)} label={x == null ? 'Sin dato' : fmtPct(x)} />
                              </td>
                              <td className="py-2.5 px-2 text-right font-mono text-xs">{Math.round(r.w[k] * 100)} %</td>
                              <td className="py-2.5 px-2 text-right font-mono text-xs font-semibold">
                                {x == null || !wsum ? '—' : fmtPct((r.w[k] / wsum) * x)}
                              </td>
                              <td className="py-2.5 pl-2 text-xs text-slate-600 dark:text-slate-400">
                                {resp[k] || 'Sin asignar'}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Expandable UN & Account Breakdown */}
                {r.unRows.length > 0 && (
                  <details className="pt-2 border-t border-slate-200 dark:border-slate-800">
                    <summary className="text-xs font-medium text-brand-600 dark:text-brand-200 cursor-pointer select-none py-1">
                      Ver desglose por unidad de negocio y por cuenta
                    </summary>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-5 pt-3">
                      <table className="w-full border-collapse text-xs">
                        <thead>
                          <tr className="border-b border-slate-200 dark:border-slate-800 text-left text-slate-500">
                            <th className="py-1.5">Unidad</th>
                            <th className="py-1.5 text-right">Meta</th>
                            <th className="py-1.5 text-right">Real</th>
                            <th className="py-1.5 pl-2">Cumpl.</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                          {r.unRows.map((u) => (
                            <tr key={u.k}>
                              <td className="py-2 font-medium">{u.n}</td>
                              <td className="py-2 text-right font-mono">{fmtNum(u.meta)}</td>
                              <td className="py-2 text-right font-mono">{fmtNum(u.real)}</td>
                              <td className="py-2 pl-2">
                                <StatusText tone={r.open ? 'curso' : metaNivel(u.pct)} label={u.pct != null ? fmtPct(u.pct) : '—'} hideIcon />
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>

                      <table className="w-full border-collapse text-xs">
                        <thead>
                          <tr className="border-b border-slate-200 dark:border-slate-800 text-left text-slate-500">
                            <th className="py-1.5">Cuenta</th>
                            <th className="py-1.5 text-right">Meta</th>
                            <th className="py-1.5 text-right">Real</th>
                            <th className="py-1.5 pl-2">Cumpl.</th>
                            {isGerente && <th className="py-1.5" />}
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                          {r.rows.map((x) => (
                            <tr key={x.acc}>
                              <td className="py-2 font-medium">{x.acc}</td>
                              <td className="py-2 text-right font-mono">{x.meta == null ? '—' : fmtNum(x.meta)}</td>
                              <td className="py-2 text-right font-mono">{x.real == null ? '—' : fmtNum(x.real)}</td>
                              <td className="py-2 pl-2">
                                <StatusText
                                  tone={x.meta ? (r.open ? 'curso' : metaNivel((x.real || 0) / x.meta)) : 'na'}
                                  label={x.meta ? fmtPct((x.real || 0) / x.meta) : 'Sin dato'}
                                  hideIcon
                                />
                              </td>
                              {isGerente && (
                                <td className="py-2 text-right">
                                  <Btn size="sm" onClick={() => openDrawer({ type: 'ventas', preAcc: x.acc })}>
                                    Editar
                                  </Btn>
                                </td>
                              )}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </details>
                )}

                {(nv === 'bad' || nv === 'warn') && lowArea && (
                  <div className="rounded-lg border border-amber-200 dark:border-amber-900/60 bg-amber-50/40 dark:bg-amber-950/20 p-3 text-xs space-y-1">
                    <div className="font-semibold text-slate-900 dark:text-slate-100">
                      Foco de mejora: {lowArea[1]} ({fmtPct(comp[lowArea[0]] || 0)})
                    </div>
                    <p className="text-slate-600 dark:text-slate-300">
                      Ventas: Mapa de Espacios Blancos y pipeline (competencias 4 y 6). Tesorería y logística: acuerdos internos en el account review (competencia 9).
                    </p>
                  </div>
                )}
              </SectionCard>
            );
          })}
        </>
      )}
    </div>
  );
};
