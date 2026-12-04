import React from 'react';
import { CoKamProvider, useCoKam } from './context/CoKamContext';
import { AppShell } from './components/layout/AppShell';
import { DrawerHost } from './components/drawers/DrawerHost';
import { ToastHost } from './components/ui/Primitives';
import { TableroView } from './views/TableroView';
import { ProgramacionView } from './views/ProgramacionView';
import { ApegoView } from './views/ApegoView';
import { PresenciaView } from './views/PresenciaView';
import { ContactosView } from './views/ContactosView';
import { BlancosView } from './views/BlancosView';
import { ReviewsView } from './views/ReviewsView';
import { MetaView } from './views/MetaView';
import { MapasView } from './views/MapasView';
import { ModeloView } from './views/ModeloView';

const ActiveView: React.FC = () => {
  const { tab, toasts } = useCoKam();

  return (
    <>
      <AppShell>
        {tab === 'tablero' && <TableroView />}
        {tab === 'programacion' && <ProgramacionView />}
        {tab === 'apego' && <ApegoView />}
        {tab === 'presencia' && <PresenciaView />}
        {tab === 'contactos' && <ContactosView />}
        {tab === 'blancos' && <BlancosView />}
        {tab === 'reviews' && <ReviewsView />}
        {tab === 'meta' && <MetaView />}
        {tab === 'mapas' && <MapasView />}
        {tab === 'modelo' && <ModeloView />}
      </AppShell>
      <DrawerHost />
      <ToastHost toasts={toasts} />
    </>
  );
};

export default function App() {
  return (
    <CoKamProvider>
      <ActiveView />
    </CoKamProvider>
  );
}
