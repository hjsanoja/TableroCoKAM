import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { buildSampleDataset } from '../data/seedData';
import type {
  AccountMetaDoc,
  ActivityRecord,
  ActivityTypeId,
  CelulaResponsables,
  CoKamDataset,
  ContactRecord,
  KamProfile,
  MergedActivity,
  MetaWeights,
  OpportunityRecord,
  ResolvedChangeRequest,
  SesionRecord,
  SesionWithId,
  SurveyRecord,
  TabId,
  UnidadNegocioId,
  VentaRecord,
  WhiteSpaceCell,
} from '../types/cokam';
import { actsOf, kamIds, reqsOf } from '../utils/calculations';
import { monthOf, newId, slug, today } from '../utils/dates';

const STORAGE_KEY = 'cokam_lasante_v2_data';
const THEME_KEY = 'cokam_lasante_v2_theme';

export type DrawerPayload =
  | { type: 'programar'; preDate?: string; preTipo?: ActivityTypeId }
  | { type: 'actividad'; actId: string; kam: string }
  | { type: 'interaccion'; preCuenta?: string; preTipo?: ActivityTypeId }
  | { type: 'contacto'; acc: string; id?: string | null }
  | { type: 'encuesta'; acc: string; cid: string }
  | { type: 'perfil' }
  | { type: 'ventas'; preAcc?: string }
  | { type: 'configCelula'; cel: string }
  | { type: 'convocar'; sesId?: string }
  | { type: 'registroSesion'; sesId: string }
  | { type: 'sesion'; sesId: string }
  | { type: 'wsCell'; acc: string; un: UnidadNegocioId; region: string }
  | { type: 'wsOpp'; acc: string; id?: string | null; pre?: Partial<OpportunityRecord> }
  | { type: 'dayList'; date: string; items: Array<{ kind: 'act'; act: MergedActivity } | { kind: 'ses'; ses: SesionWithId }>; showKam: boolean };

interface ToastItem {
  id: string;
  message: string;
}

interface CoKamContextValue {
  ds: CoKamDataset;
  tab: TabId;
  setTab: (t: TabId) => void;
  month: string;
  setMonth: (m: string) => void;
  userId: string;
  setUserId: (id: string) => void;
  isGerente: boolean;
  filterKam: string;
  setFilterKam: (k: string) => void;
  cuentaSel: string;
  setCuentaSel: (acc: string) => void;
  wsAcc: string;
  setWsAcc: (acc: string) => void;
  theme: 'light' | 'dark';
  toggleTheme: () => void;
  pendingCount: number;

  // Stacked drawer manager (prevents losing unsaved parent form state!)
  drawers: DrawerPayload[];
  openDrawer: (payload: DrawerPayload) => void;
  pushDrawer: (payload: DrawerPayload) => void;
  popDrawer: () => void;
  closeAllDrawers: () => void;

  // Toasts
  toasts: ToastItem[];
  notify: (msg: string) => void;

  // Mutations
  resetDemo: () => void;
  saveProfile: (profile: Omit<KamProfile, 'alta'>) => void;
  createAct: (act: Omit<ActivityRecord, 'mes' | 'creado'>) => void;
  createReq: (act: MergedActivity, r: { fecha: string; hora: string; motivo: string }) => void;
  saveResult: (act: MergedActivity, data: Partial<ActivityRecord>) => void;
  createInteraccion: (a: Omit<ActivityRecord, 'mes' | 'creado' | 'noProgramada' | 'hecha' | 'hechaEn'>) => void;
  approveMonth: (uid: string, month: string) => void;
  decideReq: (req: ResolvedChangeRequest, ok: boolean, comentario: string) => void;
  saveContacto: (acc: string, id: string | null, data: Partial<ContactRecord>) => void;
  saveEncuesta: (acc: string, data: Omit<SurveyRecord, 'por' | 'creado'>) => void;
  saveSesion: (id: string | null, data: Partial<SesionRecord>, msg: string) => void;
  saveAviso: (sesId: string, motivo: string) => void;
  saveCmp: (key: string) => void;
  saveVenta1: (mes: string, acc: string, data: Omit<VentaRecord, 'cuenta' | 'mes' | 'por' | 'en'>) => void;
  saveCfgCelula: (cel: string, resp: CelulaResponsables, weights: MetaWeights) => void;
  saveCell: (acc: string, id: string, data: Omit<WhiteSpaceCell, 'actualizadoPor' | 'actualizadoEn'>) => void;
  saveOpp: (acc: string, id: string | null, data: Omit<OpportunityRecord, 'creadoPor' | 'creadoEn' | 'actualizadoEn'>) => void;
  markWsReviewed: (acc: string) => void;
}

const CoKamContext = createContext<CoKamContextValue | null>(null);

function loadInitialDataset(): CoKamDataset {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as CoKamDataset;
      if (parsed && parsed.kams && parsed.acts && parsed.cfg) return parsed;
    }
  } catch {
    // ignore corrupted storage
  }
  return buildSampleDataset();
}

function loadInitialTheme(): 'light' | 'dark' {
  try {
    const saved = localStorage.getItem(THEME_KEY);
    if (saved === 'dark' || saved === 'light') return saved;
  } catch {
    // ignore
  }
  if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-color-scheme: dark)').matches) {
    return 'dark';
  }
  return 'light';
}

const VALID_TABS: TabId[] = [
  'tablero',
  'programacion',
  'apego',
  'presencia',
  'contactos',
  'blancos',
  'reviews',
  'meta',
  'mapas',
  'modelo',
];

export const CoKamProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [ds, setDs] = useState<CoKamDataset>(loadInitialDataset);
  const [tab, setTabState] = useState<TabId>(() => {
    const hash = window.location.hash.slice(1) as TabId;
    return VALID_TABS.includes(hash) ? hash : 'tablero';
  });
  const [month, setMonth] = useState<string>(() => monthOf(today()));
  const [userId, setUserIdState] = useState<string>('ex-ger');
  const [filterKam, setFilterKam] = useState<string>('todos');
  const [cuentaSel, setCuentaSel] = useState<string>('Droguería Nena');
  const [wsAcc, setWsAcc] = useState<string>('Droguería Nena');
  const [theme, setTheme] = useState<'light' | 'dark'>(loadInitialTheme);
  const [drawers, setDrawers] = useState<DrawerPayload[]>([]);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const isGerente = userId === 'ex-ger';

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') root.classList.add('dark');
    else root.classList.remove('dark');
    try {
      localStorage.setItem(THEME_KEY, theme);
    } catch {
      // ignore
    }
  }, [theme]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(ds));
    } catch {
      // ignore quota errors
    }
  }, [ds]);

  const notify = useCallback((message: string) => {
    const id = newId();
    setToasts((prev) => [...prev.slice(-2), { id, message }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3200);
  }, []);

  const setTab = useCallback((t: TabId) => {
    setTabState(t);
    try {
      window.history.replaceState(null, '', `#${t}`);
    } catch {
      // ignore
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const setUserId = useCallback(
    (id: string) => {
      setUserIdState(id);
      const prof = ds.kams[id];
      if (prof?.respaldada) setCuentaSel(prof.respaldada);
      if (prof?.titular) setWsAcc(prof.titular);
    },
    [ds.kams],
  );

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

  const openDrawer = useCallback((payload: DrawerPayload) => setDrawers([payload]), []);
  const pushDrawer = useCallback((payload: DrawerPayload) => setDrawers((prev) => [...prev, payload]), []);
  const popDrawer = useCallback(() => setDrawers((prev) => prev.slice(0, -1)), []);
  const closeAllDrawers = useCallback(() => setDrawers([]), []);

  const resetDemo = useCallback(() => {
    const fresh = buildSampleDataset();
    setDs(fresh);
    setMonth(monthOf(today()));
    setFilterKam('todos');
    setDrawers([]);
    notify('Datos de prueba reiniciados');
  }, [notify]);

  const saveProfile = useCallback(
    (profile: Omit<KamProfile, 'alta'>) => {
      setDs((prev) => ({
        ...prev,
        kams: {
          ...prev.kams,
          [userId]: { ...profile, alta: prev.kams[userId]?.alta || new Date().toISOString() },
        },
      }));
      notify('Cuentas guardadas');
    },
    [userId, notify],
  );

  const createAct = useCallback(
    (act: Omit<ActivityRecord, 'mes' | 'creado'>) => {
      const id = newId();
      setDs((prev) => ({
        ...prev,
        acts: {
          ...prev.acts,
          [userId]: {
            ...(prev.acts[userId] || {}),
            [id]: { ...act, mes: monthOf(act.fecha), creado: new Date().toISOString() },
          },
        },
      }));
      setMonth(monthOf(act.fecha));
      notify('Actividad programada');
    },
    [userId, notify],
  );

  const createReq = useCallback(
    (act: MergedActivity, r: { fecha: string; hora: string; motivo: string }) => {
      const id = newId();
      setDs((prev) => ({
        ...prev,
        reqs: {
          ...prev.reqs,
          [userId]: {
            ...(prev.reqs[userId] || {}),
            [id]: {
              act: act.id,
              de: act.fecha,
              deHora: act.hora,
              a: r.fecha,
              aHora: r.hora,
              motivo: r.motivo,
              creado: new Date().toISOString(),
            },
          },
        },
      }));
      notify('Solicitud de cambio enviada al gerente');
    },
    [userId, notify],
  );

  const saveResult = useCallback(
    (act: MergedActivity, data: Partial<ActivityRecord>) => {
      setDs((prev) => {
        const curAct = prev.acts[userId]?.[act.id];
        if (!curAct) return prev;
        return {
          ...prev,
          acts: {
            ...prev.acts,
            [userId]: {
              ...prev.acts[userId],
              [act.id]: {
                ...curAct,
                ...data,
                hecha: true,
                hechaEn: new Date().toISOString(),
              },
            },
          },
        };
      });
      notify('Resultado registrado');
    },
    [userId, notify],
  );

  const createInteraccion = useCallback(
    (a: Omit<ActivityRecord, 'mes' | 'creado' | 'noProgramada' | 'hecha' | 'hechaEn'>) => {
      const id = newId();
      const now = new Date().toISOString();
      setDs((prev) => ({
        ...prev,
        acts: {
          ...prev.acts,
          [userId]: {
            ...(prev.acts[userId] || {}),
            [id]: {
              ...a,
              mes: monthOf(a.fecha),
              noProgramada: true,
              hecha: true,
              hechaEn: now,
              creado: now,
            },
          },
        },
      }));
      notify('Interacción registrada');
    },
    [userId, notify],
  );

  const approveMonth = useCallback(
    (uid: string, targetMonth: string) => {
      const toApprove = actsOf(ds, uid).filter((a) => a.mes === targetMonth && !a.o && a.k && !a.k.noProgramada);
      if (!toApprove.length) return;
      const now = new Date().toISOString();
      setDs((prev) => {
        const nextOfi = { ...prev.ofi };
        toApprove.forEach((a) => {
          const src = a.k!;
          nextOfi[a.id] = {
            kam: uid,
            fecha: src.fecha,
            hora: src.hora || '',
            mes: monthOf(src.fecha),
            tipo: src.tipo,
            cuenta: src.cuenta,
            objetivo: src.objetivo || '',
            contacto: src.contacto || '',
            fechaOriginal: src.fecha,
            horaOriginal: src.hora || '',
            movida: false,
            historial: [],
            aprobadoPor: userId,
            aprobadoEn: now,
          };
        });
        return { ...prev, ofi: nextOfi };
      });
      notify(`Programación aprobada y bloqueada (${toApprove.length})`);
    },
    [ds, userId, notify],
  );

  const decideReq = useCallback(
    (req: ResolvedChangeRequest, ok: boolean, comentario: string) => {
      const uid = req.kam;
      const now = new Date().toISOString();
      setDs((prev) => {
        const nextOfi = { ...prev.ofi };
        if (ok) {
          const step = {
            de: req.de,
            deHora: req.deHora || '',
            a: req.a,
            aHora: req.aHora || '',
            motivo: req.motivo || '',
            req: req.id,
            por: userId,
            en: now,
          };
          const existingOfi = nextOfi[req.act];
          if (existingOfi) {
            nextOfi[req.act] = {
              ...existingOfi,
              fecha: req.a,
              hora: req.aHora || '',
              mes: monthOf(req.a),
              movida: true,
              historial: [...(existingOfi.historial || []), step],
            };
          } else {
            const kAct = prev.acts[uid]?.[req.act];
            nextOfi[req.act] = {
              kam: uid,
              fecha: req.a,
              hora: req.aHora || '',
              mes: monthOf(req.a),
              tipo: kAct?.tipo || 'otra',
              cuenta: kAct?.cuenta || 'Otra',
              objetivo: kAct?.objetivo || '',
              contacto: kAct?.contacto || '',
              fechaOriginal: req.de,
              horaOriginal: req.deHora || '',
              movida: true,
              historial: [step],
              aprobadoPor: userId,
              aprobadoEn: now,
            };
          }
        }
        return {
          ...prev,
          ofi: nextOfi,
          dec: {
            ...prev.dec,
            [req.id]: {
              estado: ok ? 'aprobada' : 'rechazada',
              comentario,
              kam: uid,
              act: req.act,
              por: userId,
              en: now,
            },
          },
        };
      });
      notify(ok ? 'Cambio aprobado' : 'Cambio rechazado');
    },
    [userId, notify],
  );

  const saveContacto = useCallback(
    (acc: string, id: string | null, data: Partial<ContactRecord>) => {
      const now = new Date().toISOString();
      const targetId = id || `${slug(acc)}-${newId()}`;
      setDs((prev) => {
        const existing = prev.contactos[acc]?.[targetId];
        return {
          ...prev,
          contactos: {
            ...prev.contactos,
            [acc]: {
              ...(prev.contactos[acc] || {}),
              [targetId]: existing
                ? { ...existing, ...data, actualizadoPor: userId, actualizadoEn: now }
                : {
                    cuenta: acc,
                    cargo: '',
                    nombre: '',
                    area: 'Compras',
                    nivel: 'tactico',
                    rol: 'influye',
                    actitud: 'desconocida',
                    influencia: 'media',
                    ...data,
                    creadoPor: userId,
                    creadoEn: now,
                    actualizadoPor: userId,
                    actualizadoEn: now,
                  },
            },
          },
        };
      });
      notify(id ? 'Contacto actualizado' : 'Contacto agregado');
    },
    [userId, notify],
  );

  const saveEncuesta = useCallback(
    (acc: string, data: Omit<SurveyRecord, 'por' | 'creado'>) => {
      const id = newId();
      setDs((prev) => ({
        ...prev,
        enc: {
          ...prev.enc,
          [acc]: {
            ...(prev.enc[acc] || {}),
            [id]: { ...data, por: userId, creado: new Date().toISOString() },
          },
        },
      }));
      notify('Encuesta NPS / CSAT registrada');
    },
    [userId, notify],
  );

  const saveSesion = useCallback(
    (id: string | null, data: Partial<SesionRecord>, msg: string) => {
      const targetId = id || newId();
      setDs((prev) => {
        const existing = prev.ses[targetId];
        return {
          ...prev,
          ses: {
            ...prev.ses,
            [targetId]: existing
              ? { ...existing, ...data }
              : ({
                  tipo: 'review',
                  cuenta: 'Droguería Nena',
                  fecha: today(),
                  hora: '16:00',
                  mes: monthOf(today()),
                  convocados: [],
                  agenda: '',
                  estado: 'convocada',
                  creadoPor: userId,
                  creadoEn: new Date().toISOString(),
                  ...data,
                } as SesionRecord),
          },
        };
      });
      notify(msg);
    },
    [userId, notify],
  );

  const saveAviso = useCallback(
    (sesId: string, motivo: string) => {
      setDs((prev) => ({
        ...prev,
        aus: {
          ...prev.aus,
          [userId]: {
            ...(prev.aus[userId] || {}),
            [sesId]: { motivo, en: new Date().toISOString() },
          },
        },
      }));
      notify('Aviso de ausencia enviado al gerente');
    },
    [userId, notify],
  );

  const saveCmp = useCallback(
    (key: string) => {
      setDs((prev) => ({
        ...prev,
        cmp: {
          ...prev.cmp,
          [userId]: {
            ...(prev.cmp[userId] || {}),
            [key]: { hecho: true, en: new Date().toISOString() },
          },
        },
      }));
      notify('Compromiso marcado como cumplido');
    },
    [userId, notify],
  );

  const saveVenta1 = useCallback(
    (mes: string, acc: string, data: Omit<VentaRecord, 'cuenta' | 'mes' | 'por' | 'en'>) => {
      setDs((prev) => ({
        ...prev,
        ventas: {
          ...prev.ventas,
          [`${mes}_${slug(acc)}`]: {
            cuenta: acc,
            mes,
            por: userId,
            en: new Date().toISOString(),
            ...data,
          },
        },
      }));
      setMonth(mes);
      notify(`Resultados de ${acc} guardados`);
    },
    [userId, notify],
  );

  const saveCfgCelula = useCallback(
    (cel: string, resp: CelulaResponsables, weights: MetaWeights) => {
      setDs((prev) => ({
        ...prev,
        cfg: {
          meta: weights,
          celulas: {
            ...prev.cfg.celulas,
            [slug(cel)]: resp,
          },
        },
      }));
      notify('Áreas y pesos actualizados');
    },
    [notify],
  );

  const saveCell = useCallback(
    (acc: string, id: string, data: Omit<WhiteSpaceCell, 'actualizadoPor' | 'actualizadoEn'>) => {
      setDs((prev) => ({
        ...prev,
        blancos: {
          ...prev.blancos,
          [acc]: {
            ...(prev.blancos[acc] || {}),
            [id]: {
              ...data,
              actualizadoPor: userId,
              actualizadoEn: new Date().toISOString(),
            },
          },
        },
      }));
      notify('Casilla guardada');
    },
    [userId, notify],
  );

  const saveOpp = useCallback(
    (
      acc: string,
      id: string | null,
      data: Omit<OpportunityRecord, 'creadoPor' | 'creadoEn' | 'actualizadoEn'>,
    ) => {
      const now = new Date().toISOString();
      const targetId = id || newId();
      setDs((prev) => {
        const existing = prev.opps[acc]?.[targetId];
        return {
          ...prev,
          opps: {
            ...prev.opps,
            [acc]: {
              ...(prev.opps[acc] || {}),
              [targetId]: existing
                ? { ...existing, ...data, actualizadoEn: now }
                : { ...data, creadoPor: userId, creadoEn: now, actualizadoEn: now },
            },
          },
        };
      });
      notify(id ? 'Oportunidad actualizada' : 'Oportunidad creada');
    },
    [userId, notify],
  );

  const markWsReviewed = useCallback(
    (acc: string) => {
      setDs((prev) => {
        const existing: AccountMetaDoc = prev.accDocs[acc] || {
          cuenta: acc,
          regiones: ['Gran Caracas', 'Centro', 'Occidente', 'Oriente', 'Andes'],
        };
        return {
          ...prev,
          accDocs: {
            ...prev.accDocs,
            [acc]: {
              ...existing,
              ultimaRevision: { fecha: today(), por: userId },
            },
          },
        };
      });
      notify('Revisión trimestral registrada');
    },
    [userId, notify],
  );

  const pendingCount = useMemo(() => {
    if (!isGerente) return 0;
    const kids = kamIds(ds);
    const reqPend = kids.flatMap((u) => reqsOf(ds, u)).filter((r) => !r.dec).length;
    const curM = monthOf(today());
    const actPend = kids.reduce(
      (s, u) => s + actsOf(ds, u).filter((a) => !a.o && a.k && !a.k.noProgramada && a.mes >= curM).length,
      0,
    );
    return reqPend + actPend;
  }, [ds, isGerente]);

  const value = useMemo<CoKamContextValue>(
    () => ({
      ds,
      tab,
      setTab,
      month,
      setMonth,
      userId,
      setUserId,
      isGerente,
      filterKam,
      setFilterKam,
      cuentaSel,
      setCuentaSel,
      wsAcc,
      setWsAcc,
      theme,
      toggleTheme,
      pendingCount,
      drawers,
      openDrawer,
      pushDrawer,
      popDrawer,
      closeAllDrawers,
      toasts,
      notify,
      resetDemo,
      saveProfile,
      createAct,
      createReq,
      saveResult,
      createInteraccion,
      approveMonth,
      decideReq,
      saveContacto,
      saveEncuesta,
      saveSesion,
      saveAviso,
      saveCmp,
      saveVenta1,
      saveCfgCelula,
      saveCell,
      saveOpp,
      markWsReviewed,
    }),
    [
      ds,
      tab,
      setTab,
      month,
      userId,
      setUserId,
      isGerente,
      filterKam,
      cuentaSel,
      wsAcc,
      theme,
      toggleTheme,
      pendingCount,
      drawers,
      openDrawer,
      pushDrawer,
      popDrawer,
      closeAllDrawers,
      toasts,
      notify,
      resetDemo,
      saveProfile,
      createAct,
      createReq,
      saveResult,
      createInteraccion,
      approveMonth,
      decideReq,
      saveContacto,
      saveEncuesta,
      saveSesion,
      saveAviso,
      saveCmp,
      saveVenta1,
      saveCfgCelula,
      saveCell,
      saveOpp,
      markWsReviewed,
    ],
  );

  return <CoKamContext.Provider value={value}>{children}</CoKamContext.Provider>;
};

export function useCoKam(): CoKamContextValue {
  const ctx = useContext(CoKamContext);
  if (!ctx) throw new Error('useCoKam must be used within CoKamProvider');
  return ctx;
}
