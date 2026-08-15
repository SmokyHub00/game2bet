import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Header from './Components/Header';
import BottomNav from './Components/BottomNav';
import Games from './pages/Games';
import AllGames from './pages/AllGames';
import Wallet from './pages/Wallet';
import Referrals from './pages/Referrals';
import Chat from './pages/Chat';
import CardGame from './pages/CardGame';
import Login from './pages/Login';
import AdminLogin from './pages/AdminLogin';
import AdminDashboard from './pages/AdminDashboard';
import { BalanceProvider } from './context/BalanceContext';
import 'bootstrap/dist/css/bootstrap.min.css';
import './index.css';
import './admin.css';
 
function App() {
  return (
    <BalanceProvider>
      <BrowserRouter>
        <Routes>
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

          <Route path="/card-game" element={
            <div className="app-layout shadow">
              <Header />
              <main className="content-area">
                <CardGame />
              </main>
              <BottomNav />
            </div>
          } />

          <Route path="/wallet" element={
            <div className="app-layout shadow">
              <Header />
              <main className="content-area">
                <Wallet />
              </main>
              <BottomNav />
            </div>
          } />

          <Route path="/referrals" element={
            <div className="app-layout shadow">
              <Header />
              <main className="content-area">
                <Referrals />
              </main>
              <BottomNav />
            </div>
          } />

          <Route path="/chat" element={
            <div className="app-layout shadow">
              <Header />
              <main className="content-area">
                <Chat />
              </main>
              <BottomNav />
            </div>
          } />

          <Route path="/login" element={<Login />} />
          <Route path="/admin-login" element={<AdminLogin />} />
          <Route path="/admin/*" element={<AdminDashboard />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </BalanceProvider>
  );
}

export default App;