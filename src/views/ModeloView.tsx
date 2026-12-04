import React from 'react';
import { SectionCard } from '../components/ui/Primitives';

export const ModeloView: React.FC = () => (
  <div className="space-y-6 max-w-6xl">
    <div className="space-y-1.5">
      <h2 className="font-display text-2xl font-semibold text-slate-900 dark:text-slate-50">
        Cómo funciona el modelo Co-KAM
      </h2>
      <p className="text-sm text-slate-600 dark:text-slate-400 max-w-3xl leading-relaxed">
        El Modelo de Cuentas Especiales define qué se mide y cuánto se paga. El Mapa de Competencias establece la
        capacidad detrás de cada indicador. Esta plataforma conecta ambos con la programación operativa diaria.
      </p>
    </div>

    <SectionCard title="Estructura de compensación del Co-KAM">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        {[
          ['Variable KAM', '100 %', 'Sus propios KPI como titular de cuenta', false],
          ['Bono Co-KAM', '+30 %', 'Adicional, con tope; liquidación trimestral', true],
          ['70 % del bono', 'KPI', 'Unidades, valor, cobranza y utilidad de la cuenta respaldada', false],
          ['30 % del bono', 'Gestión', '4 conductas × 25 %: presencia, contactos, plan y reviews/QBR', true],
        ].map(([k, v, desc, hi]) => (
          <div
            key={String(k)}
            className={`rounded-lg border p-4 space-y-1 ${
              hi
                ? 'border-brand-300 dark:border-brand-700 bg-brand-50/60 dark:bg-brand-900/25'
                : 'border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-900/40'
            }`}
          >
            <div className="text-xs text-slate-500 dark:text-slate-400">{k}</div>
            <div className="font-display text-2xl font-semibold text-slate-900 dark:text-slate-50 tabular-nums">{v}</div>
            <div className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">{desc}</div>
          </div>
        ))}
      </div>
    </SectionCard>

    <SectionCard title="Origen de cada indicador en la plataforma">
      <div className="overflow-x-auto thin-scroll -mx-5 px-5">
        <table className="w-full min-w-[760px] border-collapse text-sm">
          <thead>
            <tr className="border-b border-slate-200 dark:border-slate-800 text-left text-xs font-medium text-slate-500">
              <th className="py-2.5 pr-3">Indicador</th>
              <th className="py-2.5 px-2.5">Regla</th>
              <th className="py-2.5 px-2.5">Fuente en la web</th>
              <th className="py-2.5 px-2.5">Competencia</th>
              <th className="py-2.5 pl-2.5">Si falla, revisar (OMG)</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
            {[
              [
                'Presencia en cuenta',
                '≥1 visita efectiva al mes a la cuenta respaldada (presencial, con contacto del mapa, aprendizaje, próximo paso y registro ≤7 días)',
                'Visitas realizadas en Presencia y Programación',
                '11 Trabajo en célula · 10 Proceso y CRM',
                'Compromiso, proceso de ventas',
              ],
              [
                'Contactos activos',
                '≥5 contactos del mapa con interacción en 30 días, de ≥3 áreas y ≥2 con el propio Co-KAM',
                'Registro de contactos e interacciones en Contactos y NPS',
                '3 Mapeo de poder (crítica)',
                'Construcción de relaciones, no necesitar aprobación',
              ],
              [
                'Plan y mapa actualizados',
                'Actualización realizada en el mes (y matriz trimestral + ≥3 oportunidades vigentes en Espacios Blancos)',
                'Actividad de actualización + Espacios Blancos',
                '1 Planificación de cuenta · 10 CRM',
                'Gestión de cuentas, dominio del CRM',
              ],
              [
                'Reviews y QBR',
                '100 % de asistencia a sesiones convocadas en el trimestre (ausencia justificada no resta)',
                'Sesiones convocadas y actas en Reviews y QBR',
                '11 Célula · 9 Orquestación · 8 Credibilidad',
                'Compromiso, responsabilidad',
              ],
              [
                'Meta combinada',
                'Completo ≥100 % · Medio 90–99 % · <90 % = 0',
                'Ventas por UN, tesorería y logística en Meta combinada',
                '4 Espacio blanco · 6 Valor y margen',
                'Prospección, venta de valor, dinero, cierre',
              ],
            ].map(([ind, regla, src, comp, omg]) => (
              <tr key={ind}>
                <td className="py-3 pr-3 font-semibold text-slate-900 dark:text-slate-100 whitespace-nowrap">{ind}</td>
                <td className="py-3 px-2.5 text-slate-600 dark:text-slate-300 leading-relaxed">{regla}</td>
                <td className="py-3 px-2.5 text-slate-600 dark:text-slate-300">{src}</td>
                <td className="py-3 px-2.5 text-slate-600 dark:text-slate-300">{comp}</td>
                <td className="py-3 pl-2.5 text-slate-600 dark:text-slate-300">{omg}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </SectionCard>

    <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
      <SectionCard title="Reglas de gobierno de la programación">
        <ol className="list-decimal pl-5 space-y-2 text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
          <li>El KAM programa sus actividades del mes; ninguna pantalla permite eliminarlas.</li>
          <li>El gerente aprueba la programación de cada KAM y queda bloqueada en el registro oficial.</li>
          <li>Para mover una actividad, el KAM solicita cambio con nueva fecha y motivo; el gerente aprueba o rechaza con comentario.</li>
          <li>Cada actividad conserva su fecha original y el historial completo de cambios.</li>
          <li>Al marcarla como realizada con contactos y aprendizaje, alimenta automáticamente el tablero.</li>
        </ol>
      </SectionCard>

      <SectionCard title="Decisiones por confirmar antes del piloto">
        <ol className="list-decimal pl-5 space-y-2 text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
          <li><strong>Presencia:</strong> el Modelo cita "&gt;1 visita" y el Mapa "≥1 visita al mes". La plataforma usa ≥1.</li>
          <li><strong>Plan y mapa:</strong> revisar matriz trimestralmente y validar oportunidades vigentes cada mes.</li>
          <li><strong>Reviews y QBR:</strong> confirmar si la revisión interna y el QBR con cliente se miden en un único indicador.</li>
          <li><strong>Célula:</strong> unificar criterio entre dupla KAM y equipo multidisciplinario de soporte.</li>
          <li><strong>Regla de pago:</strong> una conducta paga su 25 % únicamente si se cumple los tres meses del trimestre.</li>
        </ol>
      </SectionCard>
    </div>
  </div>
);
