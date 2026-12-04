import React, { useMemo } from 'react';
import { ArrowRight } from 'lucide-react';
import { useCoKam } from '../context/CoKamContext';
import { ESTADO_LABEL, MODALIDADES, TIPO_MAP, labelOf, type StatusTone } from '../types/cokam';
import {
  actsOf,
  kamIds,
  nameOf,
  presenciaOf,
  scoreOf,
  ultimaVisitaEfectiva,
  visitChecks,
} from '../utils/calculations';
import { daysBetween, fmtDate, fmtMonth, fmtMonthShort, monthOf, shiftMonth, today } from '../utils/dates';
import {
  Btn,
  EmptyState,
  InfoBanner,
  ModelAccordion,
  MonthNavigator,
  NivelText,
  SectionCard,
  StatusText,
  VisitCheckList,
} from '../components/ui/Primitives';

const STRIP_BG: Record<StatusTone, string> = {
  ok: 'bg-emerald-600 dark:bg-emerald-500',
  bad: 'bg-rose-600 dark:bg-rose-500',
  curso: 'bg-sky-500/50',
  warn: 'bg-amber-500',
  na: 'bg-slate-200 dark:bg-slate-800',
};

export const PresenciaView: React.FC = () => {
  const { ds, month, setMonth, userId, isGerente, openDrawer } = useCoKam();
  const prof = ds.kams[userId];
  const ids = useMemo(() => (isGerente ? kamIds(ds) : prof ? [userId] : []), [ds, isGerente, prof, userId]);
  const t = today();
  const open = month >= monthOf(t);
  const ms = useMemo(() => [-5, -4, -3, -2, -1, 0].map((k) => shiftMonth(month, k)), [month]);

  return (
    <div className="space-y-6">
      <MonthNavigator
        month={month}
        onChange={setMonth}
        action={
          !isGerente && prof?.respaldada ? (
            <Btn variant="primary" onClick={() => openDrawer({ type: 'interaccion', preCuenta: prof.respaldada, preTipo: 'visita_respaldo' })}>
              Registrar visita no programada
            </Btn>
          ) : null
        }
      />

      <ModelAccordion
        title="Presencia en cuenta"
        intro="Mide que el Co-KAM conozca de primera mano la cuenta que respalda y pueda operarla si falta el titular. No basta con ir: la visita debe cumplir las 5 condiciones."
        parts={[
          {
            heading: 'Regla mensual',
            content: <p><strong className="text-slate-900 dark:text-slate-100">1 o más visitas efectivas</strong> al mes a la cuenta respaldada.</p>,
          },
          {
            heading: 'Visita efectiva (5 condiciones)',
            content: (
              <ul className="list-disc pl-4 space-y-1">
                <li>Presencial, en la cuenta</li>
                <li>Con al menos un contacto del mapa</li>
                <li>Aprendizaje nuevo registrado</li>
                <li>Próximo paso con fecha</li>
                <li>Registrada en 7 días o menos</li>
              </ul>
            ),
          },
          {
            heading: 'Qué no cuenta',
            content: (
              <ul className="list-disc pl-4 space-y-1">
                <li>Llamadas o videollamadas (sí cuentan en Contactos)</li>
                <li>Visitas sin contacto identificado o registro tardío</li>
                <li>Visitas a la cuenta de la que es titular</li>
              </ul>
            ),
          },
          {
            heading: 'Niveles',
            content: (
              <div className="space-y-1.5">
                <div><StatusText tone="bad" label="Básico" hideIcon /> · Ninguna visita efectiva en el mes.</div>
                <div><StatusText tone="ok" label="Competente" hideIcon /> · 1 visita efectiva (paga 25 %).</div>
                <div><StatusText tone="curso" label="Experto" hideIcon /> · ≥2 efectivas en áreas distintas.</div>
              </div>
            ),
          },
          {
            heading: 'Señal temprana',
            content: (
              <div className="flex flex-wrap gap-2.5">
                <span>Días desde última efectiva:</span>
                <StatusText tone="ok" label="≤30" hideIcon />
                <StatusText tone="warn" label="31–45" hideIcon />
                <StatusText tone="bad" label=">45" hideIcon />
              </div>
            ),
          },
          {
            heading: 'Evidencia y competencia',
            content: <p>Competencias 11 (célula) y 10 (proceso). Si falla, revisar compromiso y proceso de ventas en OMG.</p>,
          },
        ]}
      />

      {!ids.length ? (
        <EmptyState
          title={isGerente ? 'Todavía no hay Co-KAM registrados' : 'Indica tus cuentas en Programación'}
          description="La presencia se mide sobre la cuenta que cada Co-KAM respalda."
        />
      ) : (
        <>
          {isGerente && (
            <SectionCard title={`Plan de visitas del equipo · ${fmtMonth(month)}`}>
              <div className="overflow-x-auto thin-scroll -mx-5 px-5">
                <table className="w-full min-w-[680px] border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-slate-800 text-left text-xs font-medium text-slate-500">
                      <th className="py-2 pr-3">Co-KAM</th>
                      <th className="py-2 px-2">Cuenta respaldada</th>
                      <th className="py-2 px-2 text-right">Planificadas</th>
                      <th className="py-2 px-2">Próxima visita</th>
                      <th className="py-2 px-2 text-right">Realizadas</th>
                      <th className="py-2 px-2 text-right">Efectivas</th>
                      <th className="py-2 pl-2">Presencia</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {ids.map((u) => {
                      const p = ds.kams[u];
                      const plan = actsOf(ds, u).filter((a) => a.mes === month && a.cuenta === p?.respaldada);
                      const planned = plan.filter((a) => !a.k?.noProgramada);
                      const prox = plan.find((a) => !a.hecha && a.fecha >= t);
                      const s = scoreOf(ds, u, month);
                      return (
                        <tr key={u}>
                          <td className="py-2.5 pr-3 font-medium text-slate-900 dark:text-slate-100">{nameOf(u)}</td>
                          <td className="py-2.5 px-2 text-slate-600 dark:text-slate-300">{p?.respaldada || '—'}</td>
                          <td className="py-2.5 px-2 text-right font-mono text-xs">
                            {planned.length > 0 ? planned.length : <StatusText tone="bad" label="Sin plan" />}
                          </td>
                          <td className="py-2.5 px-2 font-mono text-xs text-slate-600 dark:text-slate-300">
                            {prox ? fmtDate(prox.fecha) : '—'}
                          </td>
                          <td className="py-2.5 px-2 text-right font-mono text-xs tabular-nums">
                            {plan.filter((a) => a.hecha).length}
                          </td>
                          <td className="py-2.5 px-2 text-right font-mono text-xs font-semibold tabular-nums">
                            {s.pz.efectivas.length}
                          </td>
                          <td className="py-2.5 pl-2">
                            <StatusText tone={s.presencia} />
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </SectionCard>
          )}

          <div className="grid grid-cols-1 xl:grid-cols-2 gap-5 items-start">
            {ids.map((u) => {
              const p = ds.kams[u];
              const pz = presenciaOf(ds, u, month);
              const last = ultimaVisitaEfectiva(ds, u, t);
              const dias = last ? daysBetween(last, t) : null;
              const dTone =
                dias == null
                  ? 'bg-rose-50 dark:bg-rose-950/30 text-rose-700 dark:text-rose-400 border-rose-200 dark:border-rose-900/60'
                  : dias <= 30
                    ? 'bg-emerald-50 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-900/60'
                    : dias <= 45
                      ? 'bg-amber-50 dark:bg-amber-950/30 text-amber-700 dark:text-amber-400 border-amber-200 dark:border-amber-900/60'
                      : 'bg-rose-50 dark:bg-rose-950/30 text-rose-700 dark:text-rose-400 border-rose-200 dark:border-rose-900/60';

              const plan = actsOf(ds, u).filter((a) => a.mes === month && p?.respaldada && a.cuenta === p.respaldada);
              const planned = plan.filter((a) => !a.k?.noProgramada);
              const realizadas = plan.filter((a) => a.hecha);
              const prox = plan.find((a) => !a.hecha && a.fecha >= t);
              const s = scoreOf(ds, u, month);
              const mineU = u === userId && !isGerente;

              return (
                <SectionCard
                  key={u}
                  title={nameOf(u)}
                  subtitle={`Respalda ${p?.respaldada || '—'}`}
                  headerRight={
                    <div className="flex items-center gap-3 text-xs">
                      <StatusText tone={s.presencia} />
                      <span className="text-slate-300 dark:text-slate-700">·</span>
                      <NivelText nivel={pz.nivel} />
                    </div>
                  }
                >
                  <div className={`rounded-lg border px-4 py-3 flex items-baseline gap-3 flex-wrap ${dTone}`}>
                    <span className="font-display text-3xl font-semibold tabular-nums leading-none">
                      {dias == null ? '—' : dias}
                    </span>
                    <span className="text-xs font-medium">
                      {dias == null ? 'Sin visitas efectivas registradas' : 'días desde la última visita efectiva'}
                    </span>
                  </div>

                  {/* 6-Month Strip */}
                  <div className="space-y-1.5">
                    <div className="text-xs text-slate-500">Últimos 6 meses</div>
                    <div className="grid grid-cols-6 gap-1.5">
                      {ms.map((m) => {
                        const n = presenciaOf(ds, u, m).efectivas.length;
                        const st: StatusTone =
                          n >= 1
                            ? 'ok'
                            : m >= monthOf(t)
                              ? 'curso'
                              : !actsOf(ds, u).some((a) => a.mes === m)
                                ? 'na'
                                : 'bad';
                        return (
                          <div key={m} className="flex flex-col items-center gap-1" title={`${fmtMonth(m)}: ${n} efectiva(s)`}>
                            <span className="text-[10px] text-slate-500">{fmtMonthShort(m)}</span>
                            <span className={`w-full h-2.5 rounded-xs ${STRIP_BG[st]}`} />
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Funnel */}
                  <div className="space-y-1.5">
                    <div className="text-xs text-slate-500">Plan contra realizado · {fmtMonth(month)}</div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <div className={`px-3 py-2 rounded-lg text-center min-w-[5rem] ${planned.length ? 'bg-slate-100 dark:bg-slate-800/80' : 'bg-rose-50 dark:bg-rose-950/30 text-rose-700 dark:text-rose-400'}`}>
                        <div className="font-display text-lg font-semibold tabular-nums leading-tight">{planned.length}</div>
                        <div className="text-[11px] opacity-80">Planificadas</div>
                      </div>
                      <ArrowRight className="w-4 h-4 text-slate-400 shrink-0" />
                      <div className="px-3 py-2 rounded-lg bg-slate-100 dark:bg-slate-800/80 text-center min-w-[5rem]">
                        <div className="font-display text-lg font-semibold tabular-nums leading-tight">{realizadas.length}</div>
                        <div className="text-[11px] text-slate-500">Realizadas</div>
                      </div>
                      <ArrowRight className="w-4 h-4 text-slate-400 shrink-0" />
                      <div
                        className={`px-3 py-2 rounded-lg text-center min-w-[5rem] ${
                          pz.efectivas.length
                            ? 'bg-emerald-50 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-400'
                            : open
                              ? 'bg-slate-100 dark:bg-slate-800/80'
                              : 'bg-rose-50 dark:bg-rose-950/30 text-rose-700 dark:text-rose-400'
                        }`}
                      >
                        <div className="font-display text-lg font-semibold tabular-nums leading-tight">{pz.efectivas.length}</div>
                        <div className="text-[11px] opacity-80">Efectivas</div>
                      </div>
                    </div>
                    {prox && (
                      <p className="text-xs text-slate-600 dark:text-slate-400">
                        Próxima visita: <strong className="text-slate-900 dark:text-slate-100">{fmtDate(prox.fecha)} {prox.hora}</strong> · {ESTADO_LABEL[prox.estado].text}
                      </p>
                    )}
                  </div>

                  {!planned.length && (
                    <InfoBanner
                      tone="warn"
                      action={
                        mineU && open ? (
                          <Btn size="sm" variant="primary" onClick={() => openDrawer({ type: 'programar', preTipo: 'visita_respaldo' })}>
                            Programar visita
                          </Btn>
                        ) : null
                      }
                    >
                      {open
                        ? `No hay visita planificada a ${p?.respaldada} en ${fmtMonth(month)}.`
                        : `No se planificó visita a ${p?.respaldada} en ${fmtMonth(month)}.`}
                    </InfoBanner>
                  )}

                  {plan.length === 0 ? (
                    <p className="text-xs text-slate-500">Sin visitas planificadas ni registradas en {fmtMonth(month)}.</p>
                  ) : (
                    <div className="space-y-2.5">
                      {plan.map((a) => {
                        const ch = visitChecks(a);
                        const [rTone, rTxt]: [StatusTone, string] = a.hecha
                          ? ch.efectiva
                            ? ['ok', 'Efectiva']
                            : ['bad', 'No efectiva']
                          : a.fecha < t
                            ? ['bad', 'No realizada']
                            : a.fecha === t
                              ? ['curso', 'Hoy']
                              : ['curso', 'Pendiente'];
                        return (
                          <div
                            key={a.id}
                            className={`rounded-lg border p-3 space-y-1.5 ${
                              a.hecha
                                ? 'border-slate-200 dark:border-slate-800 bg-white dark:bg-[#141E24]'
                                : 'border-dashed border-slate-300 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900/40'
                            }`}
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="font-mono font-semibold text-slate-900 dark:text-slate-100">
                                  {fmtDate(a.fecha)} {a.hora ? `· ${a.hora}` : ''}
                                </span>
                                <span className="text-slate-400">·</span>
                                <StatusText tone={rTone} label={rTxt} />
                              </div>
                              <Btn size="sm" onClick={() => openDrawer({ type: 'actividad', actId: a.id, kam: a.kam })}>
                                Ver
                              </Btn>
                            </div>
                            <div className="text-xs text-slate-600 dark:text-slate-400">
                              {TIPO_MAP[a.tipo]?.n}
                              {a.objetivo ? ` · ${a.objetivo}` : ''}
                            </div>
                            {a.hecha && (
                              <>
                                <div className="text-xs text-slate-500">
                                  {labelOf(MODALIDADES, a.k?.modalidad || 'presencial')} · {a.contacto || 'sin contacto'}
                                </div>
                                <VisitCheckList ch={ch} showPresencial showSummary={false} />
                              </>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </SectionCard>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
};
