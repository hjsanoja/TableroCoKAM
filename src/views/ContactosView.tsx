import React, { useMemo, useState } from 'react';
import { Plus, Search } from 'lucide-react';
import { useCoKam } from '../context/CoKamContext';
import {
  ACTITUDES,
  AREAS,
  CUENTAS_PRINCIPALES,
  INFLUENCIAS,
  NIVELES,
  ROLES,
  labelOf,
  type Actitud,
  type EnrichedContact,
} from '../types/cokam';
import {
  accountSat,
  contactById,
  contactScore,
  contactStatus,
  csatTone,
  nameOf,
  npsTone,
  shortName,
} from '../utils/calculations';
import { addDays, fmtDate, fmtMonth, lastDayOfMonth, monthOf, refDate, shiftMonth, today } from '../utils/dates';
import {
  Btn,
  EmptyState,
  ModelAccordion,
  MonthNavigator,
  NivelText,
  SectionCard,
  SegmentedControl,
  StatTile,
  StatusText,
} from '../components/ui/Primitives';

const ACT_HEX: Record<Actitud, string> = {
  promotor: '#15803d',
  pasivo: '#64748b',
  detractor: '#be123c',
  desconocida: '#cbd5e1',
};

export const ContactosView: React.FC = () => {
  const { ds, month, setMonth, userId, isGerente, cuentaSel, setCuentaSel, openDrawer } = useCoKam();
  const [search, setSearch] = useState('');

  const acc = cuentaSel || CUENTAS_PRINCIPALES[0];
  const prof = ds.kams[userId];
  const mine = prof?.titular === acc || prof?.respaldada === acc;

  const { coKam, titular, ref, lista, activos, areas, cs, sat, satTrend, bajas } = useMemo(() => {
    let co: string | null = null;
    let tit: string | null = null;
    Object.entries(ds.kams).forEach(([u, p]) => {
      if (p.respaldada === acc) co = u;
      if (p.titular === acc) tit = u;
    });
    const rDate = refDate(month);
    const list = contactStatus(ds, acc, rDate);
    const actList = list.filter((c) => c.activo);
    const areaCount = new Set(actList.map((c) => c.area)).size;
    const cScore = co ? contactScore(ds, co, month) : null;
    const s = accountSat(ds, acc, rDate);
    const qEnds = [-3, -2, -1, 0].map((k) => (k === 0 ? rDate : lastDayOfMonth(shiftMonth(monthOf(rDate), k))));
    const tr = qEnds.map((e) => ({ e, s: accountSat(ds, acc, e, addDays(e, -90)) }));
    const inactive = Object.entries(ds.contactos[acc] || {}).filter(([, c]) => c.baja);
    return {
      coKam: co,
      titular: tit,
      ref: rDate,
      lista: list,
      activos: actList,
      areas: areaCount,
      cs: cScore,
      sat: s,
      satTrend: tr,
      bajas: inactive,
    };
  }, [ds, acc, month]);

  const filteredList = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return lista;
    return lista.filter(
      (c) =>
        c.cargo.toLowerCase().includes(q) ||
        c.area.toLowerCase().includes(q) ||
        (c.nombre && c.nombre.toLowerCase().includes(q)),
    );
  }, [lista, search]);

  const open = month >= monthOf(today());
  const okTone = (ok: boolean) => (ok ? 'good' : open ? 'default' : 'alert');
  const venc = lista.filter((c) => c.porVencer);
  const dets = sat.latest.filter((e) => e.nps <= 6);

  const whoInteracted = (c: EnrichedContact) =>
    [...c.kams]
      .map((u) => (u === coKam ? 'Co-KAM' : u === titular ? 'Titular' : shortName(u)))
      .join(', ') || '—';

  return (
    <div className="space-y-6">
      <MonthNavigator
        month={month}
        onChange={setMonth}
        action={
          !isGerente ? (
            <>
              <Btn onClick={() => openDrawer({ type: 'contacto', acc, id: null })}>
                <Plus className="w-4 h-4" />
                Agregar contacto
              </Btn>
              {mine && (
                <Btn variant="primary" onClick={() => openDrawer({ type: 'interaccion', preCuenta: acc, preTipo: 'contacto' })}>
                  Registrar interacción
                </Btn>
              )}
            </>
          ) : null
        }
      />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <SegmentedControl
          label="Seleccionar cuenta"
          value={acc}
          onChange={setCuentaSel}
          options={CUENTAS_PRINCIPALES.map((a) => ({ value: a, label: a }))}
        />
        <span className="text-xs text-slate-500 dark:text-slate-400">
          Titular: <strong className="text-slate-700 dark:text-slate-200">{titular ? nameOf(titular) : 'Sin asignar'}</strong> · Co-KAM:{' '}
          <strong className="text-slate-700 dark:text-slate-200">{coKam ? nameOf(coKam) : 'Sin asignar'}</strong> · Corte{' '}
          {open ? fmtDate(ref) : fmtMonth(month)}
        </span>
      </div>

      <ModelAccordion
        title="Contactos activos y NPS"
        intro="Mide que la relación con la cuenta no dependa de un solo comprador. El mapa es compartido por el titular y el Co-KAM."
        parts={[
          {
            heading: 'Contacto activo',
            content: <p>Tiene <strong className="text-slate-900 dark:text-slate-100">rol, actitud e influencia</strong> definidos y una interacción con propósito en los últimos 30 días.</p>,
          },
          {
            heading: 'Regla mensual al cierre',
            content: (
              <ul className="list-disc pl-4 space-y-1">
                <li>≥5 contactos activos en la cuenta respaldada</li>
                <li>≥3 áreas distintas (no solo Compras)</li>
                <li>≥2 contactos con interacción del propio Co-KAM</li>
              </ul>
            ),
          },
          {
            heading: 'Alerta trimestral',
            content: <p>Al menos un contacto directivo (por encima del comprador) con reunión en el trimestre.</p>,
          },
          {
            heading: 'Actitud con NPS y CSAT',
            content: (
              <ul className="list-disc pl-4 space-y-1">
                <li>NPS (0–10): 9–10 Promotor, 7–8 Pasivo, 0–6 Detractor (vigente 6 meses)</li>
                <li>CSAT (1–5): % que responde 4 o 5 en los últimos 90 días</li>
              </ul>
            ),
          },
          {
            heading: 'Señal temprana',
            content: <p>Contactos entre 23 y 30 días sin interacción se marcan como por vencer para agendar antes del cierre.</p>,
          },
          {
            heading: 'Competencia',
            content: <p>Competencia 3 (mapeo de poder, crítica). Los contactos no se borran: se marcan "Salió de la cuenta".</p>,
          },
        ]}
      />

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3.5">
        <StatTile value={`${activos.length} de 5`} label="Contactos activos" tone={okTone(activos.length >= 5)} />
        <StatTile value={`${areas} de 3`} label="Áreas cubiertas" tone={okTone(areas >= 3)} />
        <StatTile
          value={cs ? `${cs.propios} de 2` : '—'}
          label="Con interacción del Co-KAM"
          tone={okTone(Boolean(cs && cs.propios >= 2))}
        />
        <StatTile
          value={cs ? (cs.directivo ? 'Sí' : 'No') : '—'}
          label="Directivo en el trimestre"
          tone={cs?.directivo ? 'good' : 'alert'}
        />
        <div className="bg-white dark:bg-[#11191E] border border-slate-200 dark:border-slate-800 rounded-lg px-4 py-3.5 flex flex-col justify-between gap-1">
          <div className="text-xs text-slate-500">Nivel del Co-KAM</div>
          <div>{cs ? <NivelText nivel={cs.nivel} /> : <span className="text-xs text-slate-400">—</span>}</div>
        </div>
      </div>

      {lista.length === 0 ? (
        <EmptyState
          title={`El mapa de ${acc} está vacío`}
          description="Agrega a las personas de la cuenta con su área, nivel jerárquico, papel en la decisión, actitud e influencia."
          action={
            !isGerente ? (
              <Btn variant="primary" onClick={() => openDrawer({ type: 'contacto', acc, id: null })}>
                + Agregar primer contacto
              </Btn>
            ) : null
          }
        />
      ) : (
        <>
          {/* Map + Area Coverage */}
          <div className="grid grid-cols-1 lg:grid-cols-[1.65fr_1fr] gap-5 items-start">
            <SectionCard
              title={`Mapa de relaciones · ${acc}`}
              subtitle="Haz clic en cualquier nodo para ver o editar su ficha. Tamaño = influencia · borde punteado = inactivo."
              headerRight={
                <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500">
                  <span className="inline-flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-emerald-700" /> Promotor</span>
                  <span className="inline-flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-slate-500" /> Pasivo</span>
                  <span className="inline-flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-rose-700" /> Detractor</span>
                </div>
              }
            >
              <div className="overflow-x-auto thin-scroll">
                <RelationshipMapSvg lista={lista} onSelect={(id) => openDrawer({ type: 'contacto', acc, id })} />
              </div>
            </SectionCard>

            <SectionCard title="Cobertura por área" subtitle="Áreas cubiertas con al menos un contacto activo en los últimos 30 días.">
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {AREAS.map((area) => {
                  const all = lista.filter((c) => c.area === area);
                  const act = all.filter((c) => c.activo).length;
                  return (
                    <div key={area} className="py-2 flex items-center justify-between gap-2 text-xs">
                      <span className="text-slate-700 dark:text-slate-300">{area}</span>
                      {all.length > 0 ? (
                        <StatusText tone={act > 0 ? 'ok' : 'bad'} label={`${act} de ${all.length} activos`} />
                      ) : (
                        <StatusText tone="na" label="Sin mapear" hideIcon />
                      )}
                    </div>
                  );
                })}
              </div>

              <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-2">
                <h4 className="text-xs font-semibold text-slate-800 dark:text-slate-200">Agenda antes de que venzan</h4>
                {venc.length === 0 ? (
                  <p className="text-xs text-slate-500">Ningún contacto activo está próximo a vencer.</p>
                ) : (
                  <div className="space-y-1.5">
                    {venc.map((c) => (
                      <div key={c.id} className="text-xs text-slate-600 dark:text-slate-300">
                        <strong className="text-slate-900 dark:text-slate-100">{c.cargo}</strong> · {c.area} · vence en{' '}
                        <span className="font-mono font-semibold text-amber-700 dark:text-amber-400">
                          {30 - (c.dias || 0)} d
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </SectionCard>
          </div>

          {/* NPS & CSAT Card */}
          <SectionCard title={`Satisfacción de ${acc} · NPS y CSAT`}>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              <div className="space-y-1">
                <div className="text-xs text-slate-500">NPS de la cuenta</div>
                <div className={`font-display text-3xl font-semibold tabular-nums ${
                  npsTone(sat.nps) === 'ok'
                    ? 'text-emerald-700 dark:text-emerald-400'
                    : npsTone(sat.nps) === 'warn'
                      ? 'text-amber-700 dark:text-amber-400'
                      : npsTone(sat.nps) === 'bad'
                        ? 'text-rose-700 dark:text-rose-400'
                        : 'text-slate-400'
                }`}>
                  {sat.nps == null ? '—' : `${sat.nps > 0 ? '+' : ''}${sat.nps}`}
                </div>
                <div className="text-xs text-slate-500">{sat.n} de {sat.vivos} contactos con encuesta (6 m)</div>
              </div>

              <div className="space-y-1">
                <div className="text-xs text-slate-500">CSAT (satisfechos 4–5)</div>
                <div className={`font-display text-3xl font-semibold tabular-nums ${
                  csatTone(sat.csat) === 'ok'
                    ? 'text-emerald-700 dark:text-emerald-400'
                    : csatTone(sat.csat) === 'warn'
                      ? 'text-amber-700 dark:text-amber-400'
                      : csatTone(sat.csat) === 'bad'
                        ? 'text-rose-700 dark:text-rose-400'
                        : 'text-slate-400'
                }`}>
                  {sat.csat == null ? '—' : `${Math.round(sat.csat * 100)} %`}
                </div>
                <div className="text-xs text-slate-500">
                  {sat.csatN > 0 && sat.csatAvg != null
                    ? `promedio ${sat.csatAvg.toFixed(1).replace('.', ',')} / 5 · ${sat.csatN} respuestas`
                    : 'sin respuestas en 90 días'}
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="text-xs text-slate-500">Promotores · Pasivos · Detractores</div>
                <div className="h-7 rounded-md bg-slate-100 dark:bg-slate-800 flex gap-0.5 overflow-hidden">
                  {sat.n === 0 ? (
                    <span className="text-xs text-slate-400 px-2.5 self-center">Sin respuestas</span>
                  ) : (
                    <>
                      {sat.p > 0 && <div style={{ flex: sat.p }} className="bg-emerald-600 text-white font-mono text-xs flex items-center justify-center">{sat.p}</div>}
                      {sat.pas > 0 && <div style={{ flex: sat.pas }} className="bg-slate-500 text-white font-mono text-xs flex items-center justify-center">{sat.pas}</div>}
                      {sat.d > 0 && <div style={{ flex: sat.d }} className="bg-rose-600 text-white font-mono text-xs flex items-center justify-center">{sat.d}</div>}
                    </>
                  )}
                </div>
                <div className="text-[11px] text-slate-500">NPS = % promotores − % detractores</div>
              </div>
            </div>

            <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center gap-6">
              <span className="text-xs text-slate-500">Evolución NPS (ventana 90 d):</span>
              {satTrend.map(({ e, s }) => (
                <div key={e} className="flex items-center gap-1.5 text-xs">
                  <span className="text-slate-400">{fmtDate(e).split(' ').slice(1).join(' ')}:</span>
                  <StatusText
                    tone={npsTone(s.nps)}
                    label={s.nps == null ? '—' : `${s.nps > 0 ? '+' : ''}${s.nps}`}
                    hideIcon
                  />
                </div>
              ))}
            </div>

            {dets.length > 0 && (
              <div className="space-y-2 pt-2">
                <div className="text-xs font-semibold text-slate-700 dark:text-slate-300">Comentarios de detractores</div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {dets.map((e) => {
                    const c = contactById(ds, acc, e.contacto);
                    return (
                      <div key={e.id} className="rounded-lg border border-rose-200 dark:border-rose-900/50 bg-rose-50/40 dark:bg-rose-950/20 p-3 text-xs space-y-1">
                        <div className="font-semibold text-slate-900 dark:text-slate-100">
                          {c?.cargo || 'Contacto'} · <span className="font-mono text-rose-700 dark:text-rose-400">NPS {e.nps}</span>
                          {e.csat ? ` · CSAT ${e.csat}` : ''} · {fmtDate(e.fecha)}
                        </div>
                        {e.comentario && <p className="text-slate-700 dark:text-slate-300">“{e.comentario}”</p>}
                        <p className="text-slate-500">Acción: revisar en el account review y asignar responsable.</p>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </SectionCard>

          {/* Contact Directory */}
          <SectionCard
            title="Registro de contactos"
            headerRight={
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Filtrar cargo o área…"
                  aria-label="Filtrar contactos"
                  className="pl-8 pr-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1418] text-slate-800 dark:text-slate-100 w-52"
                />
              </div>
            }
          >
            <div className="overflow-x-auto thin-scroll -mx-5 px-5">
              <table className="w-full min-w-[900px] border-collapse text-sm">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-left text-xs font-medium text-slate-500">
                    <th className="py-2 pr-3">Cargo</th>
                    <th className="py-2 px-2">Área</th>
                    <th className="py-2 px-2">Nivel</th>
                    <th className="py-2 px-2">Papel</th>
                    <th className="py-2 px-2">Actitud (NPS · CSAT)</th>
                    <th className="py-2 px-2">Influencia</th>
                    <th className="py-2 px-2">Última int.</th>
                    <th className="py-2 px-2">Interactuó</th>
                    <th className="py-2 px-2">Estado</th>
                    <th className="py-2 pl-2 text-right">Acciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {filteredList.map((c) => (
                    <tr key={c.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30">
                      <td className="py-2.5 pr-3">
                        <div className="font-medium text-slate-900 dark:text-slate-100">{c.cargo}</div>
                        {c.nombre && <div className="text-xs text-slate-500">{c.nombre}</div>}
                      </td>
                      <td className="py-2.5 px-2 text-xs text-slate-600 dark:text-slate-300">{c.area}</td>
                      <td className="py-2.5 px-2 text-xs">{labelOf(NIVELES, c.nivel).split(' (')[0]}</td>
                      <td className="py-2.5 px-2 text-xs">{labelOf(ROLES, c.rol)}</td>
                      <td className="py-2.5 px-2">
                        <div className="text-xs font-medium text-slate-800 dark:text-slate-200">
                          {labelOf(ACTITUDES, c.actitud)}
                        </div>
                        <div className="text-[11px] text-slate-500 font-mono">
                          {c.fuente === 'nps' ? `NPS ${c.nps}` : c.fuente === 'estimada' ? 'estimada' : 'sin encuesta'}
                          {c.csat ? ` · CSAT ${c.csat}` : ''}
                        </div>
                      </td>
                      <td className="py-2.5 px-2 text-xs">{labelOf(INFLUENCIAS, c.influencia)}</td>
                      <td className="py-2.5 px-2 font-mono text-xs text-slate-600 dark:text-slate-300 whitespace-nowrap">
                        {c.last ? `${fmtDate(c.last)} · ${c.dias} d` : '—'}
                      </td>
                      <td className="py-2.5 px-2 text-xs text-slate-600 dark:text-slate-300">{whoInteracted(c)}</td>
                      <td className="py-2.5 px-2">
                        {!c.completo ? (
                          <StatusText tone="na" label="Incompleto" />
                        ) : c.activo && c.porVencer ? (
                          <StatusText tone="warn" label={`Vence en ${30 - (c.dias || 0)} d`} />
                        ) : c.activo ? (
                          <StatusText tone="ok" label="Activo" />
                        ) : (
                          <StatusText tone="bad" label="Inactivo" />
                        )}
                      </td>
                      <td className="py-2.5 pl-2 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <Btn size="sm" onClick={() => openDrawer({ type: 'encuesta', acc, cid: c.id })}>
                            Encuesta
                          </Btn>
                          <Btn size="sm" onClick={() => openDrawer({ type: 'contacto', acc, id: c.id })}>
                            {isGerente ? 'Ver' : 'Editar'}
                          </Btn>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </SectionCard>

          {bajas.length > 0 && (
            <SectionCard title={`Salieron de la cuenta (${bajas.length})`}>
              <div className="flex flex-wrap gap-3 text-xs">
                {bajas.map(([id, c]) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => openDrawer({ type: 'contacto', acc, id })}
                    className="text-slate-600 dark:text-slate-300 hover:text-brand-600 underline cursor-pointer"
                  >
                    {c.cargo} · {c.area}
                  </button>
                ))}
              </div>
            </SectionCard>
          )}
        </>
      )}
    </div>
  );
};

const RelationshipMapSvg: React.FC<{
  lista: EnrichedContact[];
  onSelect: (id: string) => void;
}> = ({ lista, onSelect }) => {
  const W = 720;
  const H = 410;
  const rows: Array<[EnrichedContact['nivel'], string, number]> = [
    ['directivo', 'Directivo', 68],
    ['tactico', 'Táctico', 200],
    ['operativo', 'Operativo', 332],
  ];
  const R = { alta: 25, media: 19, baja: 14 };

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full min-w-[600px] h-auto block" role="img" aria-label="Mapa de relaciones de la cuenta">
      {rows.map(([niv, lbl, y], idx) => {
        const items = lista.filter((c) => c.nivel === niv);
        const x0 = 140;
        const span = W - x0 - 80;
        return (
          <g key={niv}>
            {idx > 0 && (
              <line x1={8} x2={W - 8} y1={y - 68} y2={y - 68} stroke="currentColor" strokeOpacity={0.14} strokeDasharray="3 4" />
            )}
            <text x={8} y={y - 48} className="fill-slate-500 dark:fill-slate-400 text-[11px] font-medium">
              {lbl}
            </text>
            {items.length === 0 && (
              <text x={x0 + span / 2} y={y + 4} textAnchor="middle" className="fill-slate-400 text-[11px]">
                {niv === 'directivo' ? 'Sin contactos por encima del comprador' : 'Sin contactos'}
              </text>
            )}
            {items.map((c, j) => {
              const x = x0 + (items.length === 1 ? span / 2 : (span / (items.length - 1)) * j);
              const r = R[c.influencia] || 18;
              const name = c.cargo.length > 23 ? `${c.cargo.slice(0, 22)}…` : c.cargo;
              return (
                <g
                  key={c.id}
                  onClick={() => onSelect(c.id)}
                  className="cursor-pointer group"
                >
                  <circle
                    cx={x}
                    cy={y}
                    r={r}
                    fill={ACT_HEX[c.actitud]}
                    fillOpacity={c.activo ? 0.92 : 0.35}
                    stroke="currentColor"
                    strokeWidth={c.activo ? 1.8 : 1.2}
                    strokeDasharray={c.activo ? undefined : '4 3'}
                    className="transition-opacity group-hover:opacity-80"
                  />
                  {c.porVencer && (
                    <circle cx={x} cy={y} r={r + 5} fill="none" stroke="#d97706" strokeWidth={1.5} />
                  )}
                  <text x={x} y={y + r + 15} textAnchor="middle" className="fill-slate-900 dark:fill-slate-100 text-[11.5px] font-semibold">
                    {name}
                  </text>
                  <text x={x} y={y + r + 29} textAnchor="middle" className="fill-slate-500 dark:fill-slate-400 text-[10.5px]">
                    {labelOf(ROLES, c.rol).split(' ')[0]} · {c.activo ? `${c.dias} d` : c.completo ? 'inactivo' : 'incompleto'}
                  </text>
                  <title>
                    {c.cargo} · {c.area} · {labelOf(ACTITUDES, c.actitud)}
                  </title>
                </g>
              );
            })}
          </g>
        );
      })}
    </svg>
  );
};
