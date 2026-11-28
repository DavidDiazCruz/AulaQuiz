import { useEffect } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import ProtectedRoute from './components/layout/ProtectedRoute';
import AppLayout from './components/layout/AppLayout';
import { NotFoundState } from './components/ui/Feedback';
import Landing from './pages/public/Landing';
import Login from './pages/auth/Login';
import Register from './pages/auth/Register';
import TeacherDashboard from './pages/teacher/TeacherDashboard';
import MyTrivias from './pages/teacher/MyTrivias';
import TriviaEditor from './pages/teacher/TriviaEditor';
import TeacherActivity from './pages/teacher/TeacherActivity';
import HostSession from './pages/teacher/HostSession';
import StudentDashboard from './pages/student/StudentDashboard';
import Activities from './pages/student/Activities';
import History from './pages/student/History';
import PlayIndividual from './pages/student/PlayIndividual';
import GroupPlay from './pages/student/GroupPlay';
import ResultDetail from './pages/shared/ResultDetail';
import SessionResults from './pages/shared/SessionResults';
import Profile from './pages/shared/Profile';
import AdminDashboard from './pages/admin/AdminDashboard';
import AdminUsers from './pages/admin/AdminUsers';
import AdminCategories from './pages/admin/AdminCategories';
import { useAuth, homeFor } from './context/AuthContext';

function ScrollToTop() {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    if (hash) {
      const el = document.getElementById(hash.slice(1));
      if (el) { el.scrollIntoView(); return; }
    }
    window.scrollTo(0, 0);
  }, [pathname, hash]);
  return null;
}

function GuestOnly({ children }) {
  const { user, loading } = useAuth();
  if (!loading && user) return <Navigate to={homeFor(user.role)} replace />;
  return children;
}

export default function App() {
  return (
    <>
      <ScrollToTop />
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/login" element={<GuestOnly><Login /></GuestOnly>} />
        <Route path="/registro" element={<GuestOnly><Register /></GuestOnly>} />

        {/* Pantallas de juego a pantalla completa */}
        <Route element={<ProtectedRoute roles={['TEACHER', 'ADMIN']} />}>
          <Route path="/docente/partida/:sessionId" element={<HostSession />} />
        </Route>
        <Route element={<ProtectedRoute roles={['STUDENT']} />}>
          <Route path="/estudiante/jugar/:attemptId" element={<PlayIndividual />} />
          <Route path="/estudiante/partida/:sessionId" element={<GroupPlay />} />
        </Route>

        {/* Paneles con menú lateral */}
        <Route element={<ProtectedRoute />}>
          <Route element={<AppLayout />}>
            <Route path="/perfil" element={<Profile />} />
            <Route path="/resultados/:id" element={<ResultDetail />} />
            <Route path="/actividad/:sessionId" element={<SessionResults />} />

            <Route element={<ProtectedRoute roles={['TEACHER', 'ADMIN']} />}>
              <Route path="/docente" element={<TeacherDashboard />} />
              <Route path="/docente/trivias" element={<MyTrivias />} />
              <Route path="/docente/trivias/nueva" element={<TriviaEditor />} />
              <Route path="/docente/trivias/:id" element={<TriviaEditor />} />
              <Route path="/docente/actividad" element={<TeacherActivity />} />
            </Route>
            <Route element={<ProtectedRoute roles={['STUDENT']} />}>
              <Route path="/estudiante" element={<StudentDashboard />} />
              <Route path="/estudiante/actividades" element={<Activities />} />
              <Route path="/estudiante/historial" element={<History />} />
            </Route>
            <Route element={<ProtectedRoute roles={['ADMIN']} />}>
              <Route path="/admin" element={<AdminDashboard />} />
              <Route path="/admin/usuarios" element={<AdminUsers />} />
              <Route path="/admin/categorias" element={<AdminCategories />} />
            </Route>
          </Route>
        </Route>

        <Route path="*" element={<NotFoundState />} />
      </Routes>
    </>
  );
}
