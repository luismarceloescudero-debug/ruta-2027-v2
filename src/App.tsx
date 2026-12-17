import { Navigate, Route, Routes } from 'react-router-dom';
import { Layout } from '@/components/Layout';
import { DatosProvider } from '@/lib/DatosContext';
import { Cuentas } from '@/pages/Cuentas';
import { EnMigracion } from '@/pages/EnMigracion';
import { Lugares, Tips } from '@/pages/Lugares';
import { NotFound } from '@/pages/NotFound';

export default function App() {
  return (
    <DatosProvider>
      <Routes>
        <Route path="/" element={<Layout />}>
          <Route index element={<Navigate to="/planear" replace />} />
          <Route path="planear" element={<EnMigracion titulo="Planear" fase="6" />} />
          <Route path="lugares" element={<Lugares />} />
          <Route path="viajes" element={<EnMigracion titulo="Viajes" fase="7" />} />
          <Route path="tips" element={<Tips />} />
          <Route path="cuentas" element={<Cuentas />} />
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </DatosProvider>
  );
}
