import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Header from './Components/Header';
import BottomNav from './Components/BottomNav';
import Games from './pages/Games';
import AllGames from './pages/AllGames';
import Wallet from './pages/Wallet';
import Referrals from './pages/Referrals';
import Chat from './pages/Chat';
import CardGame from './pages/CardGame';
import Profile from './pages/Profile';
import Login from './pages/Login';
import AdminLogin from './pages/AdminLogin';
import AdminDashboard from './pages/AdminDashboard';
import { BalanceProvider } from './context/BalanceContext';
import 'bootstrap/dist/css/bootstrap.min.css';
import './index.css';
import './admin.css';

/** Redirects to /login if user is not authenticated */
const ProtectedRoute = ({ children, adminOnly = false }: { children: React.ReactNode; adminOnly?: boolean }) => {
  const isAuthenticated = localStorage.getItem('isAuthenticated') === 'true';
  if (!isAuthenticated) return <Navigate to="/login" replace />;

  if (adminOnly) {
    try {
      const user = JSON.parse(localStorage.getItem('user') || '{}');
      if (user.role !== 'admin') return <Navigate to="/" replace />;
    } catch {
      return <Navigate to="/" replace />;
    }
  }

  return <>{children}</>;
};

function App() {
  return (
    <BalanceProvider>
      <BrowserRouter>
        <Routes>
          {/* Public routes */}
          <Route path="/" element={
            <div className="app-layout shadow">
              <Header />
              <main className="content-area">
                <Games />
              </main>
              <BottomNav />
            </div>
          } />

          <Route path="/games" element={
            <div className="app-layout shadow">
              <Header />
              <main className="content-area">
                <Games />
              </main>
              <BottomNav />
            </div>
          } />

          <Route path="/all-games" element={
            <div className="app-layout shadow">
              <Header />
              <main className="content-area">
                <AllGames />
              </main>
              <BottomNav />
            </div>
          } />

          {/* Protected routes — require login */}
          <Route path="/card-game" element={
            <ProtectedRoute>
              <div className="app-layout shadow">
                <Header />
                <main className="content-area">
                  <CardGame />
                </main>
                <BottomNav />
              </div>
            </ProtectedRoute>
          } />

          <Route path="/wallet" element={
            <ProtectedRoute>
              <div className="app-layout shadow">
                <Header />
                <main className="content-area">
                  <Wallet />
                </main>
                <BottomNav />
              </div>
            </ProtectedRoute>
          } />

          <Route path="/referrals" element={
            <ProtectedRoute>
              <div className="app-layout shadow">
                <Header />
                <main className="content-area">
                  <Referrals />
                </main>
                <BottomNav />
              </div>
            </ProtectedRoute>
          } />

          <Route path="/chat" element={
            <ProtectedRoute>
              <div className="app-layout shadow">
                <Header />
                <main className="content-area">
                  <Chat />
                </main>
                <BottomNav />
              </div>
            </ProtectedRoute>
          } />

          <Route path="/profile" element={
            <ProtectedRoute>
              <div className="app-layout shadow">
                <Header />
                <main className="content-area">
                  <Profile />
                </main>
                <BottomNav />
              </div>
            </ProtectedRoute>
          } />

          <Route path="/login" element={<Login />} />
          <Route path="/admin-login" element={<AdminLogin />} />

          {/* Admin-only route */}
          <Route path="/admin/*" element={
            <ProtectedRoute adminOnly>
              <AdminDashboard />
            </ProtectedRoute>
          } />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </BalanceProvider>
  );
}

export default App;