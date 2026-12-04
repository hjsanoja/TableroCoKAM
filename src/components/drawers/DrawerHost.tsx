import React, { useEffect, useState } from 'react';
import { ArrowLeft, FileText, Upload, X } from 'lucide-react';
import { useCoKam, type DrawerPayload } from '../../context/CoKamContext';
import {
  ACTITUDES,
  AGENDA_DEF,
  AREAS,
  ASIS_META,
  CON_CONTACTO,
  CUENTAS,
  CUENTAS_PRINCIPALES,
  ESTADO_LABEL,
  INFLUENCIAS,
  MODALIDADES,
  MOTIVOS,
  NIVELES,
  PROB_TXT,
  ROLES,
  SES_TIPO,
  TIPOS,
  TIPO_MAP,
  UNS,
  labelOf,
  normActitud,
  type ActivityTypeId,
  type AttachmentRecord,
  type Modalidad,
  type ProbabilidadId,
  type ResolvedChangeRequest,
  type SesionTipo,
  type UnidadNegocioId,
} from '../../types/cokam';
import {
  actsOf,
  acuerdosOf,
  asisState,
  contactById,
  kamIds,
  lastSurvey,
  nameOf,
  npsCat,
  pesosOf,
  regionesOf,
  reqsOf,
  respName,
  ventaCuenta,
  visitChecks,
  wsCalc,
  wsOppsOf,
} from '../../utils/calculations';
import {
  addDays,
  daysBetween,
  fmtDate,
  fmtNum,
  fmtPct,
  fmtSize,
  fmtStamp,
  monthOf,
  newId,
  slug,
  today,
} from '../../utils/dates';
import { Btn, Field, InfoBanner, StatusText, VisitCheckList, inputCls } from '../ui/Primitives';

const cellId = (un: UnidadNegocioId, reg: string) => `${un}__${slug(reg)}`;

export const DrawerHost: React.FC = () => {
  const { drawers, popDrawer, closeAllDrawers } = useCoKam();

  useEffect(() => {
    if (!drawers.length) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') popDrawer();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [drawers.length, popDrawer]);

  if (!drawers.length) return null;
  const active = drawers[drawers.length - 1];
  const hasParent = drawers.length > 1;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-slate-950/45 backdrop-blur-[1px]"
      onClick={(e) => {
        if (e.target === e.currentTarget) closeAllDrawers();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        className="w-full max-w-lg h-full bg-white dark:bg-[#11191E] border-l border-slate-200 dark:border-slate-800 shadow-2xl flex flex-col overflow-hidden"
      >
        <DrawerContent payload={active} hasParent={hasParent} onBack={popDrawer} onClose={closeAllDrawers} />
      </div>
    </div>
  );
};

const DrawerFrame: React.FC<{
  title: string;
  subtitle?: string;
  hasParent: boolean;
  onBack: () => void;
  onClose: () => void;
  children: React.ReactNode;
}> = ({ title, subtitle, hasParent, onBack, onClose, children }) => (
  <>
    <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-start justify-between gap-3 shrink-0">
      <div className="flex items-start gap-2.5 min-w-0">
        {hasParent && (
          <button
            type="button"
            onClick={onBack}
            aria-label="Volver al panel anterior"
            className="w-8 h-8 -ml-1 mt-0.5 grid place-items-center rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer shrink-0"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
        )}
        <div className="min-w-0">
          <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100 leading-snug">
            {title}
          </h2>
          {subtitle && <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{subtitle}</p>}
        </div>
      </div>
      <button
        type="button"
        onClick={onClose}
        aria-label="Cerrar panel"
        className="w-8 h-8 grid place-items-center rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer shrink-0"
      >
        <X className="w-4 h-4" />
      </button>
    </div>
    <div className="flex-1 overflow-y-auto px-5 py-5 space-y-5 thin-scroll">{children}</div>
  </>
);

const DrawerContent: React.FC<{
  payload: DrawerPayload;
  hasParent: boolean;
  onBack: () => void;
  onClose: () => void;
}> = ({ payload, hasParent, onBack, onClose }) => {
  switch (payload.type) {
    case 'programar':
      return <ProgramarDrawer preDate={payload.preDate} preTipo={payload.preTipo} hasParent={hasParent} onBack={onBack} onClose={onClose} />;
    case 'actividad':
      return <ActividadDrawer actId={payload.actId} kam={payload.kam} hasParent={hasParent} onBack={onBack} onClose={onClose} />;
    case 'interaccion':
      return <InteraccionDrawer preCuenta={payload.preCuenta} preTipo={payload.preTipo} hasParent={hasParent} onBack={onBack} onClose={onClose} />;
    case 'contacto':
      return <ContactoDrawer acc={payload.acc} id={payload.id || null} hasParent={hasParent} onBack={onBack} onClose={onClose} />;
    case 'encuesta':
      return <EncuestaDrawer acc={payload.acc} cid={payload.cid} hasParent={hasParent} onBack={onBack} onClose={onClose} />;
    case 'perfil':
      return <PerfilDrawer hasParent={hasParent} onBack={onBack} onClose={onClose} />;
    case 'ventas':
      return <VentasDrawer preAcc={payload.preAcc} hasParent={hasParent} onBack={onBack} onClose={onClose} />;
    case 'configCelula':
      return <ConfigCelulaDrawer cel={payload.cel} hasParent={hasParent} onBack={onBack} onClose={onClose} />;
    case 'convocar':
      return <ConvocarDrawer sesId={payload.sesId} hasParent={hasParent} onBack={onBack} onClose={onClose} />;
    case 'registroSesion':
      return <RegistroSesionDrawer sesId={payload.sesId} hasParent={hasParent} onBack={onBack} onClose={onClose} />;
    case 'sesion':
      return <SesionDetailDrawer sesId={payload.sesId} hasParent={hasParent} onBack={onBack} onClose={onClose} />;
    case 'wsCell':
      return <WsCellDrawer acc={payload.acc} un={payload.un} region={payload.region} hasParent={hasParent} onBack={onBack} onClose={onClose} />;
    case 'wsOpp':
      return <WsOppDrawer acc={payload.acc} id={payload.id || null} pre={payload.pre} hasParent={hasParent} onBack={onBack} onClose={onClose} />;
    case 'dayList':
      return <DayListDrawer payload={payload} hasParent={hasParent} onBack={onBack} onClose={onClose} />;
  }
};

// Shared Contact Picker (uses pushDrawer so parent form state is preserved!)
const ContactPickerField: React.FC<{
  acc: string;
  selected: string[];
  onChange: (ids: string[]) => void;
}> = ({ acc, selected, onChange }) => {
  const { ds, pushDrawer } = useCoKam();
  const list = Object.entries(ds.contactos[acc] || {}).filter(([, c]) => !c.baja);

  const toggle = (id: string) => {
    onChange(selected.includes(id) ? selected.filter((x) => x !== id) : [...selected, id]);
  };

  return (
    <div className="space-y-2">
      <div className="max-h-48 overflow-y-auto rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1418] p-2.5 space-y-1.5 thin-scroll">
        {list.length === 0 ? (
          <p className="text-xs text-slate-500">Esta cuenta aún no tiene contactos registrados.</p>
        ) : (
          list.map(([id, c]) => (
            <label key={id} className="flex items-start gap-2 text-xs cursor-pointer py-0.5">
              <input
                type="checkbox"
                checked={selected.includes(id)}
                onChange={() => toggle(id)}
                className="mt-0.5 rounded border-slate-300 text-brand-600 focus:ring-brand-500"
              />
              <span>
                <strong className="font-medium text-slate-800 dark:text-slate-200">
                  {c.cargo}
                  {c.nombre ? ` · ${c.nombre}` : ''}
                </strong>
                <span className="text-slate-500 dark:text-slate-400"> · {c.area}</span>
              </span>
            </label>
          ))
        )}
      </div>
      <button
        type="button"
        onClick={() => pushDrawer({ type: 'contacto', acc, id: null })}
        className="text-xs font-medium text-brand-600 dark:text-brand-200 hover:underline cursor-pointer"
      >
        + Agregar un contacto nuevo a {acc}
      </button>
    </div>
  );
};

// 1. Programar actividad
const ProgramarDrawer: React.FC<{
  preDate?: string;
  preTipo?: ActivityTypeId;
  hasParent: boolean;
  onBack: () => void;
  onClose: () => void;
}> = ({ preDate, preTipo, hasParent, onBack, onClose }) => {
  const { ds, userId, createAct } = useCoKam();
  const prof = ds.kams[userId];
  const initialTipo: ActivityTypeId = preTipo || 'visita_titular';
  const [fecha, setFecha] = useState(preDate && preDate >= today() ? preDate : today());
  const [hora, setHora] = useState('09:00');
  const [tipo, setTipo] = useState<ActivityTypeId>(initialTipo);
  const [cuenta, setCuenta] = useState<string>(
    initialTipo === 'visita_respaldo' && prof?.respaldada ? prof.respaldada : prof?.titular || CUENTAS[0],
  );
  const [objetivo, setObjetivo] = useState('');
  const [contacto, setContacto] = useState('');
  const [err, setErr] = useState('');

  const handleTipoChange = (next: ActivityTypeId) => {
    setTipo(next);
    if (next === 'visita_respaldo' && prof?.respaldada) setCuenta(prof.respaldada);
    else if (prof?.titular) setCuenta(prof.titular);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErr('');
    if (!fecha || fecha < today()) {
      setErr('Elige una fecha de hoy en adelante.');
      return;
    }
    if (!objetivo.trim()) {
      setErr('Escribe el objetivo de la actividad.');
      return;
    }
    createAct({ fecha, hora, tipo, cuenta, objetivo: objetivo.trim(), contacto: contacto.trim() });
    onClose();
  };

  return (
    <DrawerFrame title="Programar actividad" hasParent={hasParent} onBack={onBack} onClose={onClose}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <Field label="Fecha" htmlFor="p-fecha">
            <input id="p-fecha" type="date" min={today()} value={fecha} onChange={(e) => setFecha(e.target.value)} className={inputCls} required />
          </Field>
          <Field label="Hora" htmlFor="p-hora">
            <input id="p-hora" type="time" value={hora} onChange={(e) => setHora(e.target.value)} className={inputCls} required />
          </Field>
        </div>
        <Field label="Tipo de actividad" htmlFor="p-tipo" hint="Las que llevan indicador alimentan el tablero.">
          <select id="p-tipo" value={tipo} onChange={(e) => handleTipoChange(e.target.value as ActivityTypeId)} className={inputCls}>
            {TIPOS.filter((t) => t.id !== 'review' && t.id !== 'qbr').map((t) => (
              <option key={t.id} value={t.id}>
                {t.n}
                {t.ind ? ` · ${t.ind}` : ''}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Cuenta" htmlFor="p-cuenta">
          <select id="p-cuenta" value={cuenta} onChange={(e) => setCuenta(e.target.value)} className={inputCls}>
            {CUENTAS.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Objetivo" htmlFor="p-obj">
          <textarea
            id="p-obj"
            rows={3}
            maxLength={400}
            value={objetivo}
            onChange={(e) => setObjetivo(e.target.value)}
            placeholder="Qué quieres lograr en esta actividad"
            className={inputCls}
            required
          />
        </Field>
        <Field label="Contacto o área previsto (opcional)" htmlFor="p-cont" hint="Al marcarla como realizada eliges los contactos del mapa.">
          <input id="p-cont" type="text" maxLength={120} value={contacto} onChange={(e) => setContacto(e.target.value)} placeholder="Ej.: Gerencia de categoría" className={inputCls} />
        </Field>
        <InfoBanner tone="warn">
          Una vez programada, la actividad no se puede eliminar. Si necesitas moverla, envía una solicitud de cambio al gerente.
        </InfoBanner>
        {err && <p role="alert" className="text-xs font-medium text-rose-600 dark:text-rose-400">{err}</p>}
        <div className="flex items-center gap-2 pt-2">
          <Btn variant="primary" type="submit">Programar</Btn>
          <Btn onClick={onClose}>Cancelar</Btn>
        </div>
      </form>
    </DrawerFrame>
  );
};

// 2. Detalle de actividad
const ActividadDrawer: React.FC<{
  actId: string;
  kam: string;
  hasParent: boolean;
  onBack: () => void;
  onClose: () => void;
}> = ({ actId, kam, hasParent, onBack, onClose }) => {
  const { ds, userId, isGerente, createReq, saveResult, decideReq } = useCoKam();
  const act = actsOf(ds, kam).find((a) => a.id === actId);

  const [reqFecha, setReqFecha] = useState('');
  const [reqHora, setReqHora] = useState(act?.hora || '09:00');
  const [reqMot, setReqMot] = useState('');
  const [reqErr, setReqErr] = useState('');

  const [mod, setMod] = useState<Modalidad>('presencial');
  const [picked, setPicked] = useState<string[]>([]);
  const [apr, setApr] = useState('');
  const [prox, setProx] = useState('');
  const [proxF, setProxF] = useState('');
  const [simpleRes, setSimpleRes] = useState('');
  const [resErr, setResErr] = useState('');

  if (!act) {
    return (
      <DrawerFrame title="Actividad" hasParent={hasParent} onBack={onBack} onClose={onClose}>
        <p className="text-sm text-slate-500">Actividad no encontrada.</p>
      </DrawerFrame>
    );
  }

  const mine = act.kam === userId;
  const reqs = reqsOf(ds, act.kam).filter((r) => r.act === act.id);
  const needsContact = CON_CONTACTO.includes(act.tipo);
  const late = daysBetween(act.fecha, today()) > 7;
  const isRespaldo = act.tipo === 'visita_respaldo' || ds.kams[act.kam]?.respaldada === act.cuenta;

  const submitReq = (e: React.FormEvent) => {
    e.preventDefault();
    setReqErr('');
    if (!reqFecha || reqFecha < today()) {
      setReqErr('Elige la nueva fecha, de hoy en adelante.');
      return;
    }
    if (reqFecha === act.fecha && reqHora === act.hora) {
      setReqErr('La nueva fecha y hora son iguales a las actuales.');
      return;
    }
    if (!reqMot.trim()) {
      setReqErr('Explica el motivo del cambio.');
      return;
    }
    createReq(act, { fecha: reqFecha, hora: reqHora, motivo: reqMot.trim() });
    onClose();
  };

  const submitResult = (e: React.FormEvent) => {
    e.preventDefault();
    setResErr('');
    if (!needsContact) {
      saveResult(act, { resultado: simpleRes.trim() });
      onClose();
      return;
    }
    if (!picked.length) {
      setResErr('Marca al menos un contacto de la cuenta.');
      return;
    }
    if (!apr.trim()) {
      setResErr('Escribe el aprendizaje nuevo.');
      return;
    }
    if (!prox.trim()) {
      setResErr('Escribe el próximo paso.');
      return;
    }
    const contactoText = picked
      .map((id) => contactById(ds, act.cuenta, id)?.cargo)
      .filter(Boolean)
      .join(', ');
    saveResult(act, {
      modalidad: mod,
      contactos: picked,
      aprendizaje: apr.trim(),
      resultado: apr.trim(),
      proximo: prox.trim(),
      proximoFecha: proxF || '',
      contacto: contactoText,
    });
    onClose();
  };

  return (
    <DrawerFrame
      title={TIPO_MAP[act.tipo]?.n || 'Actividad'}
      subtitle={`${nameOf(act.kam)} · ${act.cuenta}`}
      hasParent={hasParent}
      onBack={onBack}
      onClose={onClose}
    >
      <div className="flex flex-wrap items-center gap-3 text-xs">
        <StatusText tone={ESTADO_LABEL[act.estado].tone} label={ESTADO_LABEL[act.estado].text} />
        <span className="text-slate-300 dark:text-slate-700">·</span>
        {act.hecha ? (
          <StatusText tone="ok" label="Realizada" />
        ) : act.fecha < today() ? (
          <StatusText tone="bad" label="No realizada" />
        ) : (
          <StatusText tone="curso" label="Pendiente" />
        )}
      </div>

      <dl className="grid grid-cols-[7.5rem_1fr] gap-y-2 gap-x-3 text-sm border-y border-slate-200 dark:border-slate-800 py-3.5">
        <dt className="text-slate-500 dark:text-slate-400">Fecha</dt>
        <dd className="font-mono text-xs sm:text-sm tabular-nums">
          {fmtDate(act.fecha)}
          {act.hora ? ` · ${act.hora}` : ''}
        </dd>
        <dt className="text-slate-500 dark:text-slate-400">Indicador</dt>
        <dd>{TIPO_MAP[act.tipo]?.ind || 'No aplica'}</dd>
        <dt className="text-slate-500 dark:text-slate-400">Objetivo</dt>
        <dd>{act.objetivo || '—'}</dd>
        <dt className="text-slate-500 dark:text-slate-400">Contactos</dt>
        <dd>{act.contacto || '—'}</dd>
        {act.hecha && act.k?.modalidad && (
          <>
            <dt className="text-slate-500 dark:text-slate-400">Modalidad</dt>
            <dd>{labelOf(MODALIDADES, act.k.modalidad)}</dd>
          </>
        )}
        {act.hecha && (
          <>
            <dt className="text-slate-500 dark:text-slate-400">{act.k?.aprendizaje ? 'Aprendizaje' : 'Resultado'}</dt>
            <dd>{act.k?.aprendizaje || act.resultado || '—'}</dd>
          </>
        )}
        {act.hecha && act.k?.proximo && (
          <>
            <dt className="text-slate-500 dark:text-slate-400">Próximo paso</dt>
            <dd>
              {act.k.proximo}
              {act.k.proximoFecha ? ` · ${fmtDate(act.k.proximoFecha)}` : ''}
            </dd>
          </>
        )}
      </dl>

      {act.hecha && needsContact && <VisitCheckList ch={visitChecks(act)} showPresencial={isRespaldo} />}

      {act.o?.movida && (
        <p className="text-xs text-slate-500 dark:text-slate-400 font-mono">
          Fecha original: {fmtDate(act.o.fechaOriginal)} {act.o.horaOriginal || ''}
        </p>
      )}

      {reqs.length > 0 && (
        <div className="space-y-2">
          <h3 className="text-xs font-semibold text-slate-700 dark:text-slate-300">Historial de cambios</h3>
          <div className="space-y-2 border-t border-slate-200 dark:border-slate-800 pt-2">
            {reqs.map((r) => (
              <div key={r.id} className="text-xs space-y-1 pb-2 border-b border-slate-100 dark:border-slate-800/70">
                <div className="font-mono">
                  <del className="text-slate-400">
                    {fmtDate(r.de)} {r.deHora}
                  </del>{' '}
                  → <span className="font-semibold">{fmtDate(r.a)} {r.aHora}</span>
                </div>
                <div className="text-slate-500 dark:text-slate-400">Motivo: {r.motivo}</div>
                <StatusText
                  tone={r.dec ? (r.dec.estado === 'aprobada' ? 'ok' : 'bad') : 'warn'}
                  label={r.dec ? (r.dec.estado === 'aprobada' ? 'Aprobado' : 'Rechazado') : 'Pendiente'}
                />
                {r.dec?.comentario && <div className="text-slate-700 dark:text-slate-300">Gerente: {r.dec.comentario}</div>}
              </div>
            ))}
          </div>
        </div>
      )}

      {isGerente && act.pending && !mine && (
        <DecisionFormInline req={act.pending} onDecide={(ok, com) => { decideReq(act.pending!, ok, com); onClose(); }} />
      )}

      {mine && (
        <div className="space-y-5">
          {act.pending ? (
            <InfoBanner>Tienes una solicitud de cambio pendiente. El gerente debe responderla antes de pedir otra.</InfoBanner>
          ) : (
            act.fecha >= today() &&
            !act.hecha && (
              <form onSubmit={submitReq} className="space-y-3 pt-4 border-t border-slate-200 dark:border-slate-800">
                <h3 className="text-sm font-semibold">Solicitar cambio de fecha</h3>
                <div className="grid grid-cols-2 gap-3">
                  <Field label="Nueva fecha" htmlFor="req-f">
                    <input id="req-f" type="date" min={today()} value={reqFecha} onChange={(e) => setReqFecha(e.target.value)} className={inputCls} required />
                  </Field>
                  <Field label="Nueva hora" htmlFor="req-h">
                    <input id="req-h" type="time" value={reqHora} onChange={(e) => setReqHora(e.target.value)} className={inputCls} />
                  </Field>
                </div>
                <Field label="Motivo" htmlFor="req-m">
                  <textarea id="req-m" rows={2} maxLength={300} value={reqMot} onChange={(e) => setReqMot(e.target.value)} placeholder="Por qué necesitas moverla" className={inputCls} required />
                </Field>
                {reqErr && <p className="text-xs font-medium text-rose-600">{reqErr}</p>}
                <Btn variant="primary" type="submit">Enviar al gerente</Btn>
              </form>
            )
          )}

          {!act.hecha && act.fecha <= today() && (
            <form onSubmit={submitResult} className="space-y-3 pt-4 border-t border-slate-200 dark:border-slate-800">
              <h3 className="text-sm font-semibold">Registrar que se realizó</h3>
              {late && (
                <InfoBanner tone="warn">
                  Han pasado más de 7 días desde la fecha: el registro queda como tardío y no cuenta para Presencia ni Contactos.
                </InfoBanner>
              )}
              {needsContact ? (
                <>
                  <Field label="Modalidad" htmlFor="res-mod" hint="Solo la visita presencial cuenta para Presencia.">
                    <select id="res-mod" value={mod} onChange={(e) => setMod(e.target.value as Modalidad)} className={inputCls}>
                      {MODALIDADES.map(([v, n]) => (
                        <option key={v} value={v}>
                          {n}
                        </option>
                      ))}
                    </select>
                  </Field>
                  <Field label="Con quién te reuniste">
                    <ContactPickerField acc={act.cuenta} selected={picked} onChange={setPicked} />
                  </Field>
                  <Field label="Aprendizaje nuevo" htmlFor="res-apr">
                    <textarea id="res-apr" rows={2} maxLength={400} value={apr} onChange={(e) => setApr(e.target.value)} placeholder="Prioridad, problema, decisión, cambio de persona…" className={inputCls} />
                  </Field>
                  <div className="grid grid-cols-2 gap-3">
                    <Field label="Próximo paso" htmlFor="res-prox">
                      <input id="res-prox" type="text" maxLength={200} value={prox} onChange={(e) => setProx(e.target.value)} placeholder="Qué sigue" className={inputCls} />
                    </Field>
                    <Field label="Fecha próximo paso" htmlFor="res-proxf">
                      <input id="res-proxf" type="date" min={today()} value={proxF} onChange={(e) => setProxF(e.target.value)} className={inputCls} />
                    </Field>
                  </div>
                </>
              ) : (
                <Field label="Resultado" htmlFor="res-simple">
                  <textarea id="res-simple" rows={2} maxLength={400} value={simpleRes} onChange={(e) => setSimpleRes(e.target.value)} placeholder="Qué pasó y próximo paso" className={inputCls} />
                </Field>
              )}
              {resErr && <p className="text-xs font-medium text-rose-600">{resErr}</p>}
              <Btn variant="ok" type="submit">Marcar como realizada</Btn>
            </form>
          )}
        </div>
      )}
    </DrawerFrame>
  );
};

export const DecisionFormInline: React.FC<{
  req: ResolvedChangeRequest;
  onDecide: (ok: boolean, comentario: string) => void;
}> = ({ req, onDecide }) => {
  const [com, setCom] = useState('');
  const [err, setErr] = useState('');

  const handle = (ok: boolean) => {
    setErr('');
    if (!ok && !com.trim()) {
      setErr('Escribe por qué rechazas el cambio.');
      return;
    }
    onDecide(ok, com.trim());
  };

  return (
    <div className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900/50 p-3.5 space-y-2.5">
      <div className="flex flex-wrap items-baseline justify-between gap-2 text-xs">
        <div className="font-mono">
          <del className="text-slate-400">
            {fmtDate(req.de)} {req.deHora}
          </del>{' '}
          → <strong className="text-slate-900 dark:text-slate-100">{fmtDate(req.a)} {req.aHora}</strong>
        </div>
        <span className="text-slate-500">Pedido {fmtStamp(req.creado)}</span>
      </div>
      <p className="text-xs text-slate-700 dark:text-slate-300">
        <span className="text-slate-500">Motivo:</span> {req.motivo}
      </p>
      <textarea
        rows={2}
        maxLength={300}
        value={com}
        onChange={(e) => setCom(e.target.value)}
        placeholder="Comentario para el KAM (obligatorio si rechazas)"
        className={inputCls}
      />
      {err && <p className="text-xs font-medium text-rose-600">{err}</p>}
      <div className="flex items-center gap-2">
        <Btn variant="ok" size="sm" onClick={() => handle(true)}>Aprobar cambio</Btn>
        <Btn variant="danger" size="sm" onClick={() => handle(false)}>Rechazar</Btn>
      </div>
    </div>
  );
};

// 3. Interacción no programada
const InteraccionDrawer: React.FC<{
  preCuenta?: string;
  preTipo?: ActivityTypeId;
  hasParent: boolean;
  onBack: () => void;
  onClose: () => void;
}> = ({ preCuenta, preTipo, hasParent, onBack, onClose }) => {
  const { ds, userId, createInteraccion } = useCoKam();
  const prof = ds.kams[userId];
  const accOpts = [prof?.titular, prof?.respaldada].filter((x): x is string => Boolean(x));
  const [fecha, setFecha] = useState(today());
  const [tipo, setTipo] = useState<ActivityTypeId>(preTipo || 'contacto');
  const [cuenta, setCuenta] = useState(preCuenta || accOpts[0] || CUENTAS_PRINCIPALES[0]);
  const [objetivo, setObjetivo] = useState('');
  const [mod, setMod] = useState<Modalidad>('presencial');
  const [picked, setPicked] = useState<string[]>([]);
  const [apr, setApr] = useState('');
  const [prox, setProx] = useState('');
  const [proxF, setProxF] = useState('');
  const [err, setErr] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErr('');
    if (!fecha || fecha > today() || fecha < addDays(today(), -7)) {
      setErr('La fecha debe estar entre los últimos 7 días y hoy.');
      return;
    }
    if (!picked.length) {
      setErr('Marca al menos un contacto.');
      return;
    }
    if (!apr.trim() || !prox.trim()) {
      setErr('Escribe el aprendizaje y el próximo paso.');
      return;
    }
    const contactoText = picked
      .map((id) => contactById(ds, cuenta, id)?.cargo)
      .filter(Boolean)
      .join(', ');
    createInteraccion({
      fecha,
      hora: '',
      tipo,
      cuenta,
      objetivo: objetivo.trim(),
      modalidad: mod,
      contactos: picked,
      aprendizaje: apr.trim(),
      resultado: apr.trim(),
      proximo: prox.trim(),
      proximoFecha: proxF || '',
      contacto: contactoText,
    });
    onClose();
  };

  return (
    <DrawerFrame title="Registrar interacción no programada" hasParent={hasParent} onBack={onBack} onClose={onClose}>
      <p className="text-xs text-slate-500 dark:text-slate-400">
        Para visitas o reuniones fuera del plan mensual. Se registran hasta 7 días después y quedan identificadas como no programadas.
      </p>
      <form onSubmit={handleSubmit} className="space-y-3.5">
        <div className="grid grid-cols-2 gap-3">
          <Field label="Fecha" htmlFor="i-f">
            <input id="i-f" type="date" min={addDays(today(), -7)} max={today()} value={fecha} onChange={(e) => setFecha(e.target.value)} className={inputCls} />
          </Field>
          <Field label="Tipo" htmlFor="i-t">
            <select id="i-t" value={tipo} onChange={(e) => setTipo(e.target.value as ActivityTypeId)} className={inputCls}>
              {TIPOS.filter((x) => CON_CONTACTO.includes(x.id)).map((x) => (
                <option key={x.id} value={x.id}>{x.n}</option>
              ))}
            </select>
          </Field>
        </div>
        <Field label="Cuenta" htmlFor="i-c">
          <select id="i-c" value={cuenta} onChange={(e) => { setCuenta(e.target.value); setPicked([]); }} className={inputCls}>
            {(accOpts.length ? accOpts : [...CUENTAS_PRINCIPALES]).map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </Field>
        <Field label="Objetivo" htmlFor="i-o">
          <input id="i-o" type="text" maxLength={200} value={objetivo} onChange={(e) => setObjetivo(e.target.value)} placeholder="Para qué fue" className={inputCls} />
        </Field>
        <Field label="Modalidad" htmlFor="i-m">
          <select id="i-m" value={mod} onChange={(e) => setMod(e.target.value as Modalidad)} className={inputCls}>
            {MODALIDADES.map(([v, n]) => <option key={v} value={v}>{n}</option>)}
          </select>
        </Field>
        <Field label="Con quién te reuniste">
          <ContactPickerField acc={cuenta} selected={picked} onChange={setPicked} />
        </Field>
        <Field label="Aprendizaje nuevo" htmlFor="i-a">
          <textarea id="i-a" rows={2} maxLength={400} value={apr} onChange={(e) => setApr(e.target.value)} className={inputCls} />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Próximo paso" htmlFor="i-p">
            <input id="i-p" type="text" maxLength={200} value={prox} onChange={(e) => setProx(e.target.value)} className={inputCls} />
          </Field>
          <Field label="Fecha próximo paso" htmlFor="i-pf">
            <input id="i-pf" type="date" min={today()} value={proxF} onChange={(e) => setProxF(e.target.value)} className={inputCls} />
          </Field>
        </div>
        {err && <p className="text-xs font-medium text-rose-600">{err}</p>}
        <Btn variant="primary" type="submit">Registrar</Btn>
      </form>
    </DrawerFrame>
  );
};

// 4. Contacto CRUD
const ContactoDrawer: React.FC<{
  acc: string;
  id: string | null;
  hasParent: boolean;
  onBack: () => void;
  onClose: () => void;
}> = ({ acc, id, hasParent, onBack, onClose }) => {
  const { ds, isGerente, saveContacto } = useCoKam();
  const c = id ? contactById(ds, acc, id) : undefined;
  const ro = isGerente;

  const [cargo, setCargo] = useState(c?.cargo || '');
  const [nombre, setNombre] = useState(c?.nombre || '');
  const [area, setArea] = useState<string>(c?.area || AREAS[0]);
  const [nivel, setNivel] = useState(c?.nivel || 'tactico');
  const [rol, setRol] = useState(c?.rol || 'influye');
  const [actitud, setActitud] = useState(normActitud(c?.actitud));
  const [influencia, setInfluencia] = useState(c?.influencia || 'media');
  const [nota, setNota] = useState(c?.nota || '');
  const [err, setErr] = useState('');

  const handleSave = (extra?: { baja?: boolean; bajaEn?: string }) => {
    setErr('');
    if (!cargo.trim()) {
      setErr('Escribe el cargo.');
      return;
    }
    saveContacto(acc, id, {
      cargo: cargo.trim(),
      nombre: nombre.trim(),
      area,
      nivel,
      rol,
      actitud,
      influencia,
      nota: nota.trim(),
      ...extra,
    });
    if (hasParent) onBack();
    else onClose();
  };

  return (
    <DrawerFrame
      title={ro ? `Contacto de ${acc}` : id ? 'Editar contacto' : `Nuevo contacto en ${acc}`}
      hasParent={hasParent}
      onBack={onBack}
      onClose={onClose}
    >
      {ro && <InfoBanner>Perfil gerente: visualizas el mapa de la cuenta. Los KAM lo mantienen actualizado.</InfoBanner>}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleSave();
        }}
        className="space-y-3.5"
      >
        <div className="grid grid-cols-2 gap-3">
          <Field label="Cargo" htmlFor="c-cargo">
            <input id="c-cargo" type="text" maxLength={80} value={cargo} onChange={(e) => setCargo(e.target.value)} disabled={ro} className={inputCls} required />
          </Field>
          <Field label="Nombre (opcional)" htmlFor="c-nom">
            <input id="c-nom" type="text" maxLength={80} value={nombre} onChange={(e) => setNombre(e.target.value)} disabled={ro} className={inputCls} />
          </Field>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Área" htmlFor="c-area">
            <select id="c-area" value={area} onChange={(e) => setArea(e.target.value)} disabled={ro} className={inputCls}>
              {AREAS.map((a) => <option key={a} value={a}>{a}</option>)}
            </select>
          </Field>
          <Field label="Nivel" htmlFor="c-niv">
            <select id="c-niv" value={nivel} onChange={(e) => setNivel(e.target.value as typeof nivel)} disabled={ro} className={inputCls}>
              {NIVELES.map(([k, n]) => <option key={k} value={k}>{n}</option>)}
            </select>
          </Field>
        </div>
        <Field label="Papel en la decisión" htmlFor="c-rol">
          <select id="c-rol" value={rol} onChange={(e) => setRol(e.target.value as typeof rol)} disabled={ro} className={inputCls}>
            {ROLES.map(([k, n]) => <option key={k} value={k}>{n}</option>)}
          </select>
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Actitud estimada" htmlFor="c-act">
            <select id="c-act" value={actitud} onChange={(e) => setActitud(e.target.value as typeof actitud)} disabled={ro} className={inputCls}>
              {ACTITUDES.map(([k, n]) => <option key={k} value={k}>{n}</option>)}
            </select>
          </Field>
          <Field label="Influencia" htmlFor="c-inf">
            <select id="c-inf" value={influencia} onChange={(e) => setInfluencia(e.target.value as typeof influencia)} disabled={ro} className={inputCls}>
              {INFLUENCIAS.map(([k, n]) => <option key={k} value={k}>{n}</option>)}
            </select>
          </Field>
        </div>
        <p className="text-[11px] text-slate-500 dark:text-slate-400">
          La actitud proviene de la última encuesta NPS (vigente 6 meses). Sin encuesta se usa tu estimación.
        </p>
        <Field label="Notas" htmlFor="c-nota">
          <textarea id="c-nota" rows={3} maxLength={300} value={nota} onChange={(e) => setNota(e.target.value)} disabled={ro} className={inputCls} />
        </Field>
        {err && <p className="text-xs font-medium text-rose-600">{err}</p>}
        {!ro && (
          <div className="flex flex-wrap items-center gap-2 pt-2">
            <Btn variant="primary" type="submit">Guardar</Btn>
            {id && !c?.baja && (
              <Btn variant="danger" onClick={() => handleSave({ baja: true, bajaEn: new Date().toISOString() })}>
                Salió de la cuenta
              </Btn>
            )}
            {id && c?.baja && (
              <Btn onClick={() => handleSave({ baja: false })}>Reactivar</Btn>
            )}
          </div>
        )}
      </form>
    </DrawerFrame>
  );
};

// 5. Encuesta NPS & CSAT
const EncuestaDrawer: React.FC<{
  acc: string;
  cid: string;
  hasParent: boolean;
  onBack: () => void;
  onClose: () => void;
}> = ({ acc, cid, hasParent, onBack, onClose }) => {
  const { ds, saveEncuesta } = useCoKam();
  const c = contactById(ds, acc, cid);
  const prev = lastSurvey(ds, acc, cid, today());

  const [nps, setNps] = useState<number | null>(null);
  const [csat, setCsat] = useState<number | null>(null);
  const [fecha, setFecha] = useState(today());
  const [canal, setCanal] = useState<'presencial' | 'llamada' | 'formulario'>('presencial');
  const [comentario, setComentario] = useState('');
  const [err, setErr] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErr('');
    if (nps == null) {
      setErr('Marca la respuesta de NPS (0 a 10).');
      return;
    }
    if (!fecha || fecha > today()) {
      setErr('La fecha no puede ser futura.');
      return;
    }
    saveEncuesta(acc, {
      contacto: cid,
      fecha,
      nps,
      ...(csat != null ? { csat } : {}),
      canal,
      comentario: comentario.trim(),
    });
    onClose();
  };

  return (
    <DrawerFrame
      title="Encuesta NPS y CSAT"
      subtitle={`${c?.cargo || 'Contacto'} · ${c?.area || ''} · ${acc}`}
      hasParent={hasParent}
      onBack={onBack}
      onClose={onClose}
    >
      {prev && (
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Última respuesta: NPS <strong className="font-mono">{prev.nps}</strong>
          {prev.csat ? `, CSAT ${prev.csat}` : ''} el {fmtDate(prev.fecha)}.
        </p>
      )}
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-2">
          <div className="text-xs font-medium text-slate-700 dark:text-slate-300">
            NPS · ¿Qué tan probable es que recomiende a La Santé a un colega?
          </div>
          <div role="radiogroup" aria-label="NPS de 0 a 10" className="grid grid-cols-11 gap-1">
            {Array.from({ length: 11 }, (_, i) => {
              const cat = npsCat(i);
              const selected = nps === i;
              const borderCls =
                cat === 'promotor'
                  ? 'border-b-emerald-600'
                  : cat === 'pasivo'
                    ? 'border-b-slate-400'
                    : 'border-b-rose-600';
              const activeCls =
                cat === 'promotor'
                  ? 'bg-emerald-600 text-white border-emerald-600'
                  : cat === 'pasivo'
                    ? 'bg-slate-600 text-white border-slate-600'
                    : 'bg-rose-600 text-white border-rose-600';
              return (
                <button
                  key={i}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => setNps(i)}
                  className={`h-10 rounded-md border text-xs font-mono font-semibold transition-colors cursor-pointer ${
                    selected
                      ? activeCls
                      : `border-slate-200 dark:border-slate-700 border-b-2 ${borderCls} bg-white dark:bg-[#162026] hover:bg-slate-50 dark:hover:bg-slate-800`
                  }`}
                >
                  {i}
                </button>
              );
            })}
          </div>
          <div className="flex justify-between text-[11px] text-slate-500">
            <span>0 nada probable</span>
            <span>10 muy probable</span>
          </div>
        </div>

        <div className="space-y-2">
          <div className="text-xs font-medium text-slate-700 dark:text-slate-300">
            CSAT · Satisfacción con el servicio este trimestre (opcional)
          </div>
          <div role="radiogroup" aria-label="CSAT de 1 a 5" className="grid grid-cols-5 gap-1.5">
            {['Muy insatisfecho', 'Insatisfecho', 'Neutral', 'Satisfecho', 'Muy satisfecho'].map((lbl, i) => {
              const val = i + 1;
              const selected = csat === val;
              return (
                <button
                  key={val}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => setCsat(val)}
                  className={`p-2 rounded-lg border text-center transition-colors cursor-pointer ${
                    selected
                      ? 'bg-brand-600 text-white border-brand-600'
                      : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-[#162026] hover:border-brand-500'
                  }`}
                >
                  <div className="font-mono text-sm font-semibold">{val}</div>
                  <div className={`text-[10px] leading-tight mt-0.5 ${selected ? 'text-white/90' : 'text-slate-500 dark:text-slate-400'}`}>
                    {lbl}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <Field label="Fecha" htmlFor="en-f">
            <input id="en-f" type="date" max={today()} value={fecha} onChange={(e) => setFecha(e.target.value)} className={inputCls} />
          </Field>
          <Field label="Canal" htmlFor="en-c">
            <select id="en-c" value={canal} onChange={(e) => setCanal(e.target.value as typeof canal)} className={inputCls}>
              <option value="presencial">En persona</option>
              <option value="llamada">Llamada</option>
              <option value="formulario">Formulario enviado</option>
            </select>
          </Field>
        </div>

        <Field label="Comentario del cliente" htmlFor="en-com">
          <textarea
            id="en-com"
            rows={3}
            maxLength={400}
            value={comentario}
            onChange={(e) => setComentario(e.target.value)}
            placeholder="¿Qué es lo principal que La Santé debería mejorar o mantener?"
            className={inputCls}
          />
        </Field>
        {err && <p className="text-xs font-medium text-rose-600">{err}</p>}
        <Btn variant="primary" type="submit">Guardar respuesta</Btn>
      </form>
    </DrawerFrame>
  );
};

// 6. Perfil KAM
const PerfilDrawer: React.FC<{ hasParent: boolean; onBack: () => void; onClose: () => void }> = ({
  hasParent,
  onBack,
  onClose,
}) => {
  const { ds, userId, saveProfile } = useCoKam();
  const prof = ds.kams[userId];
  const [tit, setTit] = useState(prof?.titular || CUENTAS_PRINCIPALES[0]);
  const [res, setRes] = useState(prof?.respaldada || CUENTAS_PRINCIPALES[1]);
  const [err, setErr] = useState('');

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (tit === res) {
      setErr('La cuenta titular y la respaldada deben ser distintas.');
      return;
    }
    saveProfile({ titular: tit, respaldada: res });
    onClose();
  };

  return (
    <DrawerFrame title="Mis cuentas" hasParent={hasParent} onBack={onBack} onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        <Field label="Soy KAM titular de" htmlFor="pf-t">
          <select id="pf-t" value={tit} onChange={(e) => setTit(e.target.value)} className={inputCls}>
            {CUENTAS_PRINCIPALES.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </Field>
        <Field label="Soy Co-KAM (respaldo) de" htmlFor="pf-r">
          <select id="pf-r" value={res} onChange={(e) => setRes(e.target.value)} className={inputCls}>
            {CUENTAS_PRINCIPALES.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </Field>
        {err && <p className="text-xs font-medium text-rose-600">{err}</p>}
        <Btn variant="primary" type="submit">Guardar</Btn>
      </form>
    </DrawerFrame>
  );
};

// 7. Ventas del mes
const VentasDrawer: React.FC<{
  preAcc?: string;
  hasParent: boolean;
  onBack: () => void;
  onClose: () => void;
}> = ({ preAcc, hasParent, onBack, onClose }) => {
  const { ds, month, saveVenta1 } = useCoKam();
  const [mes, setMes] = useState(month);
  const [acc, setAcc] = useState(preAcc || CUENTAS_PRINCIPALES[0]);
  const [vals, setVals] = useState<Record<string, string>>({});
  const [err, setErr] = useState('');

  useEffect(() => {
    const v = ventaCuenta(ds, acc, mes);
    const next: Record<string, string> = {
      cred: v?.diasCredito != null ? String(v.diasCredito) : '',
      calle: v?.diasCalle != null ? String(v.diasCalle) : '',
      fm: v?.fillMeta != null ? String(v.fillMeta) : '',
      fr: v?.fillReal != null ? String(v.fillReal) : '',
    };
    UNS.forEach(([k]) => {
      next[`m_${k}`] = v?.un?.[k]?.meta != null ? String(v.un[k]!.meta) : '';
      next[`r_${k}`] = v?.un?.[k]?.real != null ? String(v.un[k]!.real) : '';
    });
    setVals(next);
  }, [ds, acc, mes]);

  const setV = (k: string, val: string) => setVals((prev) => ({ ...prev, [k]: val }));

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setErr('');
    if (!/^\d{4}-\d{2}$/.test(mes)) {
      setErr('Elige el mes.');
      return;
    }
    const un: Partial<Record<UnidadNegocioId, { meta: number; real: number }>> = {};
    for (const [k, n] of UNS) {
      const m = vals[`m_${k}`];
      const r = vals[`r_${k}`];
      if (!m && !r) continue;
      if (!(Number(m) > 0) || Number(r || 0) < 0) {
        setErr(`${n}: la meta debe ser mayor que cero.`);
        return;
      }
      un[k] = { meta: Number(m), real: Number(r || 0) };
    }
    if (!Object.keys(un).length) {
      setErr('Registra al menos una unidad de negocio.');
      return;
    }
    const meta = Object.values(un).reduce((s, x) => s + x.meta, 0);
    const real = Object.values(un).reduce((s, x) => s + x.real, 0);
    saveVenta1(mes, acc, {
      un,
      meta,
      real,
      ...(vals.cred && vals.calle ? { diasCredito: Number(vals.cred), diasCalle: Number(vals.calle) } : {}),
      ...(vals.fm && vals.fr ? { fillMeta: Number(vals.fm), fillReal: Number(vals.fr) } : {}),
    });
    onClose();
  };

  return (
    <DrawerFrame title="Registrar resultados del mes" hasParent={hasParent} onBack={onBack} onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <Field label="Mes" htmlFor="vm-mes">
            <input id="vm-mes" type="month" value={mes} onChange={(e) => setMes(e.target.value)} className={inputCls} />
          </Field>
          <Field label="Cuenta" htmlFor="vm-acc">
            <select id="vm-acc" value={acc} onChange={(e) => setAcc(e.target.value)} className={inputCls}>
              {CUENTAS_PRINCIPALES.map((a) => <option key={a} value={a}>{a}</option>)}
            </select>
          </Field>
        </div>

        <div className="space-y-3 pt-2 border-t border-slate-200 dark:border-slate-800">
          <h3 className="text-xs font-semibold text-slate-800 dark:text-slate-200">Unidades de negocio (miles $)</h3>
          {UNS.map(([k, n]) => (
            <div key={k} className="grid grid-cols-2 gap-3 pb-2 border-b border-slate-100 dark:border-slate-800/70">
              <div className="col-span-2 text-xs font-medium text-slate-700 dark:text-slate-300">{n}</div>
              <Field label="Meta">
                <input type="number" min="0" step="any" value={vals[`m_${k}`] || ''} onChange={(e) => setV(`m_${k}`, e.target.value)} className={inputCls} />
              </Field>
              <Field label="Real a la fecha">
                <input type="number" min="0" step="any" value={vals[`r_${k}`] || ''} onChange={(e) => setV(`r_${k}`, e.target.value)} className={inputCls} />
              </Field>
            </div>
          ))}
        </div>

        <div className="space-y-2.5">
          <h3 className="text-xs font-semibold text-slate-800 dark:text-slate-200">Tesorería · cobranza</h3>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Días crédito acordados">
              <input type="number" min="0" step="any" value={vals.cred || ''} onChange={(e) => setV('cred', e.target.value)} placeholder="45" className={inputCls} />
            </Field>
            <Field label="Días calle al cierre">
              <input type="number" min="0" step="any" value={vals.calle || ''} onChange={(e) => setV('calle', e.target.value)} className={inputCls} />
            </Field>
          </div>
        </div>

        <div className="space-y-2.5">
          <h3 className="text-xs font-semibold text-slate-800 dark:text-slate-200">Logística · nivel de servicio</h3>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Fill rate meta (%)">
              <input type="number" min="0" step="any" value={vals.fm || ''} onChange={(e) => setV('fm', e.target.value)} placeholder="97" className={inputCls} />
            </Field>
            <Field label="Fill rate real (%)">
              <input type="number" min="0" step="any" value={vals.fr || ''} onChange={(e) => setV('fr', e.target.value)} className={inputCls} />
            </Field>
          </div>
        </div>

        {err && <p className="text-xs font-medium text-rose-600">{err}</p>}
        <Btn variant="primary" type="submit">Guardar</Btn>
      </form>
    </DrawerFrame>
  );
};

// 8. Config célula
const ConfigCelulaDrawer: React.FC<{
  cel: string;
  hasParent: boolean;
  onBack: () => void;
  onClose: () => void;
}> = ({ cel, hasParent, onBack, onClose }) => {
  const { ds, saveCfgCelula } = useCoKam();
  const resp = ds.cfg.celulas[slug(cel)] || { ventas: '', cobranza: '', logistica: '' };
  const w = pesosOf(ds);
  const [r1, setR1] = useState(resp.ventas);
  const [r2, setR2] = useState(resp.cobranza);
  const [r3, setR3] = useState(resp.logistica);
  const [p1, setP1] = useState(Math.round(w.ventas * 100));
  const [p2, setP2] = useState(Math.round(w.cobranza * 100));
  const [p3, setP3] = useState(Math.round(w.logistica * 100));
  const [err, setErr] = useState('');

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (p1 + p2 + p3 !== 100) {
      setErr(`Los pesos deben sumar 100 %. Ahora suman ${p1 + p2 + p3} %.`);
      return;
    }
    saveCfgCelula(cel, { ventas: r1.trim(), cobranza: r2.trim(), logistica: r3.trim() }, { ventas: p1 / 100, cobranza: p2 / 100, logistica: p3 / 100 });
    onClose();
  };

  return (
    <DrawerFrame title={`Áreas de la célula`} subtitle={cel} hasParent={hasParent} onBack={onBack} onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        <Field label="Unidades de negocio">
          <input type="text" maxLength={80} value={r1} onChange={(e) => setR1(e.target.value)} className={inputCls} />
        </Field>
        <Field label="Tesorería">
          <input type="text" maxLength={80} value={r2} onChange={(e) => setR2(e.target.value)} className={inputCls} />
        </Field>
        <Field label="Logística">
          <input type="text" maxLength={80} value={r3} onChange={(e) => setR3(e.target.value)} className={inputCls} />
        </Field>
        <div className="pt-2 border-t border-slate-200 dark:border-slate-800 space-y-2">
          <h3 className="text-xs font-semibold">Peso de cada área (deben sumar 100 %)</h3>
          <div className="grid grid-cols-3 gap-2.5">
            <Field label="Ventas %">
              <input type="number" min={0} max={100} step={5} value={p1} onChange={(e) => setP1(Number(e.target.value))} className={inputCls} />
            </Field>
            <Field label="Cobranza %">
              <input type="number" min={0} max={100} step={5} value={p2} onChange={(e) => setP2(Number(e.target.value))} className={inputCls} />
            </Field>
            <Field label="Logística %">
              <input type="number" min={0} max={100} step={5} value={p3} onChange={(e) => setP3(Number(e.target.value))} className={inputCls} />
            </Field>
          </div>
        </div>
        {err && <p className="text-xs font-medium text-rose-600">{err}</p>}
        <Btn variant="primary" type="submit">Guardar configuración</Btn>
      </form>
    </DrawerFrame>
  );
};

// 9. Convocar sesión
const ConvocarDrawer: React.FC<{
  sesId?: string;
  hasParent: boolean;
  onBack: () => void;
  onClose: () => void;
}> = ({ sesId, hasParent, onBack, onClose }) => {
  const { ds, userId, setMonth, saveSesion } = useCoKam();
  const pre = sesId ? ds.ses[sesId] : undefined;
  const kids = kamIds(ds);

  const [tipo, setTipo] = useState<SesionTipo>(pre?.tipo || 'review');
  const [cuenta, setCuenta] = useState<string>(pre?.cuenta || CUENTAS_PRINCIPALES[0]);
  const [fecha, setFecha] = useState(pre?.fecha && pre.fecha >= today() ? pre.fecha : today());
  const [hora, setHora] = useState(pre?.hora || '16:00');
  const [agenda, setAgenda] = useState(pre?.agenda || AGENDA_DEF[pre?.tipo || 'review']);
  const [conv, setConv] = useState<string[]>(() =>
    pre ? pre.convocados : kids.filter((u) => ds.kams[u]?.titular === cuenta || ds.kams[u]?.respaldada === cuenta),
  );
  const [err, setErr] = useState('');

  const handleCuenta = (c: string) => {
    setCuenta(c);
    if (!pre) setConv(kids.filter((u) => ds.kams[u]?.titular === c || ds.kams[u]?.respaldada === c));
  };
  const handleTipo = (t: SesionTipo) => {
    setTipo(t);
    if (!pre) setAgenda(AGENDA_DEF[t]);
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setErr('');
    if (!fecha || fecha < today()) {
      setErr('Elige una fecha de hoy en adelante.');
      return;
    }
    if (!conv.length) {
      setErr('Convoca al menos a un KAM.');
      return;
    }
    if (sesId && pre) {
      saveSesion(
        sesId,
        {
          fecha,
          hora,
          mes: monthOf(fecha),
          convocados: conv,
          agenda: agenda.trim(),
          historial: [...(pre.historial || []), { de: pre.fecha, a: fecha, por: userId, en: new Date().toISOString() }],
        },
        'Fecha actualizada',
      );
    } else {
      saveSesion(
        null,
        {
          tipo,
          cuenta,
          fecha,
          hora,
          mes: monthOf(fecha),
          convocados: conv,
          agenda: agenda.trim(),
          estado: 'convocada',
          creadoPor: userId,
          creadoEn: new Date().toISOString(),
        },
        'Sesión convocada',
      );
    }
    setMonth(monthOf(fecha));
    onClose();
  };

  return (
    <DrawerFrame title={sesId ? 'Cambiar fecha de la sesión' : 'Convocar sesión'} hasParent={hasParent} onBack={onBack} onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        <Field label="Tipo">
          <select value={tipo} onChange={(e) => handleTipo(e.target.value as SesionTipo)} disabled={Boolean(sesId)} className={inputCls}>
            {Object.entries(SES_TIPO).map(([k, v]) => <option key={k} value={k}>{v.n} ({v.s.toLowerCase()})</option>)}
          </select>
        </Field>
        <Field label="Cuenta">
          <select value={cuenta} onChange={(e) => handleCuenta(e.target.value)} disabled={Boolean(sesId)} className={inputCls}>
            {CUENTAS_PRINCIPALES.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Fecha">
            <input type="date" min={today()} value={fecha} onChange={(e) => setFecha(e.target.value)} className={inputCls} />
          </Field>
          <Field label="Hora">
            <input type="time" value={hora} onChange={(e) => setHora(e.target.value)} className={inputCls} />
          </Field>
        </div>
        <Field label="Convocados">
          <div className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1418] p-2.5 space-y-1.5">
            {kids.map((u) => {
              const p = ds.kams[u];
              return (
                <label key={u} className="flex items-center gap-2 text-xs cursor-pointer">
                  <input
                    type="checkbox"
                    checked={conv.includes(u)}
                    onChange={() => setConv((prev) => (prev.includes(u) ? prev.filter((x) => x !== u) : [...prev, u]))}
                  />
                  <span className="font-medium">{nameOf(u)}</span>
                  <span className="text-slate-500">
                    {p?.titular === cuenta ? 'Titular' : p?.respaldada === cuenta ? 'Co-KAM' : ''}
                  </span>
                </label>
              );
            })}
          </div>
        </Field>
        <Field label="Agenda">
          <textarea rows={5} maxLength={800} value={agenda} onChange={(e) => setAgenda(e.target.value)} className={inputCls} />
        </Field>
        {err && <p className="text-xs font-medium text-rose-600">{err}</p>}
        <Btn variant="primary" type="submit">{sesId ? 'Guardar fecha' : 'Convocar'}</Btn>
      </form>
    </DrawerFrame>
  );
};

// 10. Registro asistencia y acta
const RegistroSesionDrawer: React.FC<{
  sesId: string;
  hasParent: boolean;
  onBack: () => void;
  onClose: () => void;
}> = ({ sesId, hasParent, onBack, onClose }) => {
  const { ds, userId, saveSesion } = useCoKam();
  const s = ds.ses[sesId];

  const [asis, setAsis] = useState<Record<string, 'presente' | 'tarde' | 'justificada' | 'ausente'>>(() => {
    const out: Record<string, 'presente' | 'tarde' | 'justificada' | 'ausente'> = {};
    (s?.convocados || []).forEach((u) => {
      const av = ds.aus[u]?.[sesId];
      out[u] = s?.asistencia?.[u] || (av ? 'justificada' : 'presente');
    });
    return out;
  });
  const [clienteAsis, setClienteAsis] = useState<string[]>(s?.clienteAsistentes || []);
  const [resumen, setResumen] = useState(s?.acta?.resumen || '');
  const [minuta, setMinuta] = useState(s?.acta?.minuta || '');
  const [adjuntos, setAdjuntos] = useState<AttachmentRecord[]>(s?.acta?.adjuntos || []);
  const [acuerdos, setAcuerdos] = useState(() =>
    s?.acta?.acuerdos?.length
      ? s.acta.acuerdos
      : [
          { texto: '', resp: s?.convocados[0] || 'cliente', fecha: addDays(s?.fecha || today(), 14), hecho: false },
          { texto: '', resp: s?.convocados[1] || s?.convocados[0] || 'otra', fecha: addDays(s?.fecha || today(), 14), hecho: false },
        ],
  );
  const [err, setErr] = useState('');

  if (!s) return null;

  const respOpts = [...s.convocados.map((u) => [u, nameOf(u)]), ['cliente', 'Cliente'], ['otra', 'Otra área']];

  const handleFiles = async (fileList: FileList | null) => {
    if (!fileList?.length) return;
    const added: AttachmentRecord[] = [];
    for (const f of Array.from(fileList)) {
      if (f.size > 5 * 1048576) {
        setErr(`${f.name}: supera 5 MB para almacenamiento local.`);
        return;
      }
      const dataUrl = await new Promise<string>((resolve) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ''));
        reader.readAsDataURL(f);
      });
      added.push({
        id: newId(),
        nombre: f.name,
        tipo: f.type || 'application/octet-stream',
        size: f.size,
        por: userId,
        en: new Date().toISOString(),
        dataUrl,
      });
    }
    setAdjuntos((prev) => [...prev, ...added]);
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setErr('');
    if (!resumen.trim()) {
      setErr('Escribe el resumen del acta.');
      return;
    }
    const validAc = acuerdos.filter((a) => a.texto.trim());
    if (!validAc.length) {
      setErr('Registra al menos un acuerdo con responsable y fecha.');
      return;
    }
    saveSesion(
      sesId,
      {
        estado: 'realizada',
        asistencia: asis,
        ...(s.tipo === 'qbr' ? { clienteAsistentes: clienteAsis } : {}),
        acta: {
          resumen: resumen.trim(),
          minuta: minuta.trim(),
          adjuntos,
          acuerdos: validAc.map((a) => ({ ...a, texto: a.texto.trim() })),
          registradoPor: userId,
          registradoEn: new Date().toISOString(),
        },
      },
      'Asistencia y acta registradas',
    );
    onClose();
  };

  return (
    <DrawerFrame
      title="Asistencia y acta"
      subtitle={`${SES_TIPO[s.tipo].n} · ${s.cuenta} · ${fmtDate(s.fecha)}`}
      hasParent={hasParent}
      onBack={onBack}
      onClose={onClose}
    >
      <form onSubmit={submit} className="space-y-4">
        <div className="space-y-2.5">
          <h3 className="text-xs font-semibold">Asistencia</h3>
          {s.convocados.map((u) => {
            const av = ds.aus[u]?.[sesId];
            return (
              <Field key={u} label={nameOf(u)} hint={av ? `Avisó ausencia: ${av.motivo}` : undefined}>
                <select
                  value={asis[u] || 'presente'}
                  onChange={(e) => setAsis((prev) => ({ ...prev, [u]: e.target.value as typeof asis[string] }))}
                  className={inputCls}
                >
                  <option value="presente">Presente</option>
                  <option value="tarde">Llegó tarde</option>
                  <option value="justificada">Ausencia justificada</option>
                  <option value="ausente">Ausente</option>
                </select>
              </Field>
            );
          })}
        </div>

        {s.tipo === 'qbr' && (
          <Field label="Asistentes del cliente" hint="Si asiste alguien directivo, cuenta para la alerta trimestral de Contactos.">
            <ContactPickerField acc={s.cuenta} selected={clienteAsis} onChange={setClienteAsis} />
          </Field>
        )}

        <Field label="Resumen del acta">
          <textarea rows={3} maxLength={800} value={resumen} onChange={(e) => setResumen(e.target.value)} className={inputCls} required />
        </Field>
        <Field label="Minuta">
          <textarea rows={5} maxLength={8000} value={minuta} onChange={(e) => setMinuta(e.target.value)} className={inputCls} />
        </Field>

        <div className="space-y-2">
          <label className="text-xs font-medium text-slate-700 dark:text-slate-300">Archivos de soporte</label>
          {adjuntos.length > 0 && (
            <div className="space-y-1.5">
              {adjuntos.map((a) => (
                <div key={a.id} className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs">
                  <span className="truncate font-medium">{a.nombre}</span>
                  <span className="text-slate-400 shrink-0">{fmtSize(a.size)}</span>
                </div>
              ))}
            </div>
          )}
          <label className="flex items-center justify-center gap-2 rounded-lg border border-dashed border-brand-500/60 bg-brand-50/50 dark:bg-brand-900/20 px-4 py-3 text-xs font-medium text-brand-700 dark:text-brand-200 cursor-pointer hover:bg-brand-50 dark:hover:bg-brand-900/30 transition-colors">
            <Upload className="w-4 h-4" />
            <span>Adjuntar PDF, imagen o texto</span>
            <input type="file" multiple accept=".pdf,.png,.jpg,.jpeg,.webp,.txt,.md,.csv" className="hidden" onChange={(e) => handleFiles(e.target.files)} />
          </label>
        </div>

        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold">Acuerdos</span>
            <button
              type="button"
              onClick={() => setAcuerdos((prev) => [...prev, { texto: '', resp: s.convocados[0] || 'otra', fecha: addDays(s.fecha, 14), hecho: false }])}
              className="text-xs font-medium text-brand-600 dark:text-brand-200 hover:underline cursor-pointer"
            >
              + Agregar acuerdo
            </button>
          </div>
          {acuerdos.map((a, idx) => (
            <div key={idx} className="grid grid-cols-2 gap-2 pb-2.5 border-b border-slate-100 dark:border-slate-800">
              <input
                type="text"
                maxLength={200}
                placeholder="Descripción del acuerdo"
                value={a.texto}
                onChange={(e) => setAcuerdos((prev) => prev.map((x, i) => (i === idx ? { ...x, texto: e.target.value } : x)))}
                className={`${inputCls} col-span-2`}
              />
              <select
                value={a.resp}
                onChange={(e) => setAcuerdos((prev) => prev.map((x, i) => (i === idx ? { ...x, resp: e.target.value } : x)))}
                className={inputCls}
              >
                {respOpts.map(([v, n]) => <option key={v} value={v}>{n}</option>)}
              </select>
              <input
                type="date"
                value={a.fecha}
                onChange={(e) => setAcuerdos((prev) => prev.map((x, i) => (i === idx ? { ...x, fecha: e.target.value } : x)))}
                className={inputCls}
              />
            </div>
          ))}
        </div>

        {err && <p className="text-xs font-medium text-rose-600">{err}</p>}
        <Btn variant="primary" type="submit">Guardar acta</Btn>
      </form>
    </DrawerFrame>
  );
};

// 11. Detalle de sesión
const SesionDetailDrawer: React.FC<{
  sesId: string;
  hasParent: boolean;
  onBack: () => void;
  onClose: () => void;
}> = ({ sesId, hasParent, onBack, onClose }) => {
  const { ds, userId, isGerente, pushDrawer, saveSesion, saveAviso, saveCmp } = useCoKam();
  const s = ds.ses[sesId];
  const [motivo, setMotivo] = useState('');
  const [avErr, setAvErr] = useState('');
  const [previewText, setPreviewText] = useState<string | null>(null);

  if (!s) return null;
  const sw = { id: sesId, ...s };
  const mine = s.convocados.includes(userId);
  const acuerdos = acuerdosOf(ds, sw);
  const av = ds.aus[userId]?.[sesId];

  const openAdj = (a: AttachmentRecord) => {
    if (a.textContent) {
      setPreviewText((prev) => (prev === a.textContent ? null : a.textContent!));
    } else if (a.dataUrl) {
      const link = document.createElement('a');
      link.href = a.dataUrl;
      link.download = a.nombre;
      link.click();
    }
  };

  return (
    <DrawerFrame
      title={SES_TIPO[s.tipo].n}
      subtitle={`${s.cuenta} · ${fmtDate(s.fecha)}${s.hora ? ` · ${s.hora}` : ''}`}
      hasParent={hasParent}
      onBack={onBack}
      onClose={onClose}
    >
      <div className="flex items-center gap-3 text-xs">
        <span className="text-slate-500">{SES_TIPO[s.tipo].s}</span>
        <span className="text-slate-300 dark:text-slate-700">·</span>
        <StatusText
          tone={s.estado === 'realizada' ? 'ok' : s.estado === 'cancelada' ? 'na' : s.fecha < today() ? 'warn' : 'curso'}
          label={s.estado === 'realizada' ? 'Acta registrada' : s.estado === 'cancelada' ? 'Cancelada' : s.fecha < today() ? 'Sin registrar' : 'Convocada'}
        />
      </div>

      <div className="space-y-2">
        <h3 className="text-xs font-semibold text-slate-700 dark:text-slate-300">Convocados</h3>
        <div className="space-y-1.5">
          {s.convocados.map((u) => {
            const st = asisState(sw, u);
            const uAv = ds.aus[u]?.[sesId];
            return (
              <div key={u} className="flex flex-wrap items-center justify-between gap-2 text-xs py-1 border-b border-slate-100 dark:border-slate-800/70">
                <span className="font-medium text-slate-800 dark:text-slate-200">{nameOf(u)}</span>
                <div className="flex items-center gap-2">
                  {uAv && <span className="text-slate-400">Aviso: {uAv.motivo}</span>}
                  <StatusText tone={ASIS_META[st].tone} label={ASIS_META[st].label} />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {s.agenda && (
        <div className="space-y-1.5">
          <h3 className="text-xs font-semibold text-slate-700 dark:text-slate-300">Agenda</h3>
          <pre className="whitespace-pre-wrap font-sans text-xs bg-slate-50 dark:bg-[#0D1418] border border-slate-200 dark:border-slate-800 rounded-lg p-3 text-slate-700 dark:text-slate-300 leading-relaxed">
            {s.agenda}
          </pre>
        </div>
      )}

      {s.acta && (
        <div className="space-y-3 pt-2 border-t border-slate-200 dark:border-slate-800">
          <h3 className="text-xs font-semibold text-slate-700 dark:text-slate-300">Acta y minuta</h3>
          <p className="text-sm text-slate-700 dark:text-slate-300">{s.acta.resumen}</p>
          {s.acta.minuta && (
            <pre className="whitespace-pre-wrap font-sans text-xs bg-slate-50 dark:bg-[#0D1418] border border-slate-200 dark:border-slate-800 rounded-lg p-3 text-slate-600 dark:text-slate-300 leading-relaxed">
              {s.acta.minuta}
            </pre>
          )}
          {s.acta.adjuntos?.length > 0 && (
            <div className="space-y-1.5">
              {s.acta.adjuntos.map((a) => (
                <button
                  key={a.id}
                  type="button"
                  onClick={() => openAdj(a)}
                  className="w-full flex items-center justify-between gap-2 rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs hover:border-brand-500 transition-colors cursor-pointer text-left"
                >
                  <span className="flex items-center gap-2 min-w-0">
                    <FileText className="w-4 h-4 text-brand-600 shrink-0" />
                    <span className="truncate font-medium">{a.nombre}</span>
                  </span>
                  <span className="text-slate-400 shrink-0">{fmtSize(a.size)}</span>
                </button>
              ))}
              {previewText && (
                <pre className="whitespace-pre-wrap font-mono text-[11px] bg-slate-900 text-slate-100 rounded-lg p-3 overflow-x-auto">
                  {previewText}
                </pre>
              )}
            </div>
          )}

          <div className="space-y-2">
            <h4 className="text-xs font-semibold text-slate-700 dark:text-slate-300">Acuerdos</h4>
            {acuerdos.map((a) => (
              <div key={a.key} className="rounded-lg border border-slate-200 dark:border-slate-800 p-3 space-y-2">
                <div className="flex items-start justify-between gap-2 text-xs">
                  <span className="font-medium text-slate-900 dark:text-slate-100">{a.texto}</span>
                  <StatusText
                    tone={a.estado === 'hecho' ? 'ok' : a.estado === 'vencido' ? 'bad' : 'curso'}
                    label={a.estado === 'hecho' ? 'Cumplido' : a.estado === 'vencido' ? 'Vencido' : 'Abierto'}
                  />
                </div>
                <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                  <span>
                    {respName(a.resp)} · {a.fecha ? fmtDate(a.fecha) : 'sin fecha'}
                  </span>
                  {!a.hecho && a.resp === userId && !isGerente && (
                    <Btn size="sm" variant="ok" onClick={() => saveCmp(a.key)}>Marcar cumplido</Btn>
                  )}
                  {!a.hecho && isGerente && (
                    <Btn
                      size="sm"
                      onClick={() => {
                        const nextAc = s.acta!.acuerdos.map((x, idx) => (idx === a.index ? { ...x, hecho: true } : x));
                        saveSesion(sesId, { acta: { ...s.acta!, acuerdos: nextAc } }, 'Acuerdo cerrado');
                      }}
                    >
                      Cerrar acuerdo
                    </Btn>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {isGerente ? (
        <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-slate-200 dark:border-slate-800">
          {s.estado !== 'cancelada' && s.fecha <= today() && (
            <Btn variant="primary" onClick={() => pushDrawer({ type: 'registroSesion', sesId })}>
              {s.estado === 'realizada' ? 'Editar asistencia y acta' : 'Registrar asistencia y acta'}
            </Btn>
          )}
          {s.estado === 'convocada' && s.fecha >= today() && (
            <Btn onClick={() => pushDrawer({ type: 'convocar', sesId })}>Cambiar fecha</Btn>
          )}
          {s.estado === 'convocada' && (
            <Btn
              variant="danger"
              onClick={() => {
                saveSesion(sesId, { estado: 'cancelada', canceladaEn: new Date().toISOString() }, 'Sesión cancelada');
                onClose();
              }}
            >
              Cancelar sesión
            </Btn>
          )}
        </div>
      ) : (
        mine &&
        s.estado === 'convocada' &&
        s.fecha >= today() && (
          <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-2.5">
            {av ? (
              <InfoBanner>Avisaste que no podrás asistir: {av.motivo}. El gerente decide si la justifica.</InfoBanner>
            ) : (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!motivo.trim()) {
                    setAvErr('Escribe el motivo.');
                    return;
                  }
                  saveAviso(sesId, motivo.trim());
                  onClose();
                }}
                className="space-y-2.5"
              >
                <h3 className="text-xs font-semibold">Avisar ausencia</h3>
                <textarea rows={2} maxLength={300} value={motivo} onChange={(e) => setMotivo(e.target.value)} placeholder="Motivo" className={inputCls} />
                {avErr && <p className="text-xs text-rose-600">{avErr}</p>}
                <Btn type="submit">Enviar aviso</Btn>
              </form>
            )}
          </div>
        )
      )}
    </DrawerFrame>
  );
};

// 12. Casilla Espacios Blancos
const WsCellDrawer: React.FC<{
  acc: string;
  un: UnidadNegocioId;
  region: string;
  hasParent: boolean;
  onBack: () => void;
  onClose: () => void;
}> = ({ acc, un, region, hasParent, onBack, onClose }) => {
  const { ds, userId, isGerente, saveCell, pushDrawer } = useCoKam();
  const id = cellId(un, region);
  const c = ds.blancos[acc]?.[id];
  const prof = ds.kams[userId];
  const canEdit = !isGerente && (prof?.titular === acc || prof?.respaldada === acc);
  const unName = UNS.find(([k]) => k === un)?.[1] || un;

  const [vc, setVc] = useState(c?.ventaCat !== undefined && c.ventaCat !== '' ? String(c.ventaCat) : '');
  const [vl, setVl] = useState(c?.ventaLS !== undefined && c.ventaLS !== '' ? String(c.ventaLS) : '');
  const [esp, setEsp] = useState(c?.partEsperada !== undefined && c.partEsperada !== '' ? String(c.partEsperada) : '');
  const [man, setMan] = useState<'' | 'blanco' | 'competencia' | 'na'>(c?.estadoManual || '');
  const [mot, setMot] = useState(c?.motivo || '');
  const [prob, setProb] = useState<'' | ProbabilidadId>(c?.probabilidad || '');
  const [nota, setNota] = useState(c?.nota || '');
  const [err, setErr] = useState('');

  const payload = {
    un,
    region,
    ventaCat: vc === '' ? ('' as const) : Number(vc),
    ventaLS: vl === '' ? ('' as const) : Number(vl),
    partEsperada: esp === '' ? ('' as const) : Number(esp),
    estadoManual: man,
    motivo: mot,
    probabilidad: prob,
    nota: nota.trim(),
  };
  const calc = wsCalc(payload);

  const validateAndSave = (): boolean => {
    setErr('');
    if (payload.partEsperada !== '' && (payload.partEsperada <= 0 || payload.partEsperada > 100)) {
      setErr('La participación esperada va entre 0 y 100 %.');
      return false;
    }
    saveCell(acc, id, payload);
    return true;
  };

  return (
    <DrawerFrame title={`${unName} · ${region}`} subtitle={acc} hasParent={hasParent} onBack={onBack} onClose={onClose}>
      {!canEdit && (
        <InfoBanner>
          {isGerente
            ? 'Perfil gerente: visualizas la casilla. La llenan el KAM titular y el Co-KAM de la cuenta.'
            : `Solo el KAM titular y el Co-KAM de ${acc} editan esta matriz.`}
        </InfoBanner>
      )}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (validateAndSave()) onClose();
        }}
        className="space-y-4"
      >
        <div className="grid grid-cols-2 gap-3">
          <Field label="Venta categoría (miles $/mes)">
            <input type="number" min="0" step="any" value={vc} onChange={(e) => setVc(e.target.value)} disabled={!canEdit} className={inputCls} />
          </Field>
          <Field label="Venta La Santé (miles $/mes)">
            <input type="number" min="0" step="any" value={vl} onChange={(e) => setVl(e.target.value)} disabled={!canEdit} className={inputCls} />
          </Field>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Participación esperada (%)">
            <input type="number" min="0" max="100" step="any" value={esp} onChange={(e) => setEsp(e.target.value)} disabled={!canEdit} className={inputCls} />
          </Field>
          <Field label="Estado">
            <select value={man} onChange={(e) => setMan(e.target.value as typeof man)} disabled={!canEdit} className={inputCls}>
              <option value="">Automático (según datos)</option>
              <option value="blanco">Blanco: La Santé no está</option>
              <option value="competencia">Competencia instalada</option>
              <option value="na">No aplica</option>
            </select>
          </Field>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Motivo validado">
            <select value={mot} onChange={(e) => setMot(e.target.value)} disabled={!canEdit} className={inputCls}>
              {MOTIVOS.map(([v, t]) => <option key={v} value={v}>{t}</option>)}
            </select>
          </Field>
          <Field label="Probabilidad">
            <select value={prob} onChange={(e) => setProb(e.target.value as typeof prob)} disabled={!canEdit} className={inputCls}>
              <option value="">Sin estimar</option>
              {Object.entries(PROB_TXT).map(([v, t]) => <option key={v} value={v}>{t}</option>)}
            </select>
          </Field>
        </div>
        <Field label="Nota">
          <textarea rows={2} maxLength={300} value={nota} onChange={(e) => setNota(e.target.value)} disabled={!canEdit} className={inputCls} />
        </Field>

        <div className="grid grid-cols-2 gap-2.5 pt-2 border-t border-slate-200 dark:border-slate-800 text-xs">
          <div className="rounded-lg bg-slate-50 dark:bg-slate-900 p-2.5">
            <div className="text-slate-500">Participación real</div>
            <div className="font-mono font-semibold text-sm mt-0.5">{calc.real == null ? '—' : fmtPct(calc.real)}</div>
          </div>
          <div className="rounded-lg bg-slate-50 dark:bg-slate-900 p-2.5">
            <div className="text-slate-500">Tamaño anual del hueco</div>
            <div className="font-mono font-semibold text-sm mt-0.5">{calc.tam ? `${fmtNum(calc.tam)} mil $` : '—'}</div>
          </div>
        </div>

        {err && <p className="text-xs font-medium text-rose-600">{err}</p>}
        {canEdit && (
          <div className="flex flex-wrap items-center gap-2">
            <Btn variant="primary" type="submit">Guardar casilla</Btn>
            <Btn
              onClick={() => {
                if (validateAndSave()) {
                  pushDrawer({
                    type: 'wsOpp',
                    acc,
                    id: null,
                    pre: {
                      celda: id,
                      titulo: `${unName} en ${region}`,
                      tamano: Math.round(calc.tam) || '',
                      probabilidad: prob || 'media',
                    },
                  });
                }
              }}
            >
              Guardar y crear oportunidad
            </Btn>
          </div>
        )}
      </form>
    </DrawerFrame>
  );
};

// 13. Oportunidad Espacios Blancos
const WsOppDrawer: React.FC<{
  acc: string;
  id: string | null;
  pre?: Partial<{ titulo: string; celda: string; tamano: number | ''; probabilidad: ProbabilidadId }>;
  hasParent: boolean;
  onBack: () => void;
  onClose: () => void;
}> = ({ acc, id, pre, hasParent, onBack, onClose }) => {
  const { ds, userId, isGerente, saveOpp } = useCoKam();
  const existing = id ? wsOppsOf(ds, acc).find((o) => o.id === id) : undefined;
  const prof = ds.kams[userId];
  const canEdit = !isGerente && (prof?.titular === acc || prof?.respaldada === acc);
  const regs = regionesOf(ds, acc);
  const contacts = Object.entries(ds.contactos[acc] || {}).filter(([, c]) => !c.baja);
  const accountKams = kamIds(ds).filter((u) => ds.kams[u]?.titular === acc || ds.kams[u]?.respaldada === acc);

  const [titulo, setTitulo] = useState(existing?.titulo || pre?.titulo || '');
  const [celda, setCelda] = useState(existing?.celda || pre?.celda || '');
  const [tamano, setTamano] = useState(
    existing?.tamano !== undefined && existing.tamano !== ''
      ? String(existing.tamano)
      : pre?.tamano !== undefined && pre.tamano !== ''
        ? String(pre.tamano)
        : '',
  );
  const [prob, setProb] = useState<ProbabilidadId>(existing?.probabilidad || pre?.probabilidad || 'media');
  const [paso, setPaso] = useState(existing?.paso || '');
  const [contacto, setContacto] = useState(existing?.contacto || '');
  const [resp, setResp] = useState(existing?.resp || userId);
  const [fecha, setFecha] = useState(existing?.fecha || '');
  const [estado, setEstado] = useState<'abierta' | 'ganada' | 'perdida'>(existing?.estado || 'abierta');
  const [err, setErr] = useState('');

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setErr('');
    if (!titulo.trim()) {
      setErr('Escribe el nombre de la oportunidad.');
      return;
    }
    if (estado === 'abierta' && (!paso.trim() || !fecha)) {
      setErr('Una oportunidad abierta necesita próximo paso y fecha.');
      return;
    }
    saveOpp(acc, id, {
      titulo: titulo.trim(),
      celda,
      tamano: tamano === '' ? '' : Number(tamano),
      probabilidad: prob,
      paso: paso.trim(),
      contacto,
      resp,
      fecha,
      estado,
    });
    onClose();
  };

  return (
    <DrawerFrame title={id ? 'Oportunidad' : 'Nueva oportunidad'} subtitle={acc} hasParent={hasParent} onBack={onBack} onClose={onClose}>
      {!canEdit && <InfoBanner>Solo lectura para tu perfil.</InfoBanner>}
      <form onSubmit={submit} className="space-y-3.5">
        <Field label="Oportunidad">
          <input type="text" maxLength={120} value={titulo} onChange={(e) => setTitulo(e.target.value)} disabled={!canEdit} className={inputCls} required />
        </Field>
        <Field label="Casilla del mapa">
          <select value={celda} onChange={(e) => setCelda(e.target.value)} disabled={!canEdit} className={inputCls}>
            <option value="">Sin casilla</option>
            {UNS.flatMap(([u, un]) =>
              regs.map((r) => (
                <option key={cellId(u, r)} value={cellId(u, r)}>
                  {un} · {r}
                </option>
              )),
            )}
          </select>
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Tamaño anual (miles $)">
            <input type="number" min="0" step="any" value={tamano} onChange={(e) => setTamano(e.target.value)} disabled={!canEdit} className={inputCls} />
          </Field>
          <Field label="Probabilidad">
            <select value={prob} onChange={(e) => setProb(e.target.value as ProbabilidadId)} disabled={!canEdit} className={inputCls}>
              {Object.entries(PROB_TXT).map(([v, t]) => <option key={v} value={v}>{t}</option>)}
            </select>
          </Field>
        </div>
        <Field label="Próximo paso">
          <input type="text" maxLength={160} value={paso} onChange={(e) => setPaso(e.target.value)} disabled={!canEdit} className={inputCls} />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Contacto en la cuenta">
            <select value={contacto} onChange={(e) => setContacto(e.target.value)} disabled={!canEdit} className={inputCls}>
              <option value="">Sin contacto</option>
              {contacts.map(([cid, c]) => <option key={cid} value={cid}>{c.cargo} · {c.area}</option>)}
            </select>
          </Field>
          <Field label="Responsable">
            <select value={resp} onChange={(e) => setResp(e.target.value)} disabled={!canEdit} className={inputCls}>
              {(accountKams.length ? accountKams : kamIds(ds)).map((u) => <option key={u} value={u}>{nameOf(u)}</option>)}
            </select>
          </Field>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Fecha del próximo paso">
            <input type="date" value={fecha} onChange={(e) => setFecha(e.target.value)} disabled={!canEdit} className={inputCls} />
          </Field>
          <Field label="Estado">
            <select value={estado} onChange={(e) => setEstado(e.target.value as typeof estado)} disabled={!canEdit} className={inputCls}>
              <option value="abierta">Abierta</option>
              <option value="ganada">Ganada</option>
              <option value="perdida">Perdida</option>
            </select>
          </Field>
        </div>
        {err && <p className="text-xs font-medium text-rose-600">{err}</p>}
        {canEdit && <Btn variant="primary" type="submit">Guardar</Btn>}
      </form>
    </DrawerFrame>
  );
};

// 14. Lista de actividades del día
const DayListDrawer: React.FC<{
  payload: Extract<DrawerPayload, { type: 'dayList' }>;
  hasParent: boolean;
  onBack: () => void;
  onClose: () => void;
}> = ({ payload, hasParent, onBack, onClose }) => {
  const { pushDrawer } = useCoKam();
  return (
    <DrawerFrame title={fmtDate(payload.date)} subtitle={`${payload.items.length} elementos`} hasParent={hasParent} onBack={onBack} onClose={onClose}>
      <div className="space-y-2">
        {payload.items.map((item, idx) =>
          item.kind === 'ses' ? (
            <button
              key={`ses-${item.ses.id}`}
              type="button"
              onClick={() => pushDrawer({ type: 'sesion', sesId: item.ses.id })}
              className="w-full text-left rounded-lg border border-brand-200 dark:border-brand-800 bg-brand-50/50 dark:bg-brand-900/25 p-3 hover:border-brand-500 transition-colors cursor-pointer"
            >
              <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                {item.ses.hora} · {SES_TIPO[item.ses.tipo].n}
              </div>
              <div className="text-xs text-slate-500 mt-0.5">{item.ses.cuenta}</div>
            </button>
          ) : (
            <button
              key={`act-${item.act.id}-${idx}`}
              type="button"
              onClick={() => pushDrawer({ type: 'actividad', actId: item.act.id, kam: item.act.kam })}
              className="w-full text-left rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#162026] p-3 hover:border-brand-500 transition-colors cursor-pointer"
            >
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-slate-900 dark:text-slate-100">
                  {item.act.hora || 'Sin hora'} · {TIPO_MAP[item.act.tipo]?.n}
                </span>
                <StatusText tone={item.act.hecha ? 'ok' : item.act.fecha < today() ? 'bad' : 'curso'} label={item.act.hecha ? 'Realizada' : item.act.fecha < today() ? 'No realizada' : 'Pendiente'} />
              </div>
              <div className="text-xs text-slate-500 mt-0.5">
                {payload.showKam ? `${nameOf(item.act.kam)} · ` : ''}
                {item.act.cuenta}
              </div>
            </button>
          ),
        )}
      </div>
    </DrawerFrame>
  );
};
