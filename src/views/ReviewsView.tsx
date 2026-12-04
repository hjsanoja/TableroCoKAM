import React, { useMemo } from 'react';
import { Plus } from 'lucide-react';
import { useCoKam } from '../context/CoKamContext';
import { ASIS_META, SES_TIPO, type StatusTone } from '../types/cokam';
import {
  acuerdosOf,
  asisState,
  asistenciaOf,
  kamIds,
  nameOf,
  respName,
  sesList,
  shortName,
} from '../utils/calculations';
import { DIAS, fmtDate, fmtMonth, parseDate, shiftMonth, today } from '../utils/dates';
import { Btn, ModelAccordion, MonthNavigator, SectionCard, StatTile, StatusText } from '../components/ui/Primitives';

const MATRIX_BTN: Record<StatusTone, string> = {
  ok: 'bg-emerald-600 text-white hover:bg-emerald-700',
  bad: 'bg-rose-600 text-white hover:bg-rose-700',
  warn: 'bg-amber-600 text-white hover:bg-amber-700',
  curso: 'bg-sky-600 text-white hover:bg-sky-700',
  na: 'bg-slate-100 dark:bg-slate-800 text-slate-500 hover:bg-slate-200 dark:hover:bg-slate-700',
};

export const ReviewsView: React.FC = () => {
  const { ds, month, setMonth, userId, isGerente, openDrawer } = useCoKam();
  const ids = useMemo(() => (isGerente ? kamIds(ds) : ds.kams[userId] ? [userId] : []), [ds, isGerente, userId]);
  const t = today();

  const data = useMemo(() => {
    const ses = sesList(ds, month).filter((s) => isGerente || s.convocados.includes(userId));
    const asisAll = ids.map((u) => asistenciaOf(ds, u, month));
    const pres = asisAll.reduce((a, x) => a + x.presentes, 0);
    const base = asisAll.reduce((a, x) => a + x.base - x.pend, 0);
    const porReg = ses.filter((s) => s.estado === 'convocada' && s.fecha < t).length;
    const qms = [shiftMonth(month, -2), shiftMonth(month, -1), month];
    const qSes = qms.flatMap((m) => sesList(ds, m)).filter((s) => isGerente || s.convocados.includes(userId));
    const acuerdos = qSes
      .flatMap((s) => acuerdosOf(ds, s))
      .filter((a) => isGerente || a.resp === userId)
      .sort(
        (a, b) =>
          ({ vencido: 0, abierto: 1, hecho: 2 }[a.estado] - { vencido: 0, abierto: 1, hecho: 2 }[b.estado]) ||
          (a.fecha || '').localeCompare(b.fecha || ''),
      );
    const venc = acuerdos.filter((a) => a.estado === 'vencido').length;
    const cols = qSes.filter((s) => s.estado !== 'cancelada' && ids.some((u) => s.convocados.includes(u)));
    return { ses, asisAll, pres, base, porReg, qms, acuerdos, venc, cols };
  }, [ds, month, isGerente, userId, ids, t]);

  return (
    <div className="space-y-6">
      <MonthNavigator
        month={month}
        onChange={setMonth}
        action={
          isGerente ? (
            <Btn variant="primary" onClick={() => openDrawer({ type: 'convocar' })}>
              <Plus className="w-4 h-4" />
              Convocar sesión
            </Btn>
          ) : null
        }
      />

      <ModelAccordion
        title="Asistencia a account reviews y QBR"
        intro="Mide la participación del Co-KAM en el gobierno de la cuenta respaldada. La asistencia y las actas las registra el gerente."
        parts={[
          {
            heading: 'Dos tipos de sesión',
            content: (
              <ul className="list-disc pl-4 space-y-1">
                <li>Account review: interna mensual para revisar plan, oportunidades, riesgos y compromisos.</li>
                <li>QBR: trimestral con el cliente para revisar KPI y plan conjunto.</li>
              </ul>
            ),
          },
          {
            heading: 'Regla',
            content: <p><strong className="text-slate-900 dark:text-slate-100">100 % de asistencia</strong> a las sesiones convocadas en el trimestre. Una ausencia no justificada incumple.</p>,
          },
          {
            heading: 'Registro y actas',
            content: <p>El gerente convoca, marca asistencia (presente, tarde, justificada o ausente) y guarda minuta, archivos y acuerdos.</p>,
          },
          {
            heading: 'Ausencia justificada',
            content: <p>No cuenta en contra si el gerente la aprueba (máx. 1 por trimestre). Llegar tarde cuenta como presente pero queda registrado.</p>,
          },
          {
            heading: 'Competencias',
            content: <p>11 Trabajo en célula, 9 Orquestación interna y 8 Credibilidad ejecutiva en el QBR.</p>,
          },
        ]}
      />

      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3.5">
        <StatTile
          value={`${data.ses.filter((s) => s.estado === 'realizada').length} de ${data.ses.filter((s) => s.estado !== 'cancelada').length}`}
          label="Sesiones realizadas del mes"
        />
        <StatTile
          value={data.base > 0 ? `${Math.round((data.pres / data.base) * 100)} %` : '—'}
          label={`${isGerente ? 'Asistencia equipo' : 'Mi asistencia'} en realizadas`}
          tone={data.base > 0 && data.pres === data.base ? 'good' : data.base > 0 ? 'alert' : 'default'}
        />
        <StatTile
          value={data.asisAll.reduce((a, x) => a + x.aus, 0)}
          label="Ausencias no justificadas"
          tone={data.asisAll.some((x) => x.aus > 0) ? 'alert' : 'good'}
        />
        {isGerente ? (
          <StatTile value={data.porReg} label="Sesiones pasadas sin acta" tone={data.porReg > 0 ? 'alert' : 'good'} />
        ) : (
          <StatTile value={data.asisAll.reduce((a, x) => a + x.pend, 0)} label="Sesiones por venir" />
        )}
        <StatTile
          value={data.venc}
          label="Compromisos vencidos (trim.)"
          tone={data.venc > 0 ? 'alert' : 'good'}
        />
      </div>

      {/* Sessions of the month */}
      <SectionCard title={`Sesiones de ${fmtMonth(month)}`}>
        {data.ses.length === 0 ? (
          <p className="text-sm text-slate-500">
            {isGerente ? 'No hay sesiones convocadas este mes.' : 'No tienes sesiones convocadas este mes.'}
          </p>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {data.ses.map((s) => {
              const tp = SES_TIPO[s.tipo];
              const past = s.fecha < t;
              const dObj = parseDate(s.fecha);
              const ac = acuerdosOf(ds, s);
              const stTone: StatusTone =
                s.estado === 'realizada' ? 'ok' : s.estado === 'cancelada' ? 'na' : past ? 'warn' : 'curso';
              const stLbl =
                s.estado === 'realizada'
                  ? 'Acta registrada'
                  : s.estado === 'cancelada'
                    ? 'Cancelada'
                    : past
                      ? 'Sin registrar'
                      : 'Convocada';

              return (
                <div key={s.id} className="py-3.5 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div className="flex items-start gap-4 min-w-0">
                    <div className="w-12 shrink-0 text-center rounded-lg bg-slate-100 dark:bg-slate-800/80 py-1.5">
                      <div className="font-display text-lg font-semibold leading-none text-slate-900 dark:text-slate-100 tabular-nums">
                        {dObj.getDate()}
                      </div>
                      <div className="text-[10px] uppercase text-slate-500 mt-0.5">{DIAS[dObj.getDay()]}</div>
                      {s.hora && <div className="font-mono text-[10px] text-slate-500">{s.hora}</div>}
                    </div>
                    <div className="space-y-1.5 min-w-0">
                      <div className="flex flex-wrap items-center gap-2 text-sm">
                        <span className="font-semibold text-slate-900 dark:text-slate-100">
                          {tp.n} · {s.cuenta}
                        </span>
                        <span className="text-xs text-slate-400">· {tp.s}</span>
                        <StatusText tone={stTone} label={stLbl} />
                      </div>
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
                        {s.convocados.map((u) => {
                          const st = asisState(s, u);
                          return (
                            <span key={u} className="inline-flex items-center gap-1 text-slate-600 dark:text-slate-300">
                              <StatusText tone={ASIS_META[st].tone} label={ASIS_META[st].short} hideIcon />
                              <span>{shortName(u)}</span>
                            </span>
                          );
                        })}
                      </div>
                      {(s.acta?.minuta || (s.acta?.adjuntos?.length ?? 0) > 0 || ac.length > 0) && (
                        <div className="text-xs text-slate-500 flex flex-wrap items-center gap-2">
                          {s.acta?.minuta && <span>Minuta registrada</span>}
                          {(s.acta?.adjuntos?.length ?? 0) > 0 && (
                            <span>
                              · {s.acta!.adjuntos.length} archivo{s.acta!.adjuntos.length > 1 ? 's' : ''}
                            </span>
                          )}
                          {ac.length > 0 && (
                            <span>
                              · {ac.length} acuerdos ({ac.filter((a) => a.hecho).length} cumplidos
                              {ac.some((a) => a.estado === 'vencido')
                                ? `, ${ac.filter((a) => a.estado === 'vencido').length} vencidos`
                                : ''}
                              )
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {isGerente && s.estado === 'convocada' && past && (
                      <Btn size="sm" variant="primary" onClick={() => openDrawer({ type: 'registroSesion', sesId: s.id })}>
                        Registrar acta
                      </Btn>
                    )}
                    <Btn size="sm" onClick={() => openDrawer({ type: 'sesion', sesId: s.id })}>
                      Ver
                    </Btn>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </SectionCard>

      {/* Quarterly Attendance Matrix */}
      <SectionCard
        title="Asistencia del trimestre"
        subtitle={`${fmtMonth(data.qms[0])} a ${fmtMonth(data.qms[2])}. ✓ presente · T tarde · J justificada · ✕ ausente · ? sin registrar · · pendiente.`}
      >
        {data.cols.length === 0 ? (
          <p className="text-sm text-slate-500">Sin sesiones en el trimestre.</p>
        ) : (
          <div className="overflow-x-auto thin-scroll -mx-5 px-5">
            <table className="w-full min-w-[600px] border-collapse text-sm">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-500">
                  <th className="py-2 pr-3 text-left">Co-KAM</th>
                  {data.cols.map((s) => (
                    <th key={s.id} className="py-2 px-1.5 text-center" title={`${SES_TIPO[s.tipo].n} · ${s.cuenta}`}>
                      <div className="font-mono text-[11px]">{fmtDate(s.fecha).split(' ').slice(1).join(' ')}</div>
                      <div className="text-[10px] font-semibold text-slate-700 dark:text-slate-300">
                        {s.tipo === 'qbr' ? 'QBR' : 'AR'}
                      </div>
                      <div className="text-[10px] text-slate-400">{s.cuenta.replace('Droguería ', '').slice(0, 7)}</div>
                    </th>
                  ))}
                  <th className="py-2 pl-3 text-left">Trimestre</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {ids.map((u) => {
                  const qa = data.qms.map((m) => asistenciaOf(ds, u, m));
                  const aus = qa.reduce((a, x) => a + x.aus, 0);
                  const pend = qa.reduce((a, x) => a + x.pend, 0);
                  const p = qa.reduce((a, x) => a + x.presentes, 0);
                  const tard = qa.reduce((a, x) => a + x.tarde, 0);
                  const st: StatusTone = aus > 0 ? 'bad' : pend > 0 ? 'curso' : p > 0 ? 'ok' : 'na';
                  return (
                    <tr key={u}>
                      <td className="py-2.5 pr-3">
                        <div className="font-medium text-slate-900 dark:text-slate-100">{nameOf(u)}</div>
                        {tard > 0 && <div className="text-[11px] text-slate-500">{tard} tardanza(s)</div>}
                      </td>
                      {data.cols.map((s) => {
                        if (!s.convocados.includes(u)) return <td key={s.id} className="py-2 px-1 text-center text-slate-300">—</td>;
                        const a = asisState(s, u);
                        return (
                          <td key={s.id} className="py-2 px-1 text-center">
                            <button
                              type="button"
                              onClick={() => openDrawer({ type: 'sesion', sesId: s.id })}
                              title={`${ASIS_META[a].label} · ${SES_TIPO[s.tipo].n} ${s.cuenta}`}
                              className={`w-7 h-7 rounded-md font-mono text-xs font-bold transition-colors cursor-pointer ${MATRIX_BTN[ASIS_META[a].tone]}`}
                            >
                              {ASIS_META[a].short}
                            </button>
                          </td>
                        );
                      })}
                      <td className="py-2.5 pl-3">
                        <StatusText
                          tone={st}
                          label={aus > 0 ? `${aus} ausencia(s)` : pend > 0 ? 'En curso' : p > 0 ? '100 %' : 'Sin sesiones'}
                        />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </SectionCard>

      {/* Agreements Table */}
      <SectionCard title={isGerente ? 'Compromisos de las actas · trimestre' : 'Mis compromisos · trimestre'}>
        {data.acuerdos.length === 0 ? (
          <p className="text-sm text-slate-500">Sin acuerdos registrados.</p>
        ) : (
          <div className="overflow-x-auto thin-scroll -mx-5 px-5">
            <table className="w-full min-w-[600px] border-collapse text-sm">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-left text-xs font-medium text-slate-500">
                  <th className="py-2 pr-3">Acuerdo</th>
                  <th className="py-2 px-2">Sesión</th>
                  <th className="py-2 px-2">Responsable</th>
                  <th className="py-2 px-2">Fecha límite</th>
                  <th className="py-2 pl-2">Estado</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {data.acuerdos.map((a) => (
                  <tr
                    key={a.key}
                    onClick={() => openDrawer({ type: 'sesion', sesId: a.s.id })}
                    className="cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/40"
                  >
                    <td className="py-2.5 pr-3 font-medium text-slate-900 dark:text-slate-100">{a.texto}</td>
                    <td className="py-2.5 px-2 text-xs text-slate-600 dark:text-slate-300">
                      {a.s.tipo === 'qbr' ? 'QBR' : 'Review'} {a.s.cuenta} · {fmtDate(a.s.fecha)}
                    </td>
                    <td className="py-2.5 px-2 text-xs">{respName(a.resp)}</td>
                    <td className="py-2.5 px-2 font-mono text-xs whitespace-nowrap">{fmtDate(a.fecha)}</td>
                    <td className="py-2.5 pl-2">
                      <StatusText
                        tone={a.estado === 'hecho' ? 'ok' : a.estado === 'vencido' ? 'bad' : 'curso'}
                        label={a.estado === 'hecho' ? 'Cumplido' : a.estado === 'vencido' ? 'Vencido' : 'Abierto'}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </SectionCard>
    </div>
  );
};
