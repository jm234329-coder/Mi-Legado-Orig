import { useEffect, Suspense, lazy } from 'react';
import { HashRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppLayout } from './layouts/AppLayout';
import { NotificationsProvider } from './components/Notifications/NotificationsProvider';
import { BookReader } from './components/BookReader/BookReader';
import { RequireAuth } from './components/RequireAuth/RequireAuth';
import { useBookReaderStore } from './store/useBookReaderStore';
import { useAuthStore } from './store/useAuthStore';
import { Login } from './screens/Auth/Login';
import { Register } from './screens/Auth/Register';
import { Inicio } from './screens/Inicio/Inicio';
import { Misiones } from './screens/Misiones/Misiones';
import { Responsabilidad } from './screens/Responsabilidad/Responsabilidad';
import { Diario } from './screens/Diario/Diario';
import { Academia } from './screens/Academia/Academia';
import { Biblioteca } from './screens/Biblioteca/Biblioteca';
import { Mentor } from './screens/Mentor/Mentor';
import { Guerrero } from './screens/Guerrero/Guerrero';
import { Ranking } from './screens/Ranking/Ranking';
import { Comunidad } from './screens/Comunidad/Comunidad';
import { Hall } from './screens/Hall/Hall';
import { Temas } from './screens/Temas/Temas';

const Evolucion = lazy(() => import('./screens/Evolucion/Evolucion').then((m) => ({ default: m.Evolucion })));

function BookReaderPortal() {
  const isOpen = useBookReaderStore((s) => s.isOpen);
  return isOpen ? <BookReader /> : null;
}

export default function App() {
  const initAuth = useAuthStore((s) => s.init);

  useEffect(() => {
    initAuth();
  }, [initAuth]);

  return (
    <NotificationsProvider>
      <HashRouter>
        <Routes>
          <Route path="login" element={<Login />} />
          <Route path="registro" element={<Register />} />
          <Route
            element={
              <RequireAuth>
                <AppLayout />
              </RequireAuth>
            }
          >
            <Route index element={<Navigate to="/inicio" replace />} />
            <Route path="inicio" element={<Inicio />} />
            <Route path="misiones" element={<Misiones />} />
            <Route path="responsabilidad" element={<Responsabilidad />} />
            <Route path="diario" element={<Diario />} />
            <Route path="academia" element={<Academia />} />
            <Route path="biblioteca" element={<Biblioteca />} />
            <Route path="mentor" element={<Mentor />} />
            <Route path="evolucion" element={<Suspense fallback={null}><Evolucion /></Suspense>} />
            <Route path="guerrero" element={<Guerrero />} />
            <Route path="ranking" element={<Ranking />} />
            <Route path="comunidad" element={<Comunidad />} />
            <Route path="hall" element={<Hall />} />
            <Route path="temas" element={<Temas />} />
            <Route path="*" element={<Navigate to="/inicio" replace />} />
          </Route>
        </Routes>
      </HashRouter>
      <BookReaderPortal />
    </NotificationsProvider>
  );
}
