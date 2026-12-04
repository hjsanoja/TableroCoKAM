import {
  CONDICIONES,
  EX_USERS,
  PESOS_DEF,
  PROB_VAL,
  REGIONES_DEF,
  UNS,
  normActitud,
  type AsistenciaEstado,
  type CoKamDataset,
  type ContactRecord,
  type EnrichedContact,
  type MergedActivity,
  type MetaWeights,
  type NivelCompetencia,
  type OpportunityWithId,
  type ResolvedChangeRequest,
  type SesionWithId,
  type StatusTone,
  type SurveyRecord,
  type VentaRecord,
  type WhiteSpaceCell,
  type WhiteSpaceEstado,
} from '../types/cokam';
import {
  addDays,
  celulaOf,
  daysBetween,
  daysInMonth,
  monthOf,
  refDate,
  shiftMonth,
  today,
} from './dates';

const NAME_LOOKUP = Object.fromEntries(EX_USERS.map((u) => [u.id, u.name]));

export function nameOf(uid: string): string {
  return NAME_LOOKUP[uid] ?? 'KAM';
}

export function shortName(uid: string): string {
  return nameOf(uid).replace(/^KAM\s+/, '').replace('Droguería ', '');
}

export function kamIds(ds: CoKamDataset): string[] {
  return Object.keys(ds.kams).sort((a, b) => nameOf(a).localeCompare(nameOf(b)));
}

export function reqsOf(ds: CoKamDataset, uid: string): ResolvedChangeRequest[] {
  const m = ds.reqs[uid] || {};
  return Object.entries(m)
    .map(([id, r]) => ({
      id,
      kam: uid,
      ...r,
      dec: ds.dec[id] || null,
    }))
    .sort((a, b) => (b.creado || '').localeCompare(a.creado || ''));
}

export function pendingReq(ds: CoKamDataset, uid: string, actId: string): ResolvedChangeRequest | null {
  return reqsOf(ds, uid).find((r) => r.act === actId && !r.dec) || null;
}

export function actsOf(ds: CoKamDataset, uid: string): MergedActivity[] {
  const out: MergedActivity[] = [];
  const own = ds.acts[uid] || {};
  const ids = new Set<string>(Object.keys(own));
  Object.entries(ds.ofi).forEach(([id, o]) => {
    if (o.kam === uid) ids.add(id);
  });

  ids.forEach((id) => {
    const k = own[id];
    const o = ds.ofi[id];
    const base = o || k;
    if (!base) return;
    const pending = pendingReq(ds, uid, id);
    let estado: MergedActivity['estado'] = o
      ? o.movida
        ? 'movida'
        : 'aprobada'
      : k && k.noProgramada
        ? 'noprog'
        : 'programada';
    if (pending) estado = 'cambio';
    out.push({
      id,
      kam: uid,
      k,
      o,
      estado,
      pending,
      fecha: base.fecha,
      hora: base.hora || '',
      mes: base.mes || monthOf(base.fecha),
      tipo: base.tipo,
      cuenta: base.cuenta,
      objetivo: base.objetivo,
      contacto: base.contacto,
      hecha: Boolean(k && k.hecha),
      resultado: k?.resultado,
      sinRegistro: Boolean(o && !k && uid in ds.acts),
    });
  });

  return out.sort((a, b) => (a.fecha + a.hora).localeCompare(b.fecha + b.hora));
}

export function contactById(ds: CoKamDataset, acc: string, id: string): ContactRecord | undefined {
  return ds.contactos[acc]?.[id];
}

export interface VisitChecksResult {
  presencial: boolean;
  contacto: boolean;
  aprendizaje: boolean;
  proximo: boolean;
  aTiempo: boolean;
  efectiva: boolean;
}

export function visitChecks(a: MergedActivity): VisitChecksResult {
  const k = a.k;
  const reg = k?.hechaEn ? k.hechaEn.slice(0, 10) : a.fecha;
  const presencial = (k?.modalidad || 'presencial') === 'presencial';
  const contacto = Array.isArray(k?.contactos) && k.contactos.length > 0;
  const aprendizaje = Boolean(k?.aprendizaje && k.aprendizaje.trim());
  const proximo = Boolean(k?.proximo && k.proximo.trim());
  const aTiempo = daysBetween(a.fecha, reg) <= 7;
  return {
    presencial,
    contacto,
    aprendizaje,
    proximo,
    aTiempo,
    efectiva: presencial && contacto && aprendizaje && proximo && aTiempo,
  };
}

export function presenciaOf(ds: CoKamDataset, uid: string, month: string) {
  const prof = ds.kams[uid];
  const visitas = actsOf(ds, uid)
    .filter((a) => a.mes === month && a.hecha && prof?.respaldada && a.cuenta === prof.respaldada)
    .map((a) => ({ a, ch: visitChecks(a) }));
  const efectivas = visitas.filter((v) => v.ch.efectiva);
  const areas = new Set<string>();
  efectivas.forEach((v) =>
    (v.a.k?.contactos || []).forEach((cId) => {
      const c = contactById(ds, prof!.respaldada, cId);
      if (c) areas.add(c.area);
    }),
  );
  const nivel: NivelCompetencia =
    efectivas.length === 0 ? 'basico' : efectivas.length >= 2 && areas.size >= 2 ? 'experto' : 'competente';
  return { visitas, efectivas, nivel };
}

export function ultimaVisitaEfectiva(ds: CoKamDataset, uid: string, ref: string): string | null {
  const prof = ds.kams[uid];
  if (!prof?.respaldada) return null;
  const vs = actsOf(ds, uid)
    .filter((a) => a.hecha && a.fecha <= ref && a.cuenta === prof.respaldada && visitChecks(a).efectiva)
    .map((a) => a.fecha)
    .sort();
  return vs.length ? vs[vs.length - 1] : null;
}

// NPS & CSAT
export const npsCat = (n: number): 'promotor' | 'pasivo' | 'detractor' =>
  n >= 9 ? 'promotor' : n >= 7 ? 'pasivo' : 'detractor';

export function encList(ds: CoKamDataset, acc: string): Array<SurveyRecord & { id: string }> {
  const m = ds.enc[acc] || {};
  return Object.entries(m)
    .map(([id, e]) => ({ id, ...e }))
    .sort((a, b) => a.fecha.localeCompare(b.fecha));
}

export function lastSurvey(ds: CoKamDataset, acc: string, cid: string, ref: string) {
  const list = encList(ds, acc).filter((e) => e.contacto === cid && e.fecha <= ref);
  return list.length ? list[list.length - 1] : null;
}

export function accountSat(ds: CoKamDataset, acc: string, ref: string, from?: string) {
  const desde = from || addDays(ref, -180);
  const enc = encList(ds, acc).filter((e) => e.fecha <= ref && e.fecha >= desde);
  const m = ds.contactos[acc] || {};
  const latest = new Map<string, SurveyRecord & { id: string }>();
  enc.forEach((e) => {
    const c = m[e.contacto];
    if (c && !c.baja && e.nps != null) latest.set(e.contacto, e);
  });
  const ls = [...latest.values()];
  const p = ls.filter((e) => e.nps >= 9).length;
  const d = ls.filter((e) => e.nps <= 6).length;
  const n = ls.length;
  const cs = enc.filter((e) => e.csat != null && e.fecha >= addDays(ref, -90));
  const vivos = Object.values(m).filter((c) => !c.baja).length;
  return {
    n,
    p,
    pas: n - p - d,
    d,
    nps: n ? Math.round(((p - d) / n) * 100) : null,
    csat: cs.length ? cs.filter((e) => (e.csat || 0) >= 4).length / cs.length : null,
    csatAvg: cs.length ? cs.reduce((s, e) => s + Number(e.csat || 0), 0) / cs.length : null,
    csatN: cs.length,
    cobertura: vivos ? n / vivos : null,
    vivos,
    latest: ls,
  };
}

export const npsTone = (v: number | null): StatusTone => (v == null ? 'na' : v >= 50 ? 'ok' : v >= 0 ? 'warn' : 'bad');
export const csatTone = (v: number | null): StatusTone =>
  v == null ? 'na' : v >= 0.8 ? 'ok' : v >= 0.6 ? 'warn' : 'bad';

// Contactos activos
export function interaccionesOf(ds: CoKamDataset, acc: string) {
  const out: Array<{ kam: string; fecha: string; contactos: string[] }> = [];
  Object.keys(ds.kams).forEach((uid) => {
    actsOf(ds, uid).forEach((a) => {
      if (a.cuenta !== acc || !a.hecha || !a.k || !Array.isArray(a.k.contactos)) return;
      const reg = a.k.hechaEn ? a.k.hechaEn.slice(0, 10) : a.fecha;
      if (daysBetween(a.fecha, reg) > 7) return;
      out.push({ kam: uid, fecha: a.fecha, contactos: a.k.contactos });
    });
  });
  Object.values(ds.ses).forEach((s) => {
    if (s.cuenta !== acc || s.tipo !== 'qbr' || s.estado !== 'realizada' || !(s.clienteAsistentes || []).length) return;
    (s.convocados || []).forEach((u) => {
      const st = s.asistencia?.[u];
      if (st === 'presente' || st === 'tarde') {
        out.push({ kam: u, fecha: s.fecha, contactos: s.clienteAsistentes! });
      }
    });
  });
  return out;
}

export function contactStatus(ds: CoKamDataset, acc: string, ref: string): EnrichedContact[] {
  const m = ds.contactos[acc] || {};
  const ints = interaccionesOf(ds, acc).filter((i) => i.fecha <= ref);
  return Object.entries(m)
    .filter(([, c]) => !c.baja)
    .map(([id, c]) => {
      const mine = ints.filter((i) => i.contactos.includes(id));
      const last = mine.map((i) => i.fecha).sort().pop() || null;
      const dias = last ? daysBetween(last, ref) : null;
      const sv = lastSurvey(ds, acc, id, ref);
      const vig = Boolean(sv && daysBetween(sv.fecha, ref) <= 180);
      const est = normActitud(c.actitud);
      const actitud = vig ? npsCat(Number(sv!.nps)) : est;
      const fuente: EnrichedContact['fuente'] = vig ? 'nps' : est !== 'desconocida' ? 'estimada' : 'none';
      const completo = Boolean(c.rol && actitud !== 'desconocida' && c.influencia);
      const activo = completo && dias != null && dias <= 30;
      const kams = new Set(mine.filter((i) => daysBetween(i.fecha, ref) <= 30).map((i) => i.kam));
      return {
        ...c,
        id,
        last,
        dias,
        completo,
        activo,
        porVencer: activo && (dias ?? 0) >= 23,
        kams,
        actitud,
        fuente,
        nps: vig ? sv!.nps : null,
        csat: vig && sv?.csat ? sv.csat : null,
        encFecha: vig ? sv!.fecha : null,
      };
    })
    .sort((a, b) => Number(b.activo) - Number(a.activo) || (a.dias ?? 999) - (b.dias ?? 999));
}

export function contactScore(ds: CoKamDataset, uid: string, month: string) {
  const prof = ds.kams[uid];
  const acc = prof?.respaldada;
  if (!acc) {
    return {
      acc: '',
      ref: refDate(month),
      ok: false,
      activos: [] as EnrichedContact[],
      areas: 0,
      propios: 0,
      directivo: false,
      promFuera: false,
      nivel: 'basico' as NivelCompetencia,
      lista: [] as EnrichedContact[],
    };
  }
  const ref = refDate(month);
  const lista = contactStatus(ds, acc, ref);
  const activos = lista.filter((c) => c.activo);
  const areas = new Set(activos.map((c) => c.area)).size;
  const propios = activos.filter((c) => c.kams.has(uid)).length;
  const qStart = `${shiftMonth(month, -2)}-01`;
  const directivo = interaccionesOf(ds, acc).some(
    (i) =>
      i.fecha >= qStart &&
      i.fecha <= ref &&
      i.contactos.some((cId) => contactById(ds, acc, cId)?.nivel === 'directivo'),
  );
  const promFuera = activos.some((c) => c.actitud === 'promotor' && c.area !== 'Compras');
  const ok = activos.length >= 5 && areas >= 3 && propios >= 2;
  const nivel: NivelCompetencia = !ok
    ? 'basico'
    : areas >= 4 && directivo && promFuera
      ? 'experto'
      : 'competente';
  return { acc, ref, lista, activos, areas, propios, directivo, promFuera, ok, nivel };
}

// Sesiones (Reviews y QBR)
export function sesList(ds: CoKamDataset, month?: string): SesionWithId[] {
  return Object.entries(ds.ses)
    .map(([id, s]) => ({ id, ...s }))
    .filter((s) => !month || monthOf(s.fecha) === month)
    .sort((a, b) => (a.fecha + (a.hora || '')).localeCompare(b.fecha + (b.hora || '')));
}

export function sesFor(ds: CoKamDataset, uid: string, month?: string): SesionWithId[] {
  return sesList(ds, month).filter((s) => (s.convocados || []).includes(uid));
}

export function asisState(s: SesionWithId, uid: string): AsistenciaEstado {
  if (s.estado === 'cancelada') return 'cancelada';
  if (s.asistencia && s.asistencia[uid]) return s.asistencia[uid];
  return s.fecha >= today() ? 'pendiente' : 'sinregistro';
}

export function asistenciaOf(ds: CoKamDataset, uid: string, month: string) {
  const ses = sesFor(ds, uid, month).filter((s) => s.estado !== 'cancelada');
  const sts = ses.map((s) => asisState(s, uid));
  const n = (k: AsistenciaEstado) => sts.filter((x) => x === k).length;
  const presentes = n('presente') + n('tarde');
  const just = n('justificada');
  const aus = n('ausente');
  const pend = n('pendiente') + n('sinregistro');
  const base = ses.length - just;
  let st: StatusTone;
  if (aus > 0) st = 'bad';
  else if (pend > 0) st = 'curso';
  else if (presentes > 0) st = 'ok';
  else st = 'na';
  return {
    ses,
    presentes,
    just,
    aus,
    pend,
    tarde: n('tarde'),
    base,
    st,
    pct: base - pend > 0 ? presentes / (base - pend) : null,
  };
}

export function acuerdosOf(ds: CoKamDataset, s: SesionWithId) {
  return (s.acta?.acuerdos || []).map((a, i) => {
    const key = `${s.id}_${i}`;
    const kamMark = a.resp ? ds.cmp[a.resp]?.[key] : undefined;
    const hecho = Boolean(a.hecho || kamMark?.hecho);
    const estado: 'hecho' | 'vencido' | 'abierto' = hecho
      ? 'hecho'
      : a.fecha && a.fecha < today()
        ? 'vencido'
        : 'abierto';
    return { ...a, key, index: i, s, hecho, estado };
  });
}

export const respName = (r: string): string => (r === 'cliente' ? 'Cliente' : r === 'otra' ? 'Otra área' : nameOf(r));

// Meta combinada
export const metaNivel = (p: number | null): StatusTone =>
  p == null ? 'na' : p >= 1 ? 'ok' : p >= 0.9 ? 'warn' : 'bad';

export const NIVEL_META_TXT: Record<StatusTone, string> = {
  ok: 'Completo',
  warn: 'Medio',
  bad: 'Cero',
  na: 'Sin dato',
  curso: 'En curso',
};

export const PAGO_META: Record<'ok' | 'warn' | 'bad', number> = { ok: 1, warn: 0.5, bad: 0 };

const cap = (x: number | null): number | null => (x == null || !Number.isFinite(x) ? null : Math.min(x, 1.2));

export function pesosOf(ds: CoKamDataset): MetaWeights {
  const c = ds.cfg.meta;
  if (c && c.ventas >= 0 && c.cobranza >= 0 && c.logistica >= 0 && c.ventas + c.cobranza + c.logistica > 0) {
    return c;
  }
  return PESOS_DEF;
}

export function ventaCuenta(ds: CoKamDataset, acc: string, month: string): VentaRecord | null {
  return Object.values(ds.ventas).find((v) => v.cuenta === acc && v.mes === month) || null;
}

export function unTot(v: VentaRecord | null | undefined, k: 'meta' | 'real'): number {
  if (!v) return 0;
  if (v.un) return UNS.reduce((s, [u]) => s + Number(v.un?.[u]?.[k] || 0), 0);
  return Number(v[k] || 0);
}

export interface CelulaDef {
  cel: string;
  cuentas: string[];
  kams: string[];
}

export function celulasAll(ds: CoKamDataset): CelulaDef[] {
  const m = new Map<string, CelulaDef>();
  Object.entries(ds.kams).forEach(([u, p]) => {
    const c = celulaOf(p);
    if (!c) return;
    if (!m.has(c)) m.set(c, { cel: c, cuentas: c.split(' · '), kams: [] });
    m.get(c)!.kams.push(u);
  });
  return [...m.values()].sort((a, b) => a.cel.localeCompare(b.cel));
}

export function metaCelula(ds: CoKamDataset, c: CelulaDef, month: string) {
  const t = today();
  const vs = c.cuentas.map((acc) => ({ acc, v: ventaCuenta(ds, acc, month) }));
  const con = vs.filter((x): x is { acc: string; v: VentaRecord } => Boolean(x.v));
  const meta = con.reduce((s, x) => s + unTot(x.v, 'meta'), 0);
  const real = con.reduce((s, x) => s + unTot(x.v, 'real'), 0);
  const ventas = meta ? real / meta : null;
  const unRows = UNS.map(([k, n]) => {
    const m = con.reduce((s, x) => s + Number(x.v.un?.[k]?.meta || 0), 0);
    const r = con.reduce((s, x) => s + Number(x.v.un?.[k]?.real || 0), 0);
    return { k, n, meta: m, real: r, pct: m ? r / m : null };
  }).filter((x) => x.meta);

  const cobs = con
    .filter((x) => (x.v.diasCalle ?? 0) > 0 && (x.v.diasCredito ?? 0) > 0)
    .map((x) => ({
      acc: x.acc,
      cred: Number(x.v.diasCredito),
      calle: Number(x.v.diasCalle),
      pct: cap(Number(x.v.diasCredito) / Number(x.v.diasCalle))!,
    }));
  const logs = con
    .filter((x) => (x.v.fillMeta ?? 0) > 0 && x.v.fillReal != null)
    .map((x) => ({
      acc: x.acc,
      meta: Number(x.v.fillMeta),
      real: Number(x.v.fillReal),
      pct: cap(Number(x.v.fillReal) / Number(x.v.fillMeta))!,
    }));

  const cobranza = cobs.length ? cobs.reduce((s, x) => s + x.pct, 0) / cobs.length : null;
  const logistica = logs.length ? logs.reduce((s, x) => s + x.pct, 0) / logs.length : null;
  const open = month === monthOf(t);
  const future = month > monthOf(t);

  let proyV: number | null = null;
  let porDia: number | null = null;
  let esperado: number | null = null;
  let diasRest: number | null = null;
  if (open && meta) {
    const d = Number(t.slice(8));
    const tot = daysInMonth(month);
    proyV = ((real / Math.max(1, d)) * tot) / meta;
    esperado = d / tot;
    diasRest = tot - d;
    porDia = diasRest > 0 ? Math.max(0, (meta - real) / diasRest) : null;
  }

  const w = pesosOf(ds);
  const comb = (vv: number | null): number | null => {
    const parts: Array<['ventas' | 'cobranza' | 'logistica', number]> = (
      [
        ['ventas', cap(vv)],
        ['cobranza', cobranza],
        ['logistica', logistica],
      ] as Array<['ventas' | 'cobranza' | 'logistica', number | null]>
    ).filter((p): p is ['ventas' | 'cobranza' | 'logistica', number] => p[1] != null);
    const ws = parts.reduce((s, [k]) => s + w[k], 0);
    return ws ? parts.reduce((s, [k, x]) => s + w[k] * x, 0) / ws : null;
  };

  const pctVal = comb(ventas);
  const proy = open ? comb(proyV) : null;
  const nivel: StatusTone = future ? 'na' : open ? 'curso' : metaNivel(pctVal);

  return {
    vs,
    con,
    meta,
    real,
    ventas,
    unRows,
    cobs,
    logs,
    cobranza,
    logistica,
    pct: pctVal,
    proy,
    proyV,
    open,
    porDia,
    esperado,
    diasRest,
    nivel,
    w,
    rows: vs.map((x) => ({
      acc: x.acc,
      meta: x.v ? unTot(x.v, 'meta') : null,
      real: x.v ? unTot(x.v, 'real') : null,
    })),
  };
}

export function ventaOf(ds: CoKamDataset, cel: string, month: string) {
  if (!cel) return null;
  const r = metaCelula(ds, { cel, cuentas: cel.split(' · '), kams: [] }, month);
  if (!r.con.length) {
    const legacy = Object.values(ds.ventas).find((v) => v.celula === cel && v.mes === month);
    return legacy ? { celula: cel, mes: month, meta: legacy.meta, real: legacy.real, pct: legacy.meta ? legacy.real / legacy.meta : null } : null;
  }
  return { celula: cel, mes: month, meta: r.meta, real: r.real, pct: r.pct };
}

// Scorecard & Trimestre
export function scoreOf(ds: CoKamDataset, uid: string, month: string) {
  const t = today();
  const tm = monthOf(t);
  const open = month >= tm;
  const list = actsOf(ds, uid).filter((a) => a.mes === month);
  const sinDatos = !open && list.length === 0;
  const st = (ok: boolean): StatusTone => (sinDatos ? 'na' : ok ? 'ok' : open ? 'curso' : 'bad');

  const vis = list.filter((a) => a.tipo === 'visita_respaldo');
  const pz = presenciaOf(ds, uid, month);
  const cs = contactScore(ds, uid, month);
  const as = asistenciaOf(ds, uid, month);
  const asis: StatusTone = as.st === 'na' ? (open ? 'curso' : 'na') : as.st;

  const presencia = st(pz.efectivas.length >= 1);
  const cont = st(cs.ok);
  const plan = st(list.some((a) => a.tipo === 'plan' && a.hecha));

  const prof = ds.kams[uid];
  const v = ventaOf(ds, celulaOf(prof), month);
  const meta = v?.pct ?? null;
  const metaSt: StatusTone =
    meta == null ? 'na' : month >= tm ? 'curso' : meta >= 1 ? 'ok' : meta >= 0.9 ? 'warn' : 'bad';

  const statusMap = { presencia, cont, plan, asis };
  const cumple = CONDICIONES.filter((c) => statusMap[c.k] === 'ok').length;

  return {
    presencia,
    cont,
    plan,
    asis,
    pz,
    cs,
    contactos: cs.activos.length,
    visH: vis.filter((a) => a.hecha).length,
    visN: vis.length,
    revH: as.presentes,
    revN: as.base,
    total: list.length,
    hechas: list.filter((a) => a.hecha).length,
    porAprobar: list.filter((a) => !a.o && a.k && !a.k.noProgramada).length,
    open,
    cumple,
    meta,
    metaSt,
  };
}

export function trimestreOf(ds: CoKamDataset, uid: string, month: string) {
  const ms = [shiftMonth(month, -2), shiftMonth(month, -1), month];
  const sc = ms.map((m) => scoreOf(ds, uid, m));
  const conds = CONDICIONES.map((c) => {
    const sts = sc.map((s) => s[c.k]);
    const real = sts.filter((x) => x !== 'na');
    return {
      k: c.k,
      sts,
      ok: real.length > 0 && real.every((x) => x === 'ok'),
      open: sts.includes('curso'),
    };
  });
  return { ms, sc, conds, cumplidas: conds.filter((c) => c.ok).length };
}

// Apego al plan
export function plannedDate(a: MergedActivity): string {
  return a.o ? a.o.fechaOriginal || a.fecha : a.fecha;
}

export type ApegoBucket = 'fecha' | 'reprog' | 'no' | 'pend';

export function apegoOf(ds: CoKamDataset, uid: string, month: string) {
  const t = today();
  const all = actsOf(ds, uid);
  const planned = all.filter((a) => !(a.k && a.k.noProgramada) && monthOf(plannedDate(a)) === month);
  const items = planned.map((a) => {
    let c: ApegoBucket;
    if (a.hecha) c = a.o && a.o.movida ? 'reprog' : 'fecha';
    else c = a.fecha < t ? 'no' : 'pend';
    return { a, c };
  });
  const n = (c: ApegoBucket) => items.filter((i) => i.c === c).length;
  const fecha = n('fecha');
  const reprog = n('reprog');
  const no = n('no');
  const pend = n('pend');
  const venc = fecha + reprog + no;
  const noprogList = all.filter((a) => a.k?.noProgramada && a.mes === month && a.hecha);
  return {
    items,
    total: planned.length,
    fecha,
    reprog,
    no,
    pend,
    venc,
    noprog: noprogList.length,
    noprogList,
    apego: venc ? fecha / venc : null,
    cumpl: venc ? (fecha + reprog) / venc : null,
  };
}

export const apegoTone = (p: number | null): StatusTone =>
  p == null ? 'na' : p >= 0.9 ? 'ok' : p >= 0.8 ? 'warn' : 'bad';

export function sumApego(list: Array<ReturnType<typeof apegoOf>>) {
  const s = list.reduce(
    (acc, x) => ({
      total: acc.total + x.total,
      fecha: acc.fecha + x.fecha,
      reprog: acc.reprog + x.reprog,
      no: acc.no + x.no,
      pend: acc.pend + x.pend,
      venc: acc.venc + x.venc,
      noprog: acc.noprog + x.noprog,
    }),
    { total: 0, fecha: 0, reprog: 0, no: 0, pend: 0, venc: 0, noprog: 0 },
  );
  return {
    ...s,
    apego: s.venc ? s.fecha / s.venc : null,
    cumpl: s.venc ? (s.fecha + s.reprog) / s.venc : null,
  };
}

// Espacios blancos
export function regionesOf(ds: CoKamDataset, acc: string): string[] {
  const r = ds.accDocs[acc]?.regiones;
  return Array.isArray(r) && r.length ? r : REGIONES_DEF;
}

export function wsOppsOf(ds: CoKamDataset, acc: string): OpportunityWithId[] {
  return Object.entries(ds.opps[acc] || {}).map(([id, o]) => ({ id, ...o }));
}

export function wsCalc(c?: Partial<WhiteSpaceCell>) {
  if (!c) return { estado: 'sindato' as WhiteSpaceEstado, real: null, idx: null, tam: 0, prob: null, pond: null };
  const vc = Number(c.ventaCat);
  const vl = Number(c.ventaLS);
  const esp = Number(c.partEsperada) / 100;
  let estado: WhiteSpaceEstado = 'sindato';
  let real: number | null = null;
  let idx: number | null = null;
  let tam = 0;

  if (vc > 0 && esp > 0 && c.ventaLS !== '' && c.ventaLS != null) {
    real = vl / vc;
    idx = real / esp;
    estado = real < 0.005 ? 'blanco' : idx >= 1 ? 'fuerte' : 'bajo';
    tam = Math.max(0, esp - real) * vc * 12;
  }
  if (c.estadoManual === 'competencia' || c.estadoManual === 'na') estado = c.estadoManual;
  if (c.estadoManual === 'blanco' && estado === 'sindato') estado = 'blanco';
  const prob = c.probabilidad ? PROB_VAL[c.probabilidad] : null;
  const hueco = estado === 'blanco' || estado === 'bajo';
  return {
    estado,
    real,
    idx,
    tam: hueco ? tam : 0,
    prob,
    pond: hueco && prob ? tam * prob : null,
  };
}

export type OppEstadoCalc = 'vigente' | 'vencida' | 'incompleta' | 'ganada' | 'perdida';

export function oppEstado(o: OpportunityWithId): OppEstadoCalc {
  if (o.estado === 'ganada' || o.estado === 'perdida') return o.estado;
  if (!o.paso || !o.fecha) return 'incompleta';
  return o.fecha < today() ? 'vencida' : 'vigente';
}

export function wsRegla(ds: CoKamDataset, acc: string) {
  const opps = wsOppsOf(ds, acc).filter((o) => o.estado !== 'ganada' && o.estado !== 'perdida');
  const vig = opps.filter((o) => oppEstado(o) === 'vigente');
  const vencidas = opps.filter((o) => oppEstado(o) === 'vencida');
  const rev = ds.accDocs[acc]?.ultimaRevision;
  const revOk = Boolean(rev?.fecha && daysBetween(rev.fecha, today()) <= 92);
  return {
    vig: vig.length,
    vencidas: vencidas.length,
    abiertas: opps.length,
    rev,
    revOk,
    mensual: vig.length >= 3 && vencidas.length === 0,
  };
}
