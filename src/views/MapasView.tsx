import React from 'react';
import { ArrowRight } from 'lucide-react';
import { SectionCard, StatusText } from '../components/ui/Primitives';

const SAMPLE_NODES = [
  { id: 'dir', n: 'Dirección comercial', rol: 'Aprueba', att: 'neutral', inf: 'alta', act: false, x: 360, y: 60 },
  { id: 'cat', n: 'Gerencia de categoría', rol: 'Decide surtido', att: 'aliado', inf: 'alta', act: true, x: 110, y: 190 },
  { id: 'trade', n: 'Trade marketing', rol: 'Espacios y promos', att: 'promotor', inf: 'media', act: true, x: 280, y: 190 },
  { id: 'ops', n: 'Operaciones y logística', rol: 'Evalúa servicio', att: 'neutral', inf: 'baja', act: true, x: 450, y: 190 },
  { id: 'fin', n: 'Finanzas', rol: 'Condiciones de pago', att: 'detractor', inf: 'alta', act: false, x: 620, y: 190 },
  { id: 'comp', n: 'Comprador', rol: 'Coach · pedidos', att: 'promotor', inf: 'media', act: true, x: 110, y: 330 },
  { id: 'zona', n: 'Gerencia de zona', rol: 'Usa · sucursales', att: 'aliado', inf: 'baja', act: true, x: 450, y: 330 },
] as const;

const INF_R = { alta: 28, media: 21, baja: 16 };
const ATT_C = { promotor: '#15803d', aliado: '#4d9b72', neutral: '#64748b', detractor: '#be123c' };

const OPS_EXAMPLE = [
  { id: 'O1', t: 'OTC Occidente', size: 180, p: 0.6 },
  { id: 'O2', t: 'Genéricos Centro', size: 140, p: 0.45 },
  { id: 'O3', t: 'Atención Primaria Oriente', size: 120, p: 0.7 },
  { id: 'O4', t: 'Genéricos Occidente', size: 90, p: 0.3 },
  { id: 'O5', t: 'OTC Oriente', size: 60, p: 0.5 },
].map((o) => ({ ...o, w: o.size * o.p }));

const RHYTHM_ROWS = [
  { n: 'Reunión de célula', s: 'KAM + Co-KAM · quincenal', w: [1, 3, 5, 7, 9, 11, 13], c: 'bg-brand-600' },
  { n: 'Visita a cuenta respaldada', s: 'Presencia · ≥1 al mes', w: [2, 7, 11], c: 'bg-emerald-600' },
  { n: 'Inspección del líder', s: 'Hoja o CRM · mensual', w: [4, 8, 13], c: 'bg-brand-600' },
  { n: 'Account review', s: 'Comité interno · mensual', w: [4, 9, 12], c: 'bg-brand-600' },
  { n: 'QBR con el cliente', s: 'Trimestral', w: [12], c: 'bg-amber-600' },
];

export const MapasView: React.FC = () => {
  const byId = Object.fromEntries(SAMPLE_NODES.map((p) => [p.id, p]));
  const reports: Array<[string, string]> = [
    ['dir', 'cat'],
    ['dir', 'trade'],
    ['dir', 'ops'],
    ['dir', 'fin'],
    ['cat', 'comp'],
    ['ops', 'zona'],
  ];

  const top3 = new Set(
    [...OPS_EXAMPLE]
      .sort((a, b) => b.w - a.w)
      .slice(0, 3)
      .map((o) => o.id),
  );
  const totalSize = OPS_EXAMPLE.reduce((s, o) => s + o.size, 0);
  const priSize = OPS_EXAMPLE.filter((o) => top3.has(o.id)).reduce((s, o) => s + o.size, 0);
  const pondSize = OPS_EXAMPLE.filter((o) => top3.has(o.id)).reduce((s, o) => s + o.w, 0);

  return (
    <div className="space-y-10 max-w-6xl">
      {/* Intro */}
      <div className="space-y-3">
        <div className="text-xs text-slate-500 dark:text-slate-400">
          La Santé Labs · Modelo Co-KAM · Ejemplos ilustrativos (no datos reales)
        </div>
        <h2 className="font-display text-2xl sm:text-3xl font-semibold text-slate-900 dark:text-slate-50">
          Mapas de cuenta: cómo se ve cada pieza del modelo
        </h2>
        <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 max-w-3xl leading-relaxed">
          Los cinco indicadores del Co-KAM se apoyan en cuatro herramientas del Mapa de Competencias y una rutina de
          gobierno. Esta guía ilustra cada pieza con un ejemplo visual y una regla objetiva de medición.
        </p>
      </div>

      {/* Index Chain */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        {[
          ['#g-relacionamiento', 'Bloque 1 · Comp. 3', 'Mapa de Relacionamiento', 'Contactos activos'],
          ['#g-estrategico', 'Bloque 1 · Comp. 2', 'Mapa Estratégico', 'Plan y mapa'],
          ['#g-espacios', 'Bloque 2 · Comp. 4', 'Espacios Blancos', 'Plan y Meta combinada'],
          ['#g-plan', 'Bloque 4 · Comp. 1', 'Plan de Cuenta Interno', 'Plan y mapa'],
          ['#g-gobierno', 'Comp. 9, 10, 11', 'Rutina de gobierno', 'Presencia · Reviews'],
        ].map(([href, k, title, ind]) => (
          <a
            key={href}
            href={href}
            className="bg-white dark:bg-[#11191E] border border-slate-200 dark:border-slate-800 hover:border-brand-500 rounded-lg p-3.5 flex flex-col gap-1 transition-colors"
          >
            <span className="font-mono text-[11px] text-brand-600 dark:text-brand-200">{k}</span>
            <span className="font-semibold text-sm text-slate-900 dark:text-slate-100">{title}</span>
            <span className="text-xs text-slate-500 mt-auto pt-1">{ind}</span>
          </a>
        ))}
      </div>

      {/* 1. Relacionamiento */}
      <div id="g-relacionamiento" className="scroll-mt-20 space-y-4">
        <div className="border-t border-slate-300 dark:border-slate-700 pt-4 space-y-1">
          <div className="text-xs text-brand-600 dark:text-brand-200 font-medium">Indicador: Contactos activos (≥5)</div>
          <h3 className="font-display text-xl font-semibold">1. Mapa de Relacionamiento e Influencia</h3>
          <p className="text-sm text-slate-600 dark:text-slate-400 max-w-3xl">
            Salir del comprador único. Muestra a cada persona con su papel de compra, su actitud hacia La Santé y si hubo contacto en el mes.
          </p>
        </div>

        <SectionCard title="Organigrama de influencia (ejemplo ilustrativo)">
          <div className="overflow-x-auto thin-scroll">
            <svg viewBox="0 0 720 410" className="w-full min-w-[600px] h-auto block" role="img" aria-label="Organigrama de influencia de ejemplo">
              <text x={8} y={20} className="fill-slate-400 text-[11px]">Por encima del comprador</text>
              <line x1={8} x2={712} y1={122} y2={122} stroke="currentColor" strokeOpacity={0.14} strokeDasharray="3 4" />
              {reports.map(([a, b]) => {
                const A = byId[a];
                const B = byId[b];
                const midY = (A.y + B.y) / 2;
                return (
                  <path
                    key={`${a}-${b}`}
                    d={`M${A.x},${A.y + INF_R[A.inf]} V${midY} H${B.x} V${B.y - INF_R[B.inf]}`}
                    fill="none"
                    stroke="currentColor"
                    strokeOpacity={0.2}
                    strokeWidth={1.5}
                  />
                );
              })}
              {SAMPLE_NODES.map((p) => {
                const r = INF_R[p.inf];
                return (
                  <g key={p.id}>
                    <circle
                      cx={p.x}
                      cy={p.y}
                      r={r}
                      fill={ATT_C[p.att]}
                      fillOpacity={0.9}
                      stroke="currentColor"
                      strokeWidth={p.act ? 1.8 : 1.3}
                      strokeDasharray={p.act ? undefined : '4 3'}
                    />
                    <text x={p.x} y={p.y + r + 15} textAnchor="middle" className="fill-slate-900 dark:fill-slate-100 text-[12px] font-semibold">
                      {p.n}
                    </text>
                    <text x={p.x} y={p.y + r + 29} textAnchor="middle" className="fill-slate-500 text-[10.5px]">
                      {p.rol}
                      {p.act ? '' : ' · sin contacto'}
                    </text>
                  </g>
                );
              })}
              <rect x={555} y={300} width={155} height={68} rx={8} className="fill-brand-50 dark:fill-brand-900/40" />
              <text x={568} y={322} className="fill-slate-500 dark:fill-slate-300 text-[11px]">Contactos activos</text>
              <text x={568} y={350} className="fill-brand-700 dark:fill-brand-100 text-[22px] font-semibold font-display">5 de 7</text>
              <text x={645} y={350} className="fill-emerald-700 dark:fill-emerald-400 text-[12px] font-semibold">Cumple</text>
            </svg>
          </div>
        </SectionCard>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <SectionCard title="Matriz influencia vs. actitud">
            <div className="grid grid-cols-2 gap-2.5 text-xs">
              <div className="rounded-lg border border-rose-300 dark:border-rose-800 p-3 space-y-1 bg-rose-50/40 dark:bg-rose-950/20">
                <div className="font-semibold text-rose-800 dark:text-rose-300">Convertir · prioridad</div>
                <p className="text-slate-600 dark:text-slate-400">Alta influencia, neutral o en contra: Dirección comercial, Finanzas.</p>
              </div>
              <div className="rounded-lg border border-slate-200 dark:border-slate-800 p-3 space-y-1">
                <div className="font-semibold text-slate-900 dark:text-slate-100">Apalancar</div>
                <p className="text-slate-600 dark:text-slate-400">Alta influencia y a favor: Gerencia de categoría (llevar al QBR).</p>
              </div>
              <div className="rounded-lg border border-slate-200 dark:border-slate-800 p-3 space-y-1">
                <div className="font-semibold text-slate-900 dark:text-slate-100">Monitorear</div>
                <p className="text-slate-600 dark:text-slate-400">Baja influencia, neutral: Operaciones y logística.</p>
              </div>
              <div className="rounded-lg border border-slate-200 dark:border-slate-800 p-3 space-y-1">
                <div className="font-semibold text-slate-900 dark:text-slate-100">Mantener como coach</div>
                <p className="text-slate-600 dark:text-slate-400">A favor con información interna: Comprador, Trade, Zona.</p>
              </div>
            </div>
          </SectionCard>

          <SectionCard title="Regla objetiva de verificación">
            <ul className="space-y-2 text-xs text-slate-600 dark:text-slate-300">
              <li><strong className="text-slate-900 dark:text-slate-100">Ficha completa:</strong> cargo, área, papel, actitud e influencia registrados.</li>
              <li><strong className="text-slate-900 dark:text-slate-100">Vigencia:</strong> ≥5 personas con interacción real en los últimos 30 días.</li>
              <li><strong className="text-slate-900 dark:text-slate-100">Cobertura:</strong> al menos 3 áreas distintas (no solo Compras).</li>
              <li><strong className="text-slate-900 dark:text-slate-100">Nivel directivo:</strong> al menos una reunión en el trimestre por encima del comprador.</li>
            </ul>
          </SectionCard>
        </div>
      </div>

      {/* 2. Estratégico */}
      <div id="g-estrategico" className="scroll-mt-20 space-y-4">
        <div className="border-t border-slate-300 dark:border-slate-700 pt-4 space-y-1">
          <div className="text-xs text-brand-600 dark:text-brand-200 font-medium">Alimenta: Plan y mapa · QBR</div>
          <h3 className="font-display text-xl font-semibold">2. Mapa Estratégico</h3>
          <p className="text-sm text-slate-600 dark:text-slate-400 max-w-3xl">
            Entender cómo gana dinero la cuenta y conectar la propuesta de La Santé con los KPI con que evalúan al comprador.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <SectionCard title="Tres prioridades del año de la cuenta">
            <ol className="space-y-3 text-sm">
              <li className="flex gap-3">
                <span className="font-display text-lg font-semibold text-brand-600">01</span>
                <span><strong>Subir el margen por categoría</strong> <span className="text-xs text-slate-500">· Dirección comercial</span></span>
              </li>
              <li className="flex gap-3">
                <span className="font-display text-lg font-semibold text-brand-600">02</span>
                <span><strong>Bajar días de inventario</strong> <span className="text-xs text-slate-500">· Finanzas</span></span>
              </li>
              <li className="flex gap-3">
                <span className="font-display text-lg font-semibold text-brand-600">03</span>
                <span><strong>Crecer en sucursales del interior</strong> <span className="text-xs text-slate-500">· Operaciones</span></span>
              </li>
            </ol>
          </SectionCard>

          <SectionCard title="KPI del cliente → palanca La Santé">
            <div className="space-y-2.5 text-xs">
              {[
                ['Margen (Categoría)', 'Mezcla con mayor OTC y genéricos de mejor margen por metro de góndola'],
                ['Rotación (Categoría)', 'Drenaje de prescripción con Promoción Médica en zona de sucursal'],
                ['Días inventario (Finanzas)', 'Pedidos más frecuentes ajustados a rotación real'],
                ['Fill rate (Operaciones)', 'Compromiso de servicio y alerta temprana de quiebres'],
              ].map(([kpi, lever]) => (
                <div key={kpi} className="grid grid-cols-[9rem_1rem_1fr] items-center gap-2">
                  <div className="font-semibold text-slate-800 dark:text-slate-200">{kpi}</div>
                  <ArrowRight className="w-3.5 h-3.5 text-brand-600" />
                  <div className="text-slate-600 dark:text-slate-300">{lever}</div>
                </div>
              ))}
            </div>
          </SectionCard>
        </div>
      </div>

      {/* 3. Espacios Blancos */}
      <div id="g-espacios" className="scroll-mt-20 space-y-4">
        <div className="border-t border-slate-300 dark:border-slate-700 pt-4 space-y-1">
          <div className="text-xs text-brand-600 dark:text-brand-200 font-medium">Alimenta: Plan y mapa · Meta combinada</div>
          <h3 className="font-display text-xl font-semibold">3. Mapa de Espacios Blancos</h3>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <SectionCard title="Del mapa a la meta combinada">
            <div className="space-y-3">
              {[
                ['Potencial de los blancos', totalSize, 'bg-brand-600'],
                ['3 oportunidades priorizadas', priSize, 'bg-emerald-600/80'],
                ['Valor ponderado por probabilidad', pondSize, 'bg-emerald-700'],
              ].map(([lbl, v, bg]) => (
                <div key={String(lbl)} className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="text-slate-600 dark:text-slate-300">{lbl}</span>
                    <span className="font-mono font-semibold">{Math.round(Number(v))} mil $</span>
                  </div>
                  <div className="h-5 rounded bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    <div
                      style={{ width: `${Math.max(25, (Number(v) / totalSize) * 100)}%` }}
                      className={`h-full rounded ${bg}`}
                    />
                  </div>
                </div>
              ))}
            </div>
          </SectionCard>

          <SectionCard title="Oportunidades priorizadas con próximo paso">
            <div className="space-y-2.5 text-xs">
              {[
                ['O1 OTC Occidente', 'Presentar plan de surtido', '15 dic', 'ok', 'Vigente'],
                ['O3 AP Oriente', 'Piloto en 10 sucursales', '30 nov', 'bad', 'Vencida'],
                ['O2 Genéricos Centro', 'Enviar análisis de rotación', '10 dic', 'ok', 'Vigente'],
              ].map(([op, paso, f, tone, st]) => (
                <div key={op} className="flex items-center justify-between gap-2 pb-2 border-b border-slate-100 dark:border-slate-800 last:border-0">
                  <div>
                    <div className="font-semibold text-slate-900 dark:text-slate-100">{op}</div>
                    <div className="text-slate-500">{paso} · {f}</div>
                  </div>
                  <StatusText tone={tone as 'ok' | 'bad'} label={st} />
                </div>
              ))}
            </div>
          </SectionCard>
        </div>
      </div>

      {/* 4. Plan de cuenta */}
      <div id="g-plan" className="scroll-mt-20 space-y-4">
        <div className="border-t border-slate-300 dark:border-slate-700 pt-4 space-y-1">
          <div className="text-xs text-brand-600 dark:text-brand-200 font-medium">Indicador: Plan y mapa actualizados</div>
          <h3 className="font-display text-xl font-semibold">4. Plan de Cuenta Interno en una lámina</h3>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {[
            ['Objetivo anual', 'Plan', ['Crecer venta con margen', 'Abrir OTC en Occidente']],
            ['Prioridades cliente', 'Mapa Estratégico', ['Margen por categoría', 'Menos días inventario']],
            ['Red de relaciones', 'Relacionamiento', ['5 activos de 7 mapeados', 'Brecha: Dirección comercial']],
            ['Espacios blancos', 'Espacios Blancos', ['O1 OTC Occidente', 'O3 AP Oriente', 'O2 Genéricos Centro']],
            ['Propuesta de valor', 'Competencia 6', ['Rotación y margen por góndola', 'Drenaje con Promoción Médica']],
            ['Riesgos clave', 'Competencia 12', ['Cambio de comprador anunciado', 'Competencia en OTC Andes']],
            ['Compromisos internos', 'Competencia 9', ['Trade: material piloto', 'Logística: fill rate semanal']],
            ['Próximos 30 días', 'Plan', ['Reunión Dirección comercial', 'Preparar QBR trimestral']],
          ].map(([t, src, items]) => (
            <div key={String(t)} className="bg-white dark:bg-[#11191E] border border-slate-200 dark:border-slate-800 rounded-lg p-3.5 space-y-2">
              <div className="flex items-baseline justify-between gap-2">
                <h4 className="text-xs font-semibold text-slate-900 dark:text-slate-100">{t}</h4>
                <span className="font-mono text-[10px] text-amber-700 dark:text-amber-400">{src}</span>
              </div>
              <ul className="list-disc pl-4 space-y-1 text-xs text-slate-600 dark:text-slate-400">
                {(items as string[]).map((it) => (
                  <li key={it}>{it}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>

      {/* 5. Gobierno */}
      <div id="g-gobierno" className="scroll-mt-20 space-y-4">
        <div className="border-t border-slate-300 dark:border-slate-700 pt-4 space-y-1">
          <div className="text-xs text-brand-600 dark:text-brand-200 font-medium">Indicadores: Presencia · Reviews y QBR</div>
          <h3 className="font-display text-xl font-semibold">5. Rutina de gobierno del trimestre</h3>
        </div>

        <SectionCard title="Cadencia semanal del trimestre (13 semanas)">
          <div className="overflow-x-auto thin-scroll -mx-5 px-5">
            <table className="w-full min-w-[660px] border-separate border-spacing-1 text-xs">
              <thead>
                <tr>
                  <th className="w-52" />
                  <th colSpan={4} className="text-left pb-1 text-slate-700 dark:text-slate-200 border-b border-slate-200 dark:border-slate-800">Mes 1</th>
                  <th colSpan={5} className="text-left pb-1 text-slate-700 dark:text-slate-200 border-b border-slate-200 dark:border-slate-800">Mes 2</th>
                  <th colSpan={4} className="text-left pb-1 text-slate-700 dark:text-slate-200 border-b border-slate-200 dark:border-slate-800">Mes 3</th>
                </tr>
                <tr className="text-slate-400 font-mono text-[10px]">
                  <th />
                  {Array.from({ length: 13 }, (_, i) => (
                    <th key={i} className="py-1 text-center">S{i + 1}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {RHYTHM_ROWS.map((r) => (
                  <tr key={r.n}>
                    <td className="pr-3 py-1">
                      <div className="font-medium text-slate-900 dark:text-slate-100">{r.n}</div>
                      <div className="text-[11px] text-slate-500">{r.s}</div>
                    </td>
                    {Array.from({ length: 13 }, (_, i) => {
                      const active = r.w.includes(i + 1);
                      return (
                        <td
                          key={i}
                          className={`h-6 rounded-xs ${active ? r.c : 'bg-slate-100 dark:bg-slate-800/70'}`}
                          title={active ? `${r.n} · Semana ${i + 1}` : undefined}
                        />
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </SectionCard>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <SectionCard title="Account review interno · 45 min">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
              {[
                ['10′', 'Avance del plan y meta'],
                ['15′', 'Oportunidades vencidas'],
                ['10′', 'Semáforo de riesgo'],
                ['10′', 'Compromisos internos'],
              ].map(([min, desc]) => (
                <div key={desc} className="rounded-lg bg-brand-50 dark:bg-brand-900/30 p-2.5">
                  <div className="font-mono font-semibold text-brand-700 dark:text-brand-200">{min}</div>
                  <div className="text-slate-700 dark:text-slate-300 mt-0.5">{desc}</div>
                </div>
              ))}
            </div>
          </SectionCard>

          <SectionCard title="QBR con el cliente · 60 min">
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-xs">
              {[
                ['5′', 'Acuerdos'],
                ['15′', 'KPI cliente'],
                ['10′', 'Brechas'],
                ['15′', 'Prioridades'],
                ['15′', 'Plan conjunto'],
              ].map(([min, desc]) => (
                <div key={desc} className="rounded-lg bg-brand-50 dark:bg-brand-900/30 p-2.5">
                  <div className="font-mono font-semibold text-brand-700 dark:text-brand-200">{min}</div>
                  <div className="text-slate-700 dark:text-slate-300 mt-0.5">{desc}</div>
                </div>
              ))}
            </div>
          </SectionCard>
        </div>
      </div>
    </div>
  );
};
