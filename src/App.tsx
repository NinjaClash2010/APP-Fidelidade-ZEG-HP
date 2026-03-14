import React, { useState, useEffect } from 'react';
import { 
  Zap, 
  Users, 
  QrCode, 
  Plus, 
  LogOut, 
  ChevronRight, 
  Trophy, 
  History, 
  LayoutDashboard,
  Settings,
  User as UserIcon,
  Camera,
  CheckCircle2,
  XCircle,
  Search,
  Bell,
  Shield
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import { auth } from './lib/firebase';
import { User, Community, LoyaltyCard, Reward } from './types';
import { API_URL } from './config';
import Auth from './components/Auth';
import InstructorDashboard from './components/InstructorDashboard';
import StudentDashboard from './components/StudentDashboard';

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('dashboard');
  const [joinStatus, setJoinStatus] = useState<{ type: 'success' | 'error', message: string } | null>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const joinCode = params.get('join');
    if (joinCode) {
      sessionStorage.setItem('pendingJoin', joinCode);
      // Clean up URL
      window.history.replaceState({}, document.title, window.location.pathname);
    }
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (firebaseUser) {
        const token = await firebaseUser.getIdToken();
        localStorage.setItem('token', token);
        
        try {
          const res = await fetch(`${API_URL}/api/auth/me`, {
            headers: { Authorization: `Bearer ${token}` }
          });
          
          if (res.ok) {
            const data = await res.json();
            setUser(data);
            
            // Check for pending join
            const pendingJoin = sessionStorage.getItem('pendingJoin');
            if (pendingJoin && data.role === 'student') {
              const joinRes = await fetch(`${API_URL}/api/communities/join`, {
                method: 'POST',
                headers: { 
                  'Content-Type': 'application/json',
                  Authorization: `Bearer ${token}`
                },
                body: JSON.stringify({ inviteCode: pendingJoin })
              });
              
              sessionStorage.removeItem('pendingJoin');
              
              if (joinRes.ok) {
                setJoinStatus({ type: 'success', message: 'Aderiste ao grupo com sucesso!' });
                setActiveTab('communities');
              } else {
                const joinData = await joinRes.json();
                setJoinStatus({ type: 'error', message: joinData.error || 'Falha ao aderir ao grupo' });
              }
              setTimeout(() => setJoinStatus(null), 5000);
            }
          } else {
            // If user exists in Firebase but not in local DB, they might need to sync
            // This case is handled in Auth.tsx, but here we might want to logout if sync fails
            console.warn("User authenticated in Firebase but not synced with local DB");
          }
        } catch (err) {
          console.error("Auth state change error:", err);
        }
      } else {
        setUser(null);
        localStorage.removeItem('token');
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const handleLogout = async () => {
    await signOut(auth);
    localStorage.removeItem('token');
    setUser(null);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-neutral-950 flex items-center justify-center">
        <motion.div 
          animate={{ rotate: 360 }}
          transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
        >
          <Zap className="w-12 h-12 text-rose-500" />
        </motion.div>
      </div>
    );
  }

  if (!user) {
    return <Auth onLogin={setUser} />;
  }

  if (activeTab === 'profile') {
    return (
      <motion.div 
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="space-y-8"
      >
        <div className="flex flex-col items-center text-center space-y-4">
          <div className="relative">
            <div className="w-24 h-24 bg-neutral-900 border-2 border-rose-500 rounded-full flex items-center justify-center text-3xl font-bold">
              {user.name.substring(0, 2).toUpperCase()}
            </div>
            <div className="absolute bottom-0 right-0 w-8 h-8 bg-rose-500 rounded-full flex items-center justify-center border-4 border-neutral-950">
              <Settings className="w-4 h-4 text-white" />
            </div>
          </div>
          <div>
            <h2 className="text-2xl font-bold">{user.name}</h2>
            <p className="text-neutral-500 text-sm">{user.email}</p>
            <div className="mt-2 inline-block bg-rose-500/10 text-rose-500 px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-widest">
              Conta de {user.role === 'instructor' ? 'Instrutor' : 'Aluno'}
            </div>
          </div>
        </div>

        <div className="space-y-3">
          <ProfileItem icon={<UserIcon className="w-5 h-5" />} label="Editar Perfil" />
          <ProfileItem icon={<Bell className="w-5 h-5" />} label="Notificações" />
          <ProfileItem icon={<Shield className="w-5 h-5" />} label="Privacidade e Segurança" />
          <ProfileItem icon={<History className="w-5 h-5" />} label="Histórico de Atividade" />
          <button 
            onClick={handleLogout}
            className="w-full bg-neutral-900 border border-white/5 rounded-2xl p-4 flex items-center justify-between text-rose-500 hover:bg-rose-500/5 transition-all"
          >
            <div className="flex items-center gap-4">
              <LogOut className="w-5 h-5" />
              <span className="font-bold text-sm">Sair da Conta</span>
            </div>
            <ChevronRight className="w-5 h-5 opacity-20" />
          </button>
        </div>

        <div className="pt-8 text-center">
          <p className="text-[10px] text-neutral-700 font-bold uppercase tracking-[0.2em]">Zumba Escape Loyalty v1.0.0</p>
        </div>
      </motion.div>
    );
  }

  return (
    <div className="min-h-screen bg-neutral-950 text-white font-sans selection:bg-rose-500/30">
      {/* Header */}
      <header className="fixed top-0 left-0 right-0 z-50 bg-neutral-950/80 backdrop-blur-md border-b border-white/5 px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 bg-rose-500 rounded-lg flex items-center justify-center">
            <Zap className="w-5 h-5 text-white fill-white" />
          </div>
          <span className="font-bold text-lg tracking-tight">Zumba Escape</span>
        </div>
        <div className="flex items-center gap-3">
          <button className="p-2 text-neutral-400 hover:text-white transition-colors">
            <Bell className="w-5 h-5" />
          </button>
          <button 
            onClick={handleLogout}
            className="p-2 text-neutral-400 hover:text-rose-500 transition-colors"
          >
            <LogOut className="w-5 h-5" />
          </button>
        </div>
      </header>

      {/* Join Status Notification */}
      <AnimatePresence>
        {joinStatus && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="fixed top-20 left-4 right-4 z-[60] max-w-md mx-auto"
          >
            <div className={`p-4 rounded-2xl shadow-2xl flex items-center gap-3 border ${
              joinStatus.type === 'success' 
                ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-500' 
                : 'bg-rose-500/10 border-rose-500/20 text-rose-500'
            }`}>
              {joinStatus.type === 'success' ? <CheckCircle2 className="w-5 h-5" /> : <XCircle className="w-5 h-5" />}
              <p className="text-sm font-bold">{joinStatus.message}</p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Content */}
      <main className="pt-20 pb-24 px-4 max-w-md mx-auto">
        <AnimatePresence mode="wait">
          {user.role === 'instructor' ? (
            <InstructorDashboard key="instructor" user={user} activeTab={activeTab} />
          ) : (
            <StudentDashboard key="student" user={user} activeTab={activeTab} />
          )}
        </AnimatePresence>
      </main>

      {/* Bottom Navigation */}
      <nav className="fixed bottom-0 left-0 right-0 z-50 bg-neutral-950/80 backdrop-blur-md border-t border-white/5 px-6 py-3">
        <div className="max-w-md mx-auto flex items-center justify-between">
          <NavButton 
            active={activeTab === 'dashboard'} 
            onClick={() => setActiveTab('dashboard')}
            icon={<LayoutDashboard className="w-6 h-6" />}
            label="Início"
          />
          <NavButton 
            active={activeTab === 'communities'} 
            onClick={() => setActiveTab('communities')}
            icon={<Users className="w-6 h-6" />}
            label="Grupos"
          />
          {user.role === 'student' ? (
            <NavButton 
              active={activeTab === 'qr'} 
              onClick={() => setActiveTab('qr')}
              icon={<QrCode className="w-6 h-6" />}
              label="O meu QR"
            />
          ) : (
            <NavButton 
              active={activeTab === 'scanner'} 
              onClick={() => setActiveTab('scanner')}
              icon={<Camera className="w-6 h-6" />}
              label="Ler QR"
            />
          )}
          <NavButton 
            active={activeTab === 'rewards'} 
            onClick={() => setActiveTab('rewards')}
            icon={<Trophy className="w-6 h-6" />}
            label="Prémios"
          />
          <NavButton 
            active={activeTab === 'profile'} 
            onClick={() => setActiveTab('profile')}
            icon={<UserIcon className="w-6 h-6" />}
            label="Perfil"
          />
        </div>
      </nav>
    </div>
  );
}

function NavButton({ active, onClick, icon, label }: { active: boolean, onClick: () => void, icon: React.ReactNode, label: string }) {
  return (
    <button 
      onClick={onClick}
      className={`flex flex-col items-center gap-1 transition-all ${active ? 'text-rose-500' : 'text-neutral-500 hover:text-neutral-300'}`}
    >
      <motion.div
        whileTap={{ scale: 0.9 }}
        animate={active ? { y: -2 } : { y: 0 }}
      >
        {icon}
      </motion.div>
      <span className="text-[10px] font-medium uppercase tracking-wider">{label}</span>
    </button>
  );
}

function ProfileItem({ icon, label }: { icon: React.ReactNode, label: string }) {
  return (
    <button className="w-full bg-neutral-900 border border-white/5 rounded-2xl p-4 flex items-center justify-between hover:bg-neutral-800 transition-all">
      <div className="flex items-center gap-4">
        <div className="text-neutral-400">{icon}</div>
        <span className="font-bold text-sm">{label}</span>
      </div>
      <ChevronRight className="w-5 h-5 text-neutral-700" />
    </button>
  );
}
