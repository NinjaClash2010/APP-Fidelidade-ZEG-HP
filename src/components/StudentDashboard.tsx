import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { 
  Zap, 
  Trophy, 
  Users, 
  ChevronRight, 
  Plus, 
  QrCode,
  History,
  Star,
  Gift
} from 'lucide-react';
import { User, LoyaltyCard, Reward } from '../types';
import { API_URL } from '../config';
import QRDisplay from './QRDisplay';
import CommunityList from './CommunityList';
import CardList from './CardList';

interface StudentDashboardProps {
  user: User;
  activeTab: string;
  key?: string;
}

export default function StudentDashboard({ user, activeTab }: StudentDashboardProps) {
  const [cards, setCards] = useState<LoyaltyCard[]>([]);
  const [rewards, setRewards] = useState<Reward[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      const token = localStorage.getItem('token');
      const headers = { Authorization: `Bearer ${token}` };
      
      try {
        const [cardsRes, rewardsRes] = await Promise.all([
          fetch(`${API_URL}/api/student/cards`, { headers }),
          fetch(`${API_URL}/api/student/rewards`, { headers })
        ]);
        
        const cardsData = await cardsRes.json();
        const rewardsData = await rewardsRes.json();
        
        setCards(cardsData);
        setRewards(rewardsData);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    
    fetchData();
  }, []);

  if (loading) return null;

  if (activeTab === 'qr') {
    return <QRDisplay user={user} />;
  }

  if (activeTab === 'communities') {
    return <CommunityList user={user} onUpdate={() => {}} />;
  }

  if (activeTab === 'rewards') {
    return (
      <motion.div 
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="space-y-6"
      >
        <div className="flex items-center justify-between">
          <h2 className="text-2xl font-bold">Os meus Prémios</h2>
          <div className="bg-rose-500/10 text-rose-500 px-3 py-1 rounded-full text-xs font-bold flex items-center gap-1">
            <Trophy className="w-3 h-3" /> {rewards.filter(r => r.status === 'available').length} Disponíveis
          </div>
        </div>

        <div className="space-y-4">
          {rewards.map(reward => (
            <div 
              key={reward.id} 
              className={`bg-neutral-900 border rounded-2xl p-5 flex items-center gap-4 transition-all ${reward.status === 'available' ? 'border-rose-500/30' : 'border-white/5 opacity-60'}`}
            >
              <div className={`w-14 h-14 rounded-2xl flex items-center justify-center ${reward.status === 'available' ? 'bg-rose-500 text-white shadow-lg shadow-rose-500/20' : 'bg-neutral-800 text-neutral-500'}`}>
                <Gift className="w-8 h-8" />
              </div>
              <div className="flex-1">
                <h4 className="font-bold text-lg">{reward.reward_type}</h4>
                <p className="text-xs text-neutral-500">{reward.community_name} • {reward.card_title}</p>
              </div>
              {reward.status === 'available' ? (
                <button className="bg-white text-black px-4 py-2 rounded-xl text-xs font-bold">
                  Resgatar
                </button>
              ) : (
                <div className="text-right">
                  <p className="text-[10px] font-bold text-neutral-500 uppercase">Resgatado</p>
                  <p className="text-[10px] text-neutral-600">{new Date(reward.redeemed_at!).toLocaleDateString()}</p>
                </div>
              )}
            </div>
          ))}
          {rewards.length === 0 && (
            <div className="text-center py-12 bg-neutral-900/50 border border-dashed border-white/10 rounded-3xl">
              <Trophy className="w-12 h-12 text-neutral-700 mx-auto mb-3" />
              <p className="text-neutral-500 text-sm">Ainda sem prémios. Continua a dançar!</p>
            </div>
          )}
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
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Olá, {user.name.split(' ')[0]}! ✨</h2>
          <p className="text-neutral-500 text-sm">Pronto para a próxima aula?</p>
        </div>
        <div className="w-12 h-12 bg-neutral-900 border border-white/5 rounded-2xl flex items-center justify-center">
          <Star className="w-6 h-6 text-amber-500 fill-amber-500" />
        </div>
      </div>

      {/* Active Cards */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-bold text-neutral-400 uppercase text-xs tracking-widest">Cartões Ativos</h3>
          <button className="text-rose-500 text-xs font-bold flex items-center gap-1">
            Entrar num Grupo <Plus className="w-3 h-3" />
          </button>
        </div>

        <div className="space-y-4">
          {cards.map(card => (
            <div key={card.id} className="bg-neutral-900 border border-white/5 rounded-3xl p-6 relative overflow-hidden group">
              {/* Background Glow */}
              <div className="absolute -right-10 -top-10 w-40 h-40 bg-rose-500/10 blur-3xl group-hover:bg-rose-500/20 transition-all" />
              
              <div className="flex items-start justify-between mb-6">
                <div>
                  <h4 className="font-bold text-xl">{card.title}</h4>
                  <p className="text-xs text-neutral-500">{card.community_name}</p>
                </div>
                <div className="bg-rose-500/10 text-rose-500 px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider">
                  {card.stamps_collected || 0} / {card.total_stamps} Carimbos
                </div>
              </div>

              {/* Stamp Grid */}
              <div className="grid grid-cols-7 gap-2 mb-6">
                {Array.from({ length: card.total_stamps }).map((_, i) => (
                  <div 
                    key={i} 
                    className={`aspect-square rounded-xl flex items-center justify-center border transition-all ${i < (card.stamps_collected || 0) ? 'bg-rose-500 border-rose-500 shadow-lg shadow-rose-500/20' : 'bg-black/40 border-white/5'}`}
                  >
                    {i < (card.stamps_collected || 0) ? (
                      <Zap className="w-5 h-5 text-white fill-white" />
                    ) : (
                      <div className="w-1.5 h-1.5 bg-neutral-800 rounded-full" />
                    )}
                  </div>
                ))}
              </div>

              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Gift className="w-4 h-4 text-neutral-500" />
                  <span className="text-xs text-neutral-400 font-medium">Prémio: {card.reward}</span>
                </div>
                {card.completed && (
                  <span className="text-xs font-bold text-emerald-500 flex items-center gap-1">
                    Completado!
                  </span>
                )}
              </div>
            </div>
          ))}
          {cards.length === 0 && (
            <div className="bg-neutral-900/50 border border-dashed border-white/10 rounded-3xl p-12 text-center">
              <p className="text-neutral-500 text-sm mb-4">Ainda não entraste em nenhum grupo.</p>
              <button className="bg-rose-500 text-white px-6 py-3 rounded-xl text-sm font-bold shadow-lg shadow-rose-500/20">
                Aderir a uma Comunidade
              </button>
            </div>
          )}
        </div>
      </div>
    </motion.div>
  );
}
