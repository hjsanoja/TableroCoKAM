import {
  AGENDA_DEF,
  CON_CONTACTO,
  CUENTAS_PRINCIPALES,
  PESOS_DEF,
  REGIONES_DEF,
  type ActivityTypeId,
  type CoKamDataset,
  type ContactRecord,
  type ProbabilidadId,
  type SesionTipo,
  type UnidadNegocioId,
} from '../types/cokam';
import {
  addDays,
  daysInMonth,
  monthOf,
  pad,
  prevWorkday,
  shiftMonth,
  slug,
  today,
  workday,
} from '../utils/dates';

export function buildSampleDataset(): CoKamDataset {
  const t = today();
  const cur = monthOf(t);
  const months = [shiftMonth(cur, -2), shiftMonth(cur, -1), cur];

  const ds: CoKamDataset = {
    kams: {},
    acts: {},
    reqs: {},
    ofi: {},
    dec: {},
    ventas: {},
    contactos: {},
    enc: {},
    ses: {},
    aus: {},
    cmp: {},
    blancos: {},
    opps: {},
    accDocs: {},
    cfg: {
      meta: { ...PESOS_DEF },
      celulas: {
        [slug(['Cobeca', 'Droguería Nena'].sort().join(' · '))]: {
          ventas: 'Gerentes de UN AP, OTC y Genéricos',
          cobranza: 'Coordinación de Tesorería',
          logistica: 'Jefatura de Logística Centro',
        },
        [slug(['Droguería Vital', 'Farmatodo'].sort().join(' · '))]: {
          ventas: 'Gerentes de UN AP, OTC y Genéricos',
          cobranza: 'Coordinación de Tesorería',
          logistica: 'Jefatura de Logística Occidente',
        },
      },
    },
  };

  const K: Array<{
    id: string;
    tit: string;
    res: string;
    fail: Partial<Record<'plan' | 'review', number[]>>;
    meet: number[];
    coVis: number[];
    virtual?: number[];
    tarde?: number[];
  }> = [
    { id: 'ex-nena', tit: 'Droguería Nena', res: 'Cobeca', fail: {}, meet: [3, 3, 5], coVis: [2, 2, 2] },
    { id: 'ex-cobeca', tit: 'Cobeca', res: 'Droguería Nena', fail: { plan: [1] }, meet: [5, 5, 5], coVis: [1, 0, 2] },
    {
      id: 'ex-farma',
      tit: 'Farmatodo',
      res: 'Droguería Vital',
      fail: { review: [1] },
      meet: [2, 3, 3],
      coVis: [2, 2, 2],
      virtual: [0],
    },
    {
      id: 'ex-vital',
      tit: 'Droguería Vital',
      res: 'Farmatodo',
      fail: { plan: [0] },
      meet: [5, 5, 5],
      coVis: [1, 1, 1],
      tarde: [2],
    },
  ];

  const REG: Array<Omit<ContactRecord, 'cuenta' | 'nombre' | 'creadoPor' | 'creadoEn'>> = [
    { area: 'Compras', cargo: 'Comprador', nivel: 'operativo', rol: 'coach', actitud: 'promotor', influencia: 'media' },
    {
      area: 'Gerencia de categoría',
      cargo: 'Gerente de categoría OTC',
      nivel: 'tactico',
      rol: 'decide',
      actitud: 'pasivo',
      influencia: 'alta',
    },
    {
      area: 'Trade marketing',
      cargo: 'Coordinador de trade',
      nivel: 'tactico',
      rol: 'influye',
      actitud: 'promotor',
      influencia: 'media',
    },
    {
      area: 'Operaciones y logística',
      cargo: 'Jefe de logística',
      nivel: 'tactico',
      rol: 'usa',
      actitud: 'pasivo',
      influencia: 'baja',
    },
    {
      area: 'Gerencia de sucursal o zona',
      cargo: 'Gerente de zona',
      nivel: 'operativo',
      rol: 'usa',
      actitud: 'pasivo',
      influencia: 'baja',
    },
    {
      area: 'Finanzas',
      cargo: 'Analista de crédito',
      nivel: 'operativo',
      rol: 'influye',
      actitud: 'detractor',
      influencia: 'media',
    },
    {
      area: 'Dirección comercial',
      cargo: 'Director comercial',
      nivel: 'directivo',
      rol: 'decide',
      actitud: 'pasivo',
      influencia: 'alta',
    },
  ];

  const cid = (acc: string, i: number) => `${slug(acc)}-c${i}`;

  CUENTAS_PRINCIPALES.forEach((acc) => {
    ds.contactos[acc] = {};
    ds.enc[acc] = {};
    ds.blancos[acc] = {};
    ds.opps[acc] = {};
    REG.forEach((c, i) => {
      ds.contactos[acc][cid(acc, i)] = {
        ...c,
        cuenta: acc,
        nombre: '',
        creadoPor: 'ex-ger',
        creadoEn: `${months[0]}-01T08:00:00Z`,
      };
    });
  });

  // Encuestas NPS / CSAT (fixed so they always land cleanly before today)
  const NPSQ = [
    [9, 10],
    [8, 9],
    [9, 9],
    [7, 7],
    [8, 8],
    [5, 4],
    [7, 6],
  ];
  const CS = [
    [5, 5],
    [4, 4],
    [5, 4],
    [3, 4],
    [4, 4],
    [2, 3],
    [4, 3],
  ];
  CUENTAS_PRINCIPALES.forEach((acc, ai) => {
    REG.forEach((_, i) => {
      if (i === 4 && ai % 2) return;
      [0, 1].forEach((q) => {
        if (q === 0 && i === 6) return;
        const f = workday(months[q === 0 ? 0 : 1], q === 0 ? 12 : 20);
        if (f > t) return;
        let n = NPSQ[i][q];
        if (acc === 'Farmatodo' && i === 1) n = q ? 6 : 8;
        ds.enc[acc][`e${q}-${cid(acc, i)}`] = {
          contacto: cid(acc, i),
          fecha: f,
          nps: n,
          csat: CS[i][q],
          canal: 'presencial',
          comentario:
            n <= 6
              ? i === 5
                ? 'Los plazos de pago no se ajustan a nuestro ciclo.'
                : 'Hubo quiebres en OTC y no nos avisaron a tiempo.'
              : '',
          por: 'ex-ger',
          creado: `${f}T12:00:00Z`,
        };
      });
    });
  });

  // Mapa de espacios blancos
  const FACT: Record<string, number> = {
    'Droguería Nena': 1,
    Cobeca: 0.9,
    Farmatodo: 1.6,
    'Droguería Vital': 0.8,
  };
  const PAT: Record<UnidadNegocioId, string[]> = {
    ap: ['f', 'f', 'b', 'w', 'b'],
    otc: ['f', 'b', 'w', 'w', 'c'],
    gen: ['b', 'w', 'w', 'b', 'x'],
  };
  const SH: Record<UnidadNegocioId, number> = { ap: 1, otc: 0.7, gen: 0.5 };
  const MOT = ['codificacion', 'espacio', 'quiebres', 'precio'];
  const PR: ProbabilidadId[] = ['alta', 'media', 'alta', 'baja', 'media'];

  CUENTAS_PRINCIPALES.forEach((acc, ai) => {
    let k = 0;
    (['ap', 'otc', 'gen'] as UnidadNegocioId[]).forEach((u) => {
      REGIONES_DEF.forEach((r, ri) => {
        const kind = PAT[u][(ri + ai) % 5];
        const cat = Math.round([60, 45, 40, 30, 20][ri] * SH[u] * FACT[acc]);
        const cell = {
          un: u,
          region: r,
          ventaCat: cat as number | '',
          partEsperada: 12 as number | '',
          ventaLS: '' as number | '',
          estadoManual: '' as '' | 'blanco' | 'competencia' | 'na',
          motivo: '',
          probabilidad: '' as '' | ProbabilidadId,
          nota: '',
          actualizadoPor: 'ex-ger',
          actualizadoEn: `${months[1]}-15T12:00:00Z`,
        };
        if (kind === 'f') cell.ventaLS = Math.round(cat * 0.13 * 10) / 10;
        if (kind === 'b') {
          cell.ventaLS = Math.round(cat * 0.05 * 10) / 10;
          cell.motivo = MOT[k % 4];
          cell.probabilidad = PR[k % 5];
          k++;
        }
        if (kind === 'w') {
          cell.ventaLS = 0;
          cell.motivo = MOT[(k + 1) % 4];
          cell.probabilidad = PR[(k + 2) % 5];
          k++;
        }
        if (kind === 'c') {
          cell.ventaLS = Math.round(cat * 0.02 * 10) / 10;
          cell.estadoManual = 'competencia';
          cell.motivo = 'competencia';
        }
        if (kind === 'x') {
          cell.ventaCat = '';
          cell.estadoManual = 'blanco';
          cell.motivo = '';
        }
        ds.blancos[acc][`${u}__${slug(r)}`] = cell;
      });
    });
  });

  type OppSeed = [UnidadNegocioId, string, string, number, ProbabilidadId, number, boolean?, ('ganada' | 'perdida')?];
  const OPPS: Record<string, OppSeed[]> = {
    'Droguería Nena': [
      ['otc', 'Occidente', 'Codificar línea OTC en Occidente', 18, 'alta', 1],
      ['ap', 'Oriente', 'Piloto Atención Primaria en 10 sucursales de Oriente', 13, 'media', 2],
      ['gen', 'Centro', 'Presentar análisis de rotación de genéricos', 25, 'alta', 0],
    ],
    Cobeca: [
      ['otc', 'Oriente', 'Plan de surtido OTC para Oriente', 20, 'media', 1],
      ['gen', 'Occidente', 'Ampliar genéricos en Occidente', 22, 'baja', 2],
    ],
    Farmatodo: [
      ['otc', 'Centro', 'Plan de surtido OTC con Gerencia de categoría', 15, 'alta', 1],
      ['ap', 'Andes', 'Piloto Atención Primaria en Andes', 9, 'media', 4, true],
      ['gen', 'Oriente', 'Negociar espacio de genéricos en Oriente', 30, 'media', 0],
    ],
    'Droguería Vital': [
      ['ap', 'Oriente', 'Recuperar Atención Primaria en Oriente', 12, 'alta', 0],
      ['otc', 'Andes', 'Codificar OTC en Andes', 10, 'media', 1],
      ['gen', 'Gran Caracas', 'Genéricos en Gran Caracas', 16, 'media', 2],
      ['otc', 'Centro', 'Exhibición OTC temporada', 8, 'alta', 0, false, 'ganada'],
    ],
  };

  Object.entries(OPPS).forEach(([acc, list]) => {
    list.forEach(([u, r, tit, d, pr, ci, venc, est], i) => {
      const off = venc ? -9 : 6 + i * 5;
      ds.opps[acc][`op${i}`] = {
        titulo: tit,
        celda: `${u}__${slug(r)}`,
        tamano: Math.round(d * 12 * (FACT[acc] || 1)),
        probabilidad: pr,
        paso:
          tit.startsWith('Presentar') || tit.startsWith('Plan')
            ? 'Reunión con Gerencia de categoría'
            : 'Enviar propuesta y agendar reunión',
        contacto: cid(acc, ci),
        resp: (K.find((x) => x.tit === acc) || K[0]).id,
        fecha: addDays(t, off),
        estado: est || 'abierta',
        creadoPor: 'ex-ger',
        creadoEn: `${months[1]}-15T12:00:00Z`,
        actualizadoEn: `${months[1]}-15T12:00:00Z`,
      };
    });
  });

  // Fixed bug from original HTML: accDocs keyed consistently by account name
  (
    [
      ['Droguería Nena', -40],
      ['Cobeca', -60],
      ['Farmatodo', -100],
      ['Droguería Vital', -32],
    ] as Array<[string, number]>
  ).forEach(([acc, d]) => {
    ds.accDocs[acc] = {
      cuenta: acc,
      regiones: [...REGIONES_DEF],
      ultimaRevision: { fecha: addDays(t, d), por: 'ex-ger' },
    };
  });

  const APR: Partial<Record<ActivityTypeId, string>> = {
    visita_titular: 'La cadena prioriza bajar días de inventario este trimestre.',
    visita_respaldo: 'El comprador pide pedidos más frecuentes y pequeños.',
    contacto: 'Categoría evaluará espacio adicional para OTC si sube la rotación.',
    negociacion: 'Piden 5 días más de crédito a cambio de exhibición.',
    qbr: 'Acordamos plan conjunto de rotación para el próximo trimestre.',
  };

  const OBJ: Partial<Record<ActivityTypeId, string>> = {
    visita_titular: 'Revisar rotación y quiebres por sucursal',
    visita_respaldo: 'Visita de respaldo: seguimiento del plan de la cuenta',
    contacto: 'Presentar propuesta de valor por categoría',
    plan: 'Actualizar oportunidades y mapa de relaciones',
    review: 'Account review interno de la célula',
    qbr: 'QBR: resultados y plan conjunto del trimestre',
    celula: 'Reunión quincenal de célula',
  };

  K.forEach((k) => {
    ds.kams[k.id] = { titular: k.tit, respaldada: k.res, alta: new Date().toISOString() };
    ds.acts[k.id] = {};
    ds.reqs[k.id] = {};
    ds.aus[k.id] = {};
    ds.cmp[k.id] = {};

    months.forEach((m, j) => {
      const fails = (key: 'plan' | 'review') => (k.fail[key] || []).includes(j);
      const nCont = k.meet[j];
      const plan: Array<[number, ActivityTypeId, number?]> = [
        [3, 'visita_titular'],
        [6, 'celula'],
        [8, 'visita_respaldo'],
        [15, 'visita_titular'],
        [20, 'celula'],
        [22, 'visita_titular'],
        [26, 'plan'],
      ];
      if (j === 2 && k.id !== 'ex-cobeca') plan.push([23, 'visita_respaldo']);
      [5, 10, 12, 17, 24].slice(0, nCont).forEach((d, i) => plan.push([d, 'contacto', i]));

      plan.forEach(([d, tipo, cont], i) => {
        const fecha = workday(m, d);
        const id = `${k.id.slice(3)}${m.replace('-', '')}${pad(d)}${tipo.slice(0, 3)}${i}`;
        const failed =
          (tipo === 'visita_respaldo' && k.coVis[j] === 0) ||
          (tipo === 'plan' && fails('plan')) ||
          ((tipo === 'review' || tipo === 'qbr') && fails('review'));
        const hecha = fecha < t && !failed;
        const cuenta = tipo === 'visita_respaldo' ? k.res : k.tit;
        const hora = tipo === 'review' || tipo === 'celula' ? '16:00' : '09:00';

        let cons: string[] = [];
        if (tipo === 'contacto' && cont != null) cons = [cid(k.tit, cont)];
        if (tipo === 'visita_titular') cons = [cid(k.tit, 0)];
        if (tipo === 'visita_respaldo') cons = [cid(k.res, 5), cid(k.res, 6)].slice(0, Math.max(1, k.coVis[j]));
        const conTxt = cons.map((c) => REG[Number(c.split('-c').pop())].cargo).join(', ');

        const base = { fecha, hora, mes: m, tipo, cuenta, objetivo: OBJ[tipo] || '', contacto: conTxt };
        let extra: Record<string, unknown> = {};
        if (hecha) {
          const late = tipo === 'visita_respaldo' && (k.tarde || []).includes(j);
          let hEn = addDays(fecha, late ? 9 : 1);
          if (hEn > t) hEn = t;
          const virt = tipo === 'visita_respaldo' && (k.virtual || []).includes(j);
          extra = CON_CONTACTO.includes(tipo)
            ? {
                hecha: true,
                hechaEn: `${hEn}T18:00:00Z`,
                modalidad: virt ? 'virtual' : 'presencial',
                contactos: cons,
                aprendizaje: APR[tipo] || 'Avance según lo previsto.',
                resultado: APR[tipo] || '',
                proximo: 'Enviar propuesta y agendar seguimiento',
                proximoFecha: addDays(fecha, 10),
              }
            : {
                hecha: true,
                hechaEn: `${hEn}T18:00:00Z`,
                resultado: 'Realizada según lo previsto.',
              };
        }

        ds.acts[k.id][id] = {
          creado: `${m}-01T08:00:00Z`,
          ...base,
          ...extra,
        };

        const approved = j < 2 || k.id !== 'ex-vital';
        if (approved) {
          ds.ofi[id] = {
            kam: k.id,
            fechaOriginal: fecha,
            horaOriginal: hora,
            movida: false,
            historial: [],
            aprobadoPor: 'ex-ger',
            aprobadoEn: `${m}-01T12:00:00Z`,
            ...base,
          };
        }
      });
    });
  });

  // Sesiones de gobierno convocadas por el gerente
  months.forEach((m, j) => {
    CUENTAS_PRINCIPALES.forEach((acc) => {
      const tit = K.find((x) => x.tit === acc)!;
      const co = K.find((x) => x.res === acc)!;

      const mk = (tipo: SesionTipo, d: number, skipActa = false, customAgenda?: string) => {
        const fecha = workday(m, d);
        const id = `ses-${slug(acc)}-${m}-${tipo}${d}`;
        const minTxt = `1. Avance del plan de ${acc}: venta del mes y oportunidades priorizadas.\n2. Semáforo de riesgo: ${
          acc === 'Farmatodo'
            ? 'rojo por cambio de comprador y fill rate bajo en OTC.'
            : 'verde, sin alertas.'
        }\n3. Compromisos internos con Trade y Logística.\n4. Próximos pasos y responsables (ver acuerdos).`;

        const sesRecord: CoKamDataset['ses'][string] = {
          tipo,
          cuenta: acc,
          fecha,
          hora: tipo === 'qbr' ? '10:00' : '16:00',
          mes: m,
          convocados: [tit.id, co.id],
          agenda: customAgenda || AGENDA_DEF[tipo],
          estado: 'convocada',
          creadoPor: 'ex-ger',
          creadoEn: `${m}-01T09:00:00Z`,
        };

        if (fecha < t && !skipActa) {
          const asis: Record<string, 'presente' | 'tarde' | 'justificada' | 'ausente'> = {
            [tit.id]: 'presente',
            [co.id]: 'presente',
          };
          if (j === 1 && acc === 'Droguería Vital') asis[co.id] = 'ausente';
          if (j === 0 && acc === 'Droguería Nena') asis[co.id] = 'tarde';
          if (j === 0 && acc === 'Farmatodo') {
            asis[co.id] = 'justificada';
            ds.aus[co.id][id] = { motivo: 'Cita médica programada', en: `${fecha}T08:00:00Z` };
          }
          const venceCo = j === 1 && acc === 'Farmatodo';
          sesRecord.estado = 'realizada';
          sesRecord.asistencia = asis;
          const fileContent = `MINUTA · Account review ${acc} · ${fecha}\n\n${minTxt}\n`;
          sesRecord.acta = {
            resumen: `Se revisó el avance del plan, las oportunidades priorizadas y el semáforo de riesgo de ${acc}.`,
            minuta: minTxt,
            adjuntos:
              j === 1
                ? [
                    {
                      id: `local-${id}`,
                      nombre: `Minuta_review_${slug(acc)}_${m}.txt`,
                      tipo: 'text/plain',
                      size: fileContent.length,
                      por: 'ex-ger',
                      en: `${fecha}T19:00:00Z`,
                      textContent: fileContent,
                    },
                  ]
                : [],
            registradoPor: 'ex-ger',
            registradoEn: `${fecha}T19:00:00Z`,
            acuerdos: [
              {
                texto: 'Actualizar oportunidades priorizadas en el plan',
                resp: tit.id,
                fecha: addDays(fecha, 10),
                hecho: addDays(fecha, 10) < t,
              },
              {
                texto: 'Agendar reunión con Dirección comercial',
                resp: co.id,
                fecha: addDays(fecha, 14),
                hecho: addDays(fecha, 14) < t && !venceCo,
              },
            ],
          };
        }
        ds.ses[id] = sesRecord;
      };

      mk('review', 25);
      if (j === 2) mk('qbr', 27);
      if (j === 2 && acc === 'Farmatodo') {
        mk('review', 9, true, 'Revisión de riesgo: cambio de comprador anunciado');
      }
    });
  });

  // Actividades fuera del plan (no programadas)
  (
    [
      ['ex-nena', 1, 18, 1, 'llamada'],
      ['ex-farma', 0, 19, 2, 'presencial'],
      ['ex-farma', 1, 21, 3, 'virtual'],
    ] as Array<[string, number, number, number, 'llamada' | 'presencial' | 'virtual']>
  ).forEach(([kid, j, d, ci, mod]) => {
    const k = K.find((x) => x.id === kid)!;
    const m = months[j];
    const fecha = workday(m, d);
    if (fecha >= t) return;
    const id = `np${kid.slice(3)}${m.replace('-', '')}${d}`;
    ds.acts[kid][id] = {
      fecha,
      hora: '',
      mes: m,
      tipo: 'contacto',
      cuenta: k.tit,
      objetivo: 'Seguimiento no previsto',
      contacto: REG[ci].cargo,
      noProgramada: true,
      hecha: true,
      hechaEn: `${fecha}T19:00:00Z`,
      modalidad: mod,
      contactos: [cid(k.tit, ci)],
      aprendizaje: 'El cliente adelantó una necesidad de reposición.',
      resultado: 'El cliente adelantó una necesidad de reposición.',
      proximo: 'Confirmar pedido',
      proximoFecha: addDays(fecha, 3),
      creado: `${fecha}T19:00:00Z`,
    };
  });

  // Cambio aprobado (Farmatodo, mes anterior)
  const pm = months[1];
  const mvId = Object.keys(ds.ofi).find((id) => id.startsWith(`farma${pm.replace('-', '')}15`));
  if (mvId) {
    const o = ds.ofi[mvId];
    const de = prevWorkday(o.fecha);
    o.fechaOriginal = de;
    o.movida = true;
    o.historial = [
      {
        de,
        deHora: '09:00',
        a: o.fecha,
        aHora: '09:00',
        motivo: 'El comprador movió la reunión',
        req: 'rq-farma1',
        por: 'ex-ger',
        en: `${pm}-10T12:00:00Z`,
      },
    ];
    ds.reqs['ex-farma']['rq-farma1'] = {
      act: mvId,
      de,
      deHora: '09:00',
      a: o.fecha,
      aHora: '09:00',
      motivo: 'El comprador movió la reunión',
      creado: `${pm}-10T10:00:00Z`,
    };
    ds.dec['rq-farma1'] = {
      estado: 'aprobada',
      comentario: 'Ok, mantener la visita en la misma semana.',
      kam: 'ex-farma',
      act: mvId,
      por: 'ex-ger',
      en: `${pm}-10T12:00:00Z`,
    };
  }

  // Solicitud rechazada (Vital, mes anterior)
  const rjId = Object.keys(ds.acts['ex-vital']).find((id) => id.startsWith(`vital${pm.replace('-', '')}26`));
  if (rjId) {
    const a = ds.acts['ex-vital'][rjId];
    ds.reqs['ex-vital']['rq-vital1'] = {
      act: rjId,
      de: a.fecha,
      deHora: a.hora,
      a: workday(pm, 28),
      aHora: a.hora,
      motivo: 'Choque con inventario',
      creado: `${pm}-20T10:00:00Z`,
    };
    ds.dec['rq-vital1'] = {
      estado: 'rechazada',
      comentario: 'La actualización del plan no se mueve fuera de fecha de cierre.',
      kam: 'ex-vital',
      act: rjId,
      por: 'ex-ger',
      en: `${pm}-20T15:00:00Z`,
    };
  }

  // Solicitud pendiente (Cobeca, mes actual)
  const futId = Object.entries(ds.acts['ex-cobeca'])
    .filter(([, a]) => a.mes === cur && a.fecha >= t && a.tipo === 'visita_titular')
    .sort(([, a], [, b]) => a.fecha.localeCompare(b.fecha))[0]?.[0];
  if (futId) {
    const a = ds.acts['ex-cobeca'][futId];
    const nd = Math.min(Number(a.fecha.slice(8)) + 2, daysInMonth(cur));
    ds.reqs['ex-cobeca']['rq-cob1'] = {
      act: futId,
      de: a.fecha,
      deHora: a.hora,
      a: workday(cur, nd),
      aHora: '10:00',
      motivo: 'El comprador pidió pasar la reunión dos días',
      creado: new Date().toISOString(),
    };
  }

  // Ventas por cuenta y UN
  const dayFrac = Math.min(1, Math.max(0.15, Number(t.slice(8)) / daysInMonth(cur)));
  const V = [
    { acc: 'Droguería Nena', meta: [420, 440, 460], real: [400, 450, Math.round(460 * dayFrac * 1.1)], calle: [43, 44, 44], fill: [98, 98, 97] },
    { acc: 'Cobeca', meta: [400, 420, 440], real: [387, 427, Math.round(440 * dayFrac * 0.98)], calle: [47, 48, 46], fill: [97, 98, 98] },
    { acc: 'Farmatodo', meta: [700, 730, 760], real: [720, 690, Math.round(760 * dayFrac * 0.84)], calle: [50, 52, 55], fill: [95, 92, 91] },
    { acc: 'Droguería Vital', meta: [400, 420, 440], real: [391, 380, Math.round(440 * dayFrac * 0.97)], calle: [46, 47, 47], fill: [97, 96, 97] },
  ];
  const SPLIT: Array<[UnidadNegocioId, number, number]> = [
    ['ap', 0.45, 1.02],
    ['otc', 0.3, 0.97],
    ['gen', 0.25, 0.99],
  ];
  V.forEach((v) => {
    months.forEach((m, j) => {
      const un: Partial<Record<UnidadNegocioId, { meta: number; real: number }>> = {};
      let accM = 0;
      let accR = 0;
      SPLIT.forEach(([k, sh, f], i) => {
        const me = i < 2 ? Math.round(v.meta[j] * sh) : v.meta[j] - accM;
        let re = i < 2 ? Math.round(v.real[j] * sh * f) : v.real[j] - accR;
        if (re < 0) re = 0;
        accM += me;
        accR += re;
        un[k] = { meta: me, real: re };
      });
      ds.ventas[`${m}_${slug(v.acc)}`] = {
        cuenta: v.acc,
        mes: m,
        un,
        meta: v.meta[j],
        real: v.real[j],
        diasCredito: 45,
        diasCalle: v.calle[j],
        fillMeta: 97,
        fillReal: v.fill[j],
        por: 'ex-ger',
        en: new Date().toISOString(),
      };
    });
  });

  return ds;
}
