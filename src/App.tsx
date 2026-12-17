import { Navigate, Route, Routes } from 'react-router-dom';
import { Layout } from '@/components/Layout';
import { DatosProvider } from '@/lib/DatosContext';
import { Cuentas } from '@/pages/Cuentas';
import { Lugares, Tips } from '@/pages/Lugares';
import { Planear } from '@/pages/Planear';
import { Viajes } from '@/pages/Viajes';
import { NotFound } from '@/pages/NotFound';

export default function App() {
  return (
    <DatosProvider>
      <Routes>
        <Route path="/" element={<Layout />}>
          <Route index element={<Navigate to="/planear" replace />} />
          <Route path="planear" element={<Planear />} />
          <Route path="lugares" element={<Lugares />} />
          <Route path="viajes" element={<Viajes />} />
          <Route path="tips" element={<Tips />} />
          <Route path="cuentas" element={<Cuentas />} />
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </DatosProvider>
  );
}
