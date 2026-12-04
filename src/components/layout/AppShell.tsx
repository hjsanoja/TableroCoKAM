import React, { useState } from 'react';
import {
  BarChart3,
  BookOpen,
  CalendarDays,
  ClipboardCheck,
  Compass,
  Grid2x2,
  LayoutDashboard,
  MapPin,
  Menu,
  Moon,
  RotateCcw,
  Sun,
  Target,
  Users,
  X,
} from 'lucide-react';
import { useCoKam } from '../../context/CoKamContext';
import { EX_USERS, type TabId } from '../../types/cokam';
import { nameOf } from '../../utils/calculations';

interface NavGroup {
  label: string;
  items: Array<{ id: TabId; label: string; icon: React.FC<{ className?: string }> }>;
}

const NAV_GROUPS: NavGroup[] = [
  {
    label: 'Operación',
    items: [
      { id: 'tablero', label: 'Tablero', icon: LayoutDashboard },
      { id: 'programacion', label: 'Programación', icon: CalendarDays },
      { id: 'apego', label: 'Apego al plan', icon: ClipboardCheck },
    ],
  },
  {
    label: 'Indicadores Co-KAM',
    items: [
      { id: 'presencia', label: 'Presencia', icon: MapPin },
      { id: 'contactos', label: 'Contactos y NPS', icon: Users },
      { id: 'blancos', label: 'Espacios blancos', icon: Grid2x2 },
      { id: 'reviews', label: 'Reviews y QBR', icon: BarChart3 },
      { id: 'meta', label: 'Meta combinada', icon: Target },
    ],
  },
  {
    label: 'Referencia',
    items: [
      { id: 'mapas', label: 'Mapas de cuenta', icon: Compass },
      { id: 'modelo', label: 'Modelo Co-KAM', icon: BookOpen },
    ],
  },
];

const TAB_TITLES: Record<TabId, string> = {
  tablero: 'Tablero ejecutivo',
  programacion: 'Programación mensual',
  apego: 'Apego al plan',
  presencia: 'Presencia en cuenta',
  contactos: 'Contactos activos y NPS',
  blancos: 'Mapa de Espacios Blancos',
  reviews: 'Reviews y QBR',
  meta: 'Meta combinada',
  mapas: 'Guía de mapas de cuenta',
  modelo: 'Modelo Co-KAM',
};

export const AppShell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const {
    tab,
    setTab,
    userId,
    setUserId,
    isGerente,
    pendingCount,
    theme,
    toggleTheme,
    resetDemo,
    openDrawer,
    ds,
  } = useCoKam();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleNav = (id: TabId) => {
    setTab(id);
    setMobileOpen(false);
  };

  const renderPrimaryAction = () => {
    if (isGerente) {
      if (tab === 'reviews') {
        return (
          <button
            type="button"
            onClick={() => openDrawer({ type: 'convocar' })}
            className="px-3.5 py-2 text-xs font-medium rounded-lg bg-brand-600 hover:bg-brand-700 text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Convocar sesión
          </button>
        );
      }
      if (tab === 'tablero' || tab === 'meta') {
        return (
          <button
            type="button"
            onClick={() => openDrawer({ type: 'ventas' })}
            className="px-3.5 py-2 text-xs font-medium rounded-lg bg-brand-600 hover:bg-brand-700 text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Registrar ventas
          </button>
        );
      }
      if (pendingCount > 0 && tab !== 'programacion') {
        return (
          <button
            type="button"
            onClick={() => setTab('programacion')}
            className="px-3.5 py-2 text-xs font-medium rounded-lg bg-brand-600 hover:bg-brand-700 text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer tabular-nums"
          >
            Revisar {pendingCount} pendientes
          </button>
        );
      }
      return null;
    }

    const hasProf = Boolean(ds.kams[userId]);
    if (tab === 'programacion' || tab === 'tablero') {
      return (
        <button
          type="button"
          onClick={() => openDrawer(hasProf ? { type: 'programar' } : { type: 'perfil' })}
          className="px-3.5 py-2 text-xs font-medium rounded-lg bg-brand-600 hover:bg-brand-700 text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          Programar actividad
        </button>
      );
    }
    return null;
  };

  const sidebarContent = (
    <div className="flex flex-col h-full bg-white dark:bg-[#0F171C] border-r border-slate-200 dark:border-slate-800">
      {/* Brand */}
      <div className="px-5 h-14 flex items-center justify-between border-b border-slate-200 dark:border-slate-800 shrink-0">
        <button
          type="button"
          onClick={() => handleNav('tablero')}
          className="flex items-center gap-2.5 text-left cursor-pointer"
        >
          <span className="w-7 h-7 rounded-md bg-brand-600 text-white font-display font-bold text-xs grid place-items-center shrink-0">
            LS
          </span>
          <span className="font-display font-semibold text-sm tracking-tight text-slate-900 dark:text-slate-100 whitespace-nowrap">
            Centro Co-KAM
          </span>
        </button>
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          aria-label="Cerrar menú"
          className="lg:hidden w-9 h-9 grid place-items-center rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Navigation */}
      <nav aria-label="Navegación principal" className="flex-1 overflow-y-auto px-3 py-4 space-y-5 thin-scroll">
        {NAV_GROUPS.map((group) => (
          <div key={group.label} className="space-y-1">
            <div className="px-2.5 pb-1 text-[11px] font-medium text-slate-400 dark:text-slate-500">
              {group.label}
            </div>
            {group.items.map((item) => {
              const Icon = item.icon;
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNav(item.id)}
                  aria-current={active ? 'page' : undefined}
                  className={`w-full flex items-center justify-between gap-2.5 px-2.5 py-2 rounded-lg text-sm transition-colors cursor-pointer ${
                    active
                      ? 'bg-brand-50 dark:bg-brand-900/40 text-brand-700 dark:text-brand-100 font-semibold'
                      : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100/80 dark:hover:bg-slate-800/60 hover:text-slate-900 dark:hover:text-slate-100 font-medium'
                  }`}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <Icon className="w-4 h-4 shrink-0 opacity-85" />
                    <span className="truncate">{item.label}</span>
                  </span>
                  {item.id === 'programacion' && pendingCount > 0 && (
                    <span className="font-mono text-[11px] font-semibold text-amber-700 dark:text-amber-400 tabular-nums">
                      {pendingCount}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        ))}
      </nav>

      {/* Role & Utility Controls */}
      <div className="p-3.5 border-t border-slate-200 dark:border-slate-800 space-y-3 shrink-0 bg-slate-50/70 dark:bg-[#0C1317]">
        <div className="space-y-1.5">
          <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">Simular perfil</div>
          <div className="grid grid-cols-2 gap-1 p-0.5 rounded-lg bg-slate-200/70 dark:bg-slate-800">
            <button
              type="button"
              aria-pressed={isGerente}
              onClick={() => setUserId('ex-ger')}
              className={`py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                isGerente
                  ? 'bg-white dark:bg-[#19242B] text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              Gerente
            </button>
            <button
              type="button"
              aria-pressed={!isGerente}
              onClick={() => {
                if (isGerente) setUserId('ex-cobeca');
              }}
              className={`py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                !isGerente
                  ? 'bg-white dark:bg-[#19242B] text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              KAM
            </button>
          </div>
          {!isGerente && (
            <select
              aria-label="Seleccionar KAM"
              value={userId}
              onChange={(e) => setUserId(e.target.value)}
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#11191E] px-2.5 py-1.5 text-xs text-slate-800 dark:text-slate-200"
            >
              {EX_USERS.filter((u) => u.role === 'kam').map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name}
                </option>
              ))}
            </select>
          )}
        </div>

        <div className="flex items-center justify-between gap-2 pt-1 border-t border-slate-200/80 dark:border-slate-800">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? 'Cambiar a tema claro' : 'Cambiar a tema oscuro'}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-200/60 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            {theme === 'dark' ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
            <span>{theme === 'dark' ? 'Claro' : 'Oscuro'}</span>
          </button>
          <button
            type="button"
            onClick={resetDemo}
            title="Restaurar datos de prueba iniciales"
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-200/60 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reiniciar</span>
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-slate-50 dark:bg-[#0B1114] text-slate-900 dark:text-slate-100">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-60 xl:w-64 shrink-0 sticky top-0 h-screen">{sidebarContent}</aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-950/50 backdrop-blur-[1px]"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />
          <div className="relative w-72 max-w-[84vw] h-full z-10 shadow-xl">{sidebarContent}</div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Bar Contract: Breadcrumb — Context — 1 Primary Action */}
        <header className="sticky top-0 z-30 h-14 bg-white/95 dark:bg-[#0F171C]/95 backdrop-blur-sm border-b border-slate-200 dark:border-slate-800 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Abrir menú de navegación"
              className="lg:hidden w-10 h-10 -ml-2 grid place-items-center rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer shrink-0"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="hidden sm:inline text-slate-400 dark:text-slate-500 whitespace-nowrap">
                La Santé Labs
              </span>
              <span className="hidden sm:inline text-slate-300 dark:text-slate-700" aria-hidden="true">
                /
              </span>
              <h1 className="font-display font-semibold text-slate-900 dark:text-slate-100 truncate">
                {TAB_TITLES[tab]}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-4 shrink-0">
            <div className="hidden md:flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap">
              <span className="font-medium text-slate-700 dark:text-slate-200">{nameOf(userId)}</span>
              <span aria-hidden="true">·</span>
              <span>{isGerente ? 'Perfil gerente' : 'Perfil KAM'}</span>
            </div>
            {renderPrimaryAction()}
          </div>
        </header>

        {/* Main Viewport */}
        <main className="flex-1 w-full max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-6 pb-16">{children}</main>
      </div>
    </div>
  );
};
