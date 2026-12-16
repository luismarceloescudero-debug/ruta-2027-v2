import { Navigate, Route, Routes } from 'react-router-dom';
import { Layout } from '@/components/Layout';
import { DatosProvider } from '@/lib/DatosContext';
import { Cuentas } from '@/pages/Cuentas';
import { EnMigracion } from '@/pages/EnMigracion';
import { NotFound } from '@/pages/NotFound';

export default function App() {
  return (
    <DatosProvider>
      <Routes>
        <Route path="/" element={<Layout />}>
          <Route index element={<Navigate to="/planear" replace />} />
          <Route path="planear" element={<EnMigracion titulo="Planear" fase="6" />} />
          <Route path="lugares" element={<EnMigracion titulo="Lugares" fase="5" />} />
          <Route path="viajes" element={<EnMigracion titulo="Viajes" fase="7" />} />
          <Route path="tips" element={<EnMigracion titulo="Tips" fase="5" />} />
          <Route path="cuentas" element={<Cuentas />} />
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </DatosProvider>
  );
}
