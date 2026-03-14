import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Plus, 
  Zap, 
  Gift, 
  X, 
  Palette,
  Check,
  ChevronRight,
  Trophy
} from 'lucide-react';
import { User, LoyaltyCard, Community } from '../types';
import { API_URL } from '../config';

interface CardListProps {
  user: User;
  communityId: number;
  onUpdate?: () => void;
}

export default function CardList({ user, communityId, onUpdate }: CardListProps) {
  const [cards, setCards] = useState<LoyaltyCard[]>([]);
  const [showCreate, setShowCreate] = useState(false);
  const [loading, setLoading] = useState(true);
  const [newCard, setNewCard] = useState({
    title: '',
    totalStamps: 10,
    reward: '',
    color: '#f43f5e',
    icon: 'Zap'
  });

  const colors = ['#f43f5e', '#8b5cf6', '#3b82f6', '#10b981', '#f59e0b'];

  useEffect(() => {
    fetchCards();
  }, [communityId]);

  const fetchCards = async () => {
    const token = localStorage.getItem('token');
    try {
      const res = await fetch(`${API_URL}/api/communities/${communityId}/cards`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      setCards(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const token = localStorage.getItem('token');
    try {
      const res = await fetch(`${API_URL}/api/cards`, {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ ...newCard, communityId })
      });
      if (res.ok) {
        setShowCreate(false);
        fetchCards();
        onUpdate?.();
      }
    } catch (err) {
      console.error(err);
    }
  };

  if (loading) return null;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-bold text-neutral-500 uppercase tracking-widest">Cartões de Fidelidade</h3>
        <button 
          onClick={() => setShowCreate(true)}
          className="text-rose-500 text-xs font-bold flex items-center gap-1"
        >
          <Plus className="w-4 h-4" /> Novo Cartão
        </button>
      </div>

      <div className="space-y-3">
        {cards.map(card => (
          <div key={card.id} className="bg-neutral-900 border border-white/5 rounded-2xl p-4 flex items-center gap-4">
            <div 
              className="w-12 h-12 rounded-xl flex items-center justify-center shadow-lg"
              style={{ backgroundColor: card.color }}
            >
              <Zap className="w-6 h-6 text-white fill-white" />
            </div>
            <div className="flex-1">
              <h4 className="font-bold">{card.title}</h4>
              <p className="text-xs text-neutral-500">{card.total_stamps} Carimbos • {card.reward}</p>
            </div>
            <ChevronRight className="w-5 h-5 text-neutral-700" />
          </div>
        ))}
        {cards.length === 0 && (
          <div className="text-center py-8 bg-neutral-900/30 border border-dashed border-white/5 rounded-2xl">
            <p className="text-neutral-600 text-xs">Ainda sem cartões para este grupo</p>
          </div>
        )}
      </div>

      <AnimatePresence>
        {showCreate && (
          <div className="fixed inset-0 z-[110] flex items-end sm:items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowCreate(false)}
              className="absolute inset-0 bg-black/80 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              className="relative w-full max-w-md bg-neutral-900 rounded-t-[40px] sm:rounded-[40px] p-8 border-t sm:border border-white/10 shadow-2xl"
            >
              <div className="flex items-center justify-between mb-8">
                <h3 className="text-2xl font-bold">Criar Cartão</h3>
                <button onClick={() => setShowCreate(false)} className="p-2 bg-neutral-800 rounded-full text-neutral-400">
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleCreate} className="space-y-6">
                <div className="space-y-2">
                  <label className="text-[10px] font-bold text-neutral-500 uppercase tracking-widest ml-1">Título do Cartão</label>
                  <input 
                    type="text"
                    required
                    placeholder="ex: Cartão 10 Aulas"
                    className="w-full bg-black/40 border border-white/5 rounded-2xl py-4 px-5 text-white placeholder:text-neutral-700 focus:outline-none focus:ring-2 focus:ring-rose-500/50 transition-all"
                    value={newCard.title}
                    onChange={e => setNewCard({ ...newCard, title: e.target.value })}
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="text-[10px] font-bold text-neutral-500 uppercase tracking-widest ml-1">Carimbos</label>
                    <input 
                      type="number"
                      required
                      min="1"
                      max="35"
                      className="w-full bg-black/40 border border-white/5 rounded-2xl py-4 px-5 text-white focus:outline-none focus:ring-2 focus:ring-rose-500/50 transition-all"
                      value={newCard.totalStamps}
                      onChange={e => setNewCard({ ...newCard, totalStamps: parseInt(e.target.value) })}
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-bold text-neutral-500 uppercase tracking-widest ml-1">Cor</label>
                    <div className="flex gap-2 py-2">
                      {colors.map(c => (
                        <button 
                          key={c}
                          type="button"
                          onClick={() => setNewCard({ ...newCard, color: c })}
                          className={`w-8 h-8 rounded-full transition-all ${newCard.color === c ? 'ring-2 ring-white ring-offset-2 ring-offset-neutral-900 scale-110' : 'opacity-50 hover:opacity-100'}`}
                          style={{ backgroundColor: c }}
                        />
                      ))}
                    </div>
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-[10px] font-bold text-neutral-500 uppercase tracking-widest ml-1">Prémio</label>
                  <input 
                    type="text"
                    required
                    placeholder="ex: 1 Aula Grátis"
                    className="w-full bg-black/40 border border-white/5 rounded-2xl py-4 px-5 text-white placeholder:text-neutral-700 focus:outline-none focus:ring-2 focus:ring-rose-500/50 transition-all"
                    value={newCard.reward}
                    onChange={e => setNewCard({ ...newCard, reward: e.target.value })}
                  />
                </div>

                <button 
                  type="submit"
                  className="w-full bg-rose-500 hover:bg-rose-600 text-white font-bold py-4 rounded-2xl shadow-lg shadow-rose-500/20 transition-all"
                >
                  Criar Cartão de Fidelidade
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

