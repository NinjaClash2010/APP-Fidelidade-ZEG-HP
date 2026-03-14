import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { 
  Users, 
  Zap, 
  Trophy, 
  Plus, 
  ChevronRight, 
  TrendingUp,
  History,
  QrCode,
  Camera
} from 'lucide-react';
import { User, Community, LoyaltyCard } from '../types';
import { API_URL } from '../config';
import Scanner from './Scanner';
import CommunityList from './CommunityList';
import CardList from './CardList';

interface InstructorDashboardProps {
  user: User;
  activeTab: string;
  key?: string;
}

export default function InstructorDashboard({ user, activeTab }: InstructorDashboardProps) {
  const [stats, setStats] = useState<any>(null);
  const [communities, setCommunities] = useState<Community[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      const token = localStorage.getItem('token');
      const headers = { Authorization: `Bearer ${token}` };
      
      try {
        const [statsRes, commRes] = await Promise.all([
          fetch(`${API_URL}/api/instructor/stats`, { headers }),
          fetch(`${API_URL}/api/communities`, { headers })
        ]);
        
        const statsData = await statsRes.json();
        const commData = await commRes.json();
        
        setStats(statsData);
        setCommunities(commData);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    
    fetchData();
  }, []);

  if (loading) return null;

  if (activeTab === 'scanner') {
    return <Scanner user={user} />;
  }

  if (activeTab === 'communities') {
    return <CommunityList user={user} communities={communities} onUpdate={setCommunities} />;
  }

  if (activeTab === 'rewards') {
    return (
      <motion.div 
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="space-y-6"
      >
        <h2 className="text-2xl font-bold">Histórico de Prémios</h2>
        <div className="space-y-3">
          {stats?.recentActivity?.map((activity: any, i: number) => (
            <div key={i} className="bg-neutral-900 border border-white/5 rounded-2xl p-4 flex items-center justify-between">
              <div>
                <p className="font-bold">{activity.student_name}</p>
                <p className="text-xs text-neutral-500">{activity.card_title}</p>
              </div>
              <div className="text-right">
                <p className="text-xs text-rose-500 font-bold">CARIMBADO</p>
                <p className="text-[10px] text-neutral-600">{new Date(activity.created_at).toLocaleDateString()}</p>
              </div>
            </div>
          ))}
        </div>
      </motion.div>
    );
  }

  return (
    <motion.div 
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-8"
    >
      {/* Welcome */}
      <div>
        <h2 className="text-2xl font-bold tracking-tight">Olá, {user.name.split(' ')[0]}! 👋</h2>
        <p className="text-neutral-500 text-sm">Pronto para dar energia à aula?</p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 gap-4">
        <StatCard 
          icon={<Users className="w-5 h-5 text-blue-500" />}
          label="Total Alunos"
          value={stats?.totalStudents?.count || 0}
          color="blue"
        />
        <StatCard 
          icon={<Zap className="w-5 h-5 text-rose-500" />}
          label="Carimbos Dados"
          value={stats?.totalStamps?.count || 0}
          color="rose"
        />
        <StatCard 
          icon={<Trophy className="w-5 h-5 text-amber-500" />}
          label="Prémios Resgatados"
          value={stats?.redeemedRewards?.count || 0}
          color="amber"
        />
        <StatCard 
          icon={<TrendingUp className="w-5 h-5 text-emerald-500" />}
          label="Grupos Ativos"
          value={communities.length}
          color="emerald"
        />
      </div>

      {/* Quick Actions */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-bold text-neutral-400 uppercase text-xs tracking-widest">Os teus Grupos</h3>
          <button className="text-rose-500 text-xs font-bold flex items-center gap-1">
            Ver Todos <ChevronRight className="w-3 h-3" />
          </button>
        </div>
        
        <div className="space-y-3">
          {communities.slice(0, 2).map(comm => (
            <div key={comm.id} className="bg-neutral-900 border border-white/5 rounded-2xl p-4 flex items-center gap-4">
              <div className="w-12 h-12 bg-neutral-800 rounded-xl flex items-center justify-center font-bold text-rose-500">
                {comm.name.substring(0, 2).toUpperCase()}
              </div>
              <div className="flex-1">
                <h4 className="font-bold">{comm.name}</h4>
                <p className="text-xs text-neutral-500">Código: {comm.invite_code}</p>
              </div>
              <ChevronRight className="w-5 h-5 text-neutral-700" />
            </div>
          ))}
          {communities.length === 0 && (
            <div className="bg-neutral-900/50 border border-dashed border-white/10 rounded-2xl p-8 text-center">
              <p className="text-neutral-500 text-sm mb-4">Ainda não criaste grupos</p>
              <button className="bg-white text-black px-4 py-2 rounded-lg text-xs font-bold flex items-center gap-2 mx-auto">
                <Plus className="w-4 h-4" /> Criar Primeiro Grupo
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Recent Activity */}
      <div className="space-y-4">
        <h3 className="font-bold text-neutral-400 uppercase text-xs tracking-widest">Atividade Recente</h3>
        <div className="bg-neutral-900 border border-white/5 rounded-2xl overflow-hidden">
          {stats?.recentActivity?.slice(0, 3).map((activity: any, i: number) => (
            <div key={i} className={`p-4 flex items-center justify-between ${i !== 0 ? 'border-t border-white/5' : ''}`}>
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 bg-neutral-800 rounded-full flex items-center justify-center text-[10px] font-bold">
                  {activity.student_name.substring(0, 2).toUpperCase()}
                </div>
                <div>
                  <p className="text-sm font-bold">{activity.student_name}</p>
                  <p className="text-[10px] text-neutral-500">{activity.card_title}</p>
                </div>
              </div>
              <span className="text-[10px] text-neutral-600">{new Date(activity.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
            </div>
          ))}
          {(!stats?.recentActivity || stats.recentActivity.length === 0) && (
            <div className="p-8 text-center text-neutral-600 text-sm">
              Sem atividade recente para mostrar
            </div>
          )}
        </div>
      </div>
    </motion.div>
  );
}

function StatCard({ icon, label, value, color }: { icon: React.ReactNode, label: string, value: number | string, color: string }) {
  return (
    <div className="bg-neutral-900 border border-white/5 rounded-2xl p-4 space-y-2">
      <div className="w-10 h-10 bg-black/40 rounded-xl flex items-center justify-center">
        {icon}
      </div>
      <div>
        <p className="text-[10px] font-bold text-neutral-500 uppercase tracking-wider">{label}</p>
        <p className="text-xl font-bold">{value}</p>
      </div>
    </div>
  );
}
