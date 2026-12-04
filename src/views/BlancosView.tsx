import React, { useMemo } from 'react';
import { Plus } from 'lucide-react';
import { useCoKam } from '../context/CoKamContext';
import {
  CUENTAS_PRINCIPALES,
  MOTIVOS,
  PROB_TXT,
  PROB_VAL,
  UNS,
  labelOf,
  type OpportunityWithId,
  type StatusTone,
  type WhiteSpaceEstado,
} from '../types/cokam';
import {
  contactById,
  nameOf,
  oppEstado,
  regionesOf,
  wsCalc,
  wsOppsOf,
  wsRegla,
  type OppEstadoCalc,
} from '../utils/calculations';
import { fmtDate, fmtNum, fmtPct, slug } from '../utils/dates';
import {
  Btn,
  ModelAccordion,
  SectionCard,
  SegmentedControl,
  StatTile,
  StatusText,
} from '../components/ui/Primitives';

const CELL_STYLES: Record<WhiteSpaceEstado, { label: string; cls: string }> = {
  fuerte: {
    label: 'Fuerte',
    cls: 'bg-emerald-700 text-white border-emerald-700 hover:bg-emerald-800',
  },
  bajo: {
    label: 'Bajo',
    cls: 'bg-amber-50/90 dark:bg-amber-950/35 text-amber-900 dark:text-amber-200 border-amber-400 dark:border-amber-700 hover:border-brand-500',
  },
  blanco: {
    label: 'Blanco',
    cls: 'bg-white dark:bg-[#141E24] text-brand-700 dark:text-brand-200 border-dashed border-brand-500 hover:bg-brand-50/40',
  },
  competencia: {
    label: 'Competencia',
    cls: 'bg-slate-100 dark:bg-slate-900 text-slate-500 dark:text-slate-400 border-slate-200 dark:border-slate-800 line-through',
  },
  na: {
    label: 'No aplica',
    cls: 'bg-slate-50 dark:bg-slate-950 text-slate-400 border-slate-200 dark:border-slate-800',
  },
  sindato: {
    label: 'Sin dato',
    cls: 'bg-slate-50 dark:bg-slate-950 text-slate-400 border-dotted border-slate-300 dark:border-slate-700',
  },
};

const OPP_TONE: Record<OppEstadoCalc, { tone: StatusTone; label: string }> = {
  vigente: { tone: 'ok', label: 'Vigente' },
  vencida: { tone: 'bad', label: 'Vencida sin actualizar' },
  incompleta: { tone: 'warn', label: 'Sin próximo paso' },
  ganada: { tone: 'curso', label: 'Ganada' },
  perdida: { tone: 'na', label: 'Perdida' },
};

export const BlancosView: React.FC = () => {
  const { ds, userId, isGerente, wsAcc, setWsAcc, openDrawer, markWsReviewed } = useCoKam();
  const acc = wsAcc || CUENTAS_PRINCIPALES[0];
  const prof = ds.kams[userId];
  const canEdit = !isGerente && (prof?.titular === acc || prof?.respaldada === acc);

  const computed = useMemo(() => {
    const regs = regionesOf(ds, acc);
    const cells = ds.blancos[acc] || {};
    const calc = new Map<string, ReturnType<typeof wsCalc>>();
    UNS.forEach(([u]) => {
      regs.forEach((r) => {
        const id = `${u}__${slug(r)}`;
        calc.set(id, wsCalc(cells[id]));
      });
    });
    const vals = [...calc.values()];
    const conDato = vals.filter((x) => x.estado !== 'sindato').length;
    const huecos = vals.filter((x) => x.estado === 'blanco' || x.estado === 'bajo').length;
    const pot = vals.reduce((s, x) => s + (x.tam || 0), 0);

    const opps = wsOppsOf(ds, acc).sort(
      (a, b) => Number(b.tamano || 0) * PROB_VAL[b.probabilidad] - Number(a.tamano || 0) * PROB_VAL[a.probabilidad],
    );
    const abiertas = opps.filter((o) => o.estado !== 'ganada' && o.estado !== 'perdida');
    const top3Ids = new Set(abiertas.slice(0, 3).map((o) => o.id));
    const pond3 = abiertas
      .slice(0, 3)
      .reduce((s, o) => s + Number(o.tamano || 0) * PROB_VAL[o.probabilidad], 0);
    const rg = wsRegla(ds, acc);

    let tit: string | null = null;
    let co: string | null = null;
    Object.entries(ds.kams).forEach(([u, p]) => {
      if (p.titular === acc) tit = u;
      if (p.respaldada === acc) co = u;
    });

    return { regs, cells, calc, totalCells: vals.length, conDato, huecos, pot, opps, abiertas, top3Ids, pond3, rg, tit, co };
  }, [ds, acc]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <SegmentedControl
          label="Seleccionar cuenta"
          value={acc}
          onChange={setWsAcc}
          options={CUENTAS_PRINCIPALES.map((a) => ({ value: a, label: a }))}
        />
        <div className="flex flex-wrap items-center gap-2">
          {canEdit && (
            <Btn variant="primary" onClick={() => openDrawer({ type: 'wsOpp', acc, id: null })}>
              <Plus className="w-4 h-4" />
              Nueva oportunidad
            </Btn>
          )}
          {isGerente && (
            <Btn onClick={() => markWsReviewed(acc)}>Marcar revisado en account review</Btn>
          )}
        </div>
      </div>

      <p className="text-xs text-slate-500 dark:text-slate-400">
        Titular: <strong className="text-slate-800 dark:text-slate-200">{computed.tit ? nameOf(computed.tit) : 'Sin asignar'}</strong> · Co-KAM:{' '}
        <strong className="text-slate-800 dark:text-slate-200">{computed.co ? nameOf(computed.co) : 'Sin asignar'}</strong> ·{' '}
        {canEdit ? 'Haz clic en cualquier casilla para editarla.' : 'Haz clic en una casilla para inspeccionar su detalle.'}
      </p>

      <ModelAccordion
        title="Mapa de Espacios Blancos"
        intro="Muestra dónde La Santé no está o vende menos de lo esperado dentro de la cuenta, cuánto vale cada hueco y qué oportunidades se priorizan."
        parts={[
          {
            heading: 'Cómo se llena',
            content: <p>Filas: unidades de negocio. Columnas: regiones. Por casilla: venta de categoría, venta La Santé y participación esperada.</p>,
          },
          {
            heading: 'Clasificación',
            content: <p>Fuerte (real ≥ esperada), Bajo (debajo de esperada), Blanco (sin presencia), Competencia instalada o No aplica.</p>,
          },
          {
            heading: 'Cálculo de potencial',
            content: <p><strong className="text-slate-900 dark:text-slate-100">Tamaño anual = (esperada − real) × venta categoría × 12.</strong> Valor ponderado = tamaño × probabilidad (70 / 40 / 15 %).</p>,
          },
          {
            heading: 'Regla objetiva (propuesta)',
            content: <p>Mensual: ≥3 oportunidades vigentes sin fechas vencidas. Trimestral: matriz revisada en account review (≤92 días).</p>,
          },
          {
            heading: 'Competencias',
            content: <p>4 Identificar y capturar espacio blanco (crítica) y 5 Descubrimiento profundo.</p>,
          },
        ]}
      />

      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3.5">
        <StatTile value={`${computed.conDato} de ${computed.totalCells}`} label="Casillas con dato" />
        <StatTile value={computed.huecos} label="Huecos (blancos y bajos)" />
        <StatTile value={`${fmtNum(computed.pot)} mil $`} label="Potencial anual de huecos" />
        <StatTile value={`${fmtNum(computed.pond3)} mil $`} label="Ponderado top 3 prioridades" />
        <StatTile
          value={computed.rg.rev ? fmtDate(computed.rg.rev.fecha) : '—'}
          label={computed.rg.revOk ? 'Última revisión trimestral' : 'Revisión vencida o pendiente'}
          tone={computed.rg.revOk ? 'good' : 'alert'}
        />
      </div>

      {/* Interactive Matrix */}
      <SectionCard
        title={`Matriz de ${acc} · unidad de negocio × región`}
        subtitle="Cada casilla muestra participación real / esperada y el tamaño anual estimado del hueco."
      >
        <div className="overflow-x-auto thin-scroll -mx-5 px-5">
          <table className="w-full min-w-[720px] border-separate border-spacing-1.5">
            <thead>
              <tr>
                <th className="w-40" />
                {computed.regs.map((r) => (
                  <th key={r} className="text-xs font-medium text-slate-500 pb-1 text-center">
                    {r}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {UNS.map(([u, un]) => (
                <tr key={u}>
                  <th className="text-left text-xs sm:text-sm font-semibold text-slate-900 dark:text-slate-100 pr-2 whitespace-nowrap">
                    {un}
                  </th>
                  {computed.regs.map((r) => {
                    const id = `${u}__${slug(r)}`;
                    const x = computed.calc.get(id)!;
                    const c = computed.cells[id];
                    const nOpp = computed.abiertas.filter((o) => o.celda === id).length;
                    const st = CELL_STYLES[x.estado];
                    return (
                      <td key={id} className="align-top">
                        <button
                          type="button"
                          onClick={() => openDrawer({ type: 'wsCell', acc, un: u, region: r })}
                          className={`w-full min-h-[5.5rem] rounded-lg border p-2.5 text-left flex flex-col gap-0.5 transition-all cursor-pointer ${st.cls}`}
                        >
                          <span className="text-xs font-semibold">{st.label}</span>
                          {x.real != null && (
                            <span className="font-mono text-[11px] opacity-90 tabular-nums">
                              {fmtPct(x.real)} / {c?.partEsperada || 0} %
                            </span>
                          )}
                          {x.tam > 0 && (
                            <span className="font-mono text-[11px] opacity-90 tabular-nums">
                              {fmtNum(x.tam)} mil $/año
                            </span>
                          )}
                          {c?.motivo && <span className="text-[10px] opacity-80 truncate">{labelOf(MOTIVOS, c.motivo)}</span>}
                          {nOpp > 0 && (
                            <span className="mt-auto pt-1 text-[10px] font-semibold underline">
                              {nOpp} {nOpp === 1 ? 'oportunidad' : 'oportunidades'}
                            </span>
                          )}
                        </button>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </SectionCard>

      {/* Bubble Chart + Objective Rule */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-start">
        <SectionCard
          title="Priorizar: tamaño contra probabilidad"
          subtitle="Arriba a la derecha va primero. En azul oscuro, las 3 oportunidades con mayor valor ponderado."
        >
          {computed.abiertas.length === 0 ? (
            <p className="text-sm text-slate-500">Sin oportunidades abiertas.</p>
          ) : (
            <div className="overflow-x-auto thin-scroll">
              <OppBubbleSvg
                opps={computed.abiertas}
                top3Ids={computed.top3Ids}
                onSelect={(id) => openDrawer({ type: 'wsOpp', acc, id })}
              />
            </div>
          )}
        </SectionCard>

        <SectionCard
          title="Regla de Plan y mapa (propuesta objetiva)"
          subtitle="Evaluación verificable del cumplimiento mensual y trimestral de la cuenta."
        >
          <div className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
            <div className="py-2.5 flex items-center justify-between gap-2">
              <span className="text-slate-700 dark:text-slate-300">Oportunidades vigentes (mínimo 3)</span>
              <StatusText tone={computed.rg.vig >= 3 ? 'ok' : 'bad'} label={`${computed.rg.vig} de 3`} />
            </div>
            <div className="py-2.5 flex items-center justify-between gap-2">
              <span className="text-slate-700 dark:text-slate-300">Oportunidades vencidas sin actualizar</span>
              <StatusText tone={computed.rg.vencidas > 0 ? 'bad' : 'ok'} label={String(computed.rg.vencidas)} />
            </div>
            <div className="py-2.5 flex items-center justify-between gap-2">
              <span className="text-slate-700 dark:text-slate-300">Matriz revisada en el trimestre (≤92 d)</span>
              <StatusText tone={computed.rg.revOk ? 'ok' : 'bad'} label={computed.rg.revOk ? 'Sí' : 'No'} />
            </div>
            <div className="py-2.5 flex items-center justify-between gap-2 font-semibold">
              <span className="text-slate-900 dark:text-slate-100">Resultado del mes</span>
              <StatusText
                tone={computed.rg.mensual && computed.rg.revOk ? 'ok' : 'bad'}
                label={computed.rg.mensual && computed.rg.revOk ? 'Cumple' : 'No cumple'}
              />
            </div>
          </div>
        </SectionCard>
      </div>

      {/* Opportunities Table */}
      <SectionCard title={`Oportunidades de ${acc}`}>
        {computed.opps.length === 0 ? (
          <p className="text-sm text-slate-500">Sin oportunidades registradas para esta cuenta.</p>
        ) : (
          <div className="overflow-x-auto thin-scroll -mx-5 px-5">
            <table className="w-full min-w-[820px] border-collapse text-sm">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-left text-xs font-medium text-slate-500">
                  <th className="py-2 pr-3">Oportunidad</th>
                  <th className="py-2 px-2 text-right">Tamaño</th>
                  <th className="py-2 px-2">Prob.</th>
                  <th className="py-2 px-2 text-right">Ponderado</th>
                  <th className="py-2 px-2">Próximo paso</th>
                  <th className="py-2 px-2">Contacto</th>
                  <th className="py-2 px-2">Responsable</th>
                  <th className="py-2 px-2">Fecha</th>
                  <th className="py-2 pl-2">Estado</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {computed.opps.map((o) => {
                  const st = oppEstado(o);
                  const c = contactById(ds, acc, o.contacto);
                  const pond = o.tamano ? Number(o.tamano) * PROB_VAL[o.probabilidad] : null;
                  return (
                    <tr
                      key={o.id}
                      onClick={() => openDrawer({ type: 'wsOpp', acc, id: o.id })}
                      className="cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
                    >
                      <td className="py-2.5 pr-3">
                        <span className="font-medium text-slate-900 dark:text-slate-100">{o.titulo}</span>
                        {computed.top3Ids.has(o.id) && (
                          <span className="ml-2 text-[11px] font-medium text-brand-600 dark:text-brand-200">
                            · Prioridad
                          </span>
                        )}
                      </td>
                      <td className="py-2.5 px-2 text-right font-mono text-xs tabular-nums">
                        {o.tamano === '' || o.tamano == null ? '—' : `${fmtNum(Number(o.tamano))}`}
                      </td>
                      <td className="py-2.5 px-2 text-xs">{PROB_TXT[o.probabilidad].split(' ')[0]}</td>
                      <td className="py-2.5 px-2 text-right font-mono text-xs font-semibold tabular-nums">
                        {pond != null ? fmtNum(pond) : '—'}
                      </td>
                      <td className="py-2.5 px-2 text-xs text-slate-600 dark:text-slate-300">{o.paso || '—'}</td>
                      <td className="py-2.5 px-2 text-xs text-slate-600 dark:text-slate-300">{c?.cargo || '—'}</td>
                      <td className="py-2.5 px-2 text-xs text-slate-600 dark:text-slate-300">{o.resp ? nameOf(o.resp) : '—'}</td>
                      <td className="py-2.5 px-2 font-mono text-xs whitespace-nowrap">{fmtDate(o.fecha)}</td>
                      <td className="py-2.5 pl-2">
                        <StatusText tone={OPP_TONE[st].tone} label={OPP_TONE[st].label} />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </SectionCard>
    </div>
  );
};

const OppBubbleSvg: React.FC<{
  opps: OpportunityWithId[];
  top3Ids: Set<string>;
  onSelect: (id: string) => void;
}> = ({ opps, top3Ids, onSelect }) => {
  const W = 560;
  const H = 290;
  const m = { l: 50, r: 18, t: 16, b: 38 };
  const iw = W - m.l - m.r;
  const ih = H - m.t - m.b;
  const maxT = Math.max(50, ...opps.map((o) => Number(o.tamano) || 0)) * 1.15;
  const xs = (p: number) => m.l + p * iw;
  const ys = (v: number) => m.t + ih - (v / maxT) * ih;

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full min-w-[420px] h-auto block" role="img" aria-label="Oportunidades por tamaño y probabilidad">
      <rect x={xs(0.5)} y={m.t} width={iw / 2} height={ih / 2} className="fill-brand-50 dark:fill-brand-900/25" />
      <text x={xs(1) - 6} y={m.t + 14} textAnchor="end" className="fill-brand-600 dark:fill-brand-200 text-[10.5px] font-medium">
        Ir primero
      </text>

      {[0, 0.25, 0.5, 0.75, 1].map((v) => {
        const y = ys(maxT * v);
        return (
          <g key={v}>
            <line x1={m.l} x2={m.l + iw} y1={y} y2={y} stroke="currentColor" strokeOpacity={0.12} />
            <text x={m.l - 6} y={y + 4} textAnchor="end" className="fill-slate-400 text-[10px] font-mono">
              {fmtNum(maxT * v)}
            </text>
          </g>
        );
      })}

      {[0.15, 0.4, 0.7].map((p) => (
        <text key={p} x={xs(p)} y={m.t + ih + 16} textAnchor="middle" className="fill-slate-400 text-[10px] font-mono">
          {Math.round(p * 100)} %
        </text>
      ))}

      <text x={m.l + iw / 2} y={H - 4} textAnchor="middle" className="fill-slate-500 text-[11px]">
        Probabilidad
      </text>
      <text x={12} y={m.t + ih / 2} textAnchor="middle" transform={`rotate(-90 12 ${m.t + ih / 2})`} className="fill-slate-500 text-[11px]">
        Tamaño anual (miles $)
      </text>

      {opps.map((o, idx) => {
        const p = PROB_VAL[o.probabilidad] || 0.4;
        const t = Number(o.tamano) || 0;
        const isTop = top3Ids.has(o.id);
        const r = 7 + Math.sqrt(t * p) * 0.95;
        const cx = xs(p) + ((idx % 3) - 1) * 7;
        const cy = ys(t);
        const left = p >= 0.55;
        return (
          <g key={o.id} onClick={() => onSelect(o.id)} className="cursor-pointer group">
            <circle
              cx={cx}
              cy={cy}
              r={r}
              className={isTop ? 'fill-brand-600 dark:fill-brand-500 opacity-85 group-hover:opacity-100' : 'fill-slate-400 opacity-50 group-hover:opacity-80'}
            />
            <text
              x={left ? cx - r - 5 : cx + r + 5}
              y={cy + 3.5}
              textAnchor={left ? 'end' : 'start'}
              className="fill-slate-800 dark:fill-slate-200 text-[10.5px]"
            >
              {o.titulo.slice(0, 28)}
            </text>
            <title>
              {o.titulo}: {fmtNum(t)} mil $ · {PROB_TXT[o.probabilidad]}
            </title>
          </g>
        );
      })}
    </svg>
  );
};
