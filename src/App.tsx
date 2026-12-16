import { Routes, Route, Navigate } from 'react-router-dom'
import { Layout } from '@/components/Layout'
import { Planear } from '@/pages/Planear'
import { Lugares } from '@/pages/Lugares'
import { Viajes } from '@/pages/Viajes'
import { Tips } from '@/pages/Tips'
import { Cuentas } from '@/pages/Cuentas'
import { NotFound } from '@/pages/NotFound'

export default function App() {
  return (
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
  )
}
