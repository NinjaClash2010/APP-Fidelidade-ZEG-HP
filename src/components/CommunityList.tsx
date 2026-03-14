import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Plus, 
  Users, 
  Search, 
  ChevronRight, 
  X, 
  Link as LinkIcon,
  MessageSquare,
  Image as ImageIcon
} from 'lucide-react';
import { User, Community, LoyaltyCard } from '../types';
import { API_URL } from '../config';
import CardList from './CardList';

interface CommunityListProps {
  user: User;
  communities?: Community[];
  onUpdate?: (communities: Community[]) => void;
}

export default function CommunityList({ user, communities = [], onUpdate }: CommunityListProps) {
  const [showCreate, setShowCreate] = useState(false);
  const [showJoin, setShowJoin] = useState(false);
  const [inviteCode, setInviteCode] = useState('');
  const [newCommunity, setNewCommunity] = useState({ name: '', description: '' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState<string | null>(null);

  const copyJoinLink = (code: string) => {
    const link = `${window.location.origin}?join=${code}`;
    navigator.clipboard.writeText(link);
    setCopied(code);
    setTimeout(() => setCopied(null), 2000);
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    const token = localStorage.getItem('token');
    try {
      const res = await fetch(`${API_URL}/api/communities`, {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify(newCommunity)
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      
      const updated = [...communities, { ...newCommunity, id: data.id, invite_code: data.inviteCode, instructor_id: user.id }];
      onUpdate?.(updated);
      setShowCreate(false);
      setNewCommunity({ name: '', description: '' });
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleJoin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    const token = localStorage.getItem('token');
    try {
      const res = await fetch(`${API_URL}/api/communities/join`, {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ inviteCode: inviteCode.toUpperCase() })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      
      setShowJoin(false);
      setInviteCode('');
      // In a real app, we'd refetch or update state here
      window.location.reload(); 
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold">Grupos</h2>
        {user.role === 'instructor' ? (
          <button 
            onClick={() => setShowCreate(true)}
            className="bg-rose-500 text-white p-2 rounded-xl shadow-lg shadow-rose-500/20"
          >
            <Plus className="w-6 h-6" />
          </button>
        ) : (
          <button 
            onClick={() => setShowJoin(true)}
            className="bg-rose-500 text-white px-4 py-2 rounded-xl text-xs font-bold shadow-lg shadow-rose-500/20 flex items-center gap-2"
          >
            <LinkIcon className="w-4 h-4" /> Aderir a Grupo
          </button>
        )}
      </div>

      <div className="relative">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-neutral-500" />
        <input 
          type="text"
          placeholder="Procurar grupos..."
          className="w-full bg-neutral-900 border border-white/5 rounded-2xl py-4 pl-12 pr-4 text-white placeholder:text-neutral-600 focus:outline-none focus:ring-2 focus:ring-rose-500/50 transition-all"
        />
      </div>

      <div className="space-y-4">
        {communities.map(comm => (
          <div key={comm.id} className="bg-neutral-900 border border-white/5 rounded-3xl p-5 flex items-center gap-4 group hover:border-rose-500/30 transition-all cursor-pointer">
            <div className="w-16 h-16 bg-neutral-800 rounded-2xl flex items-center justify-center font-bold text-2xl text-rose-500 group-hover:scale-105 transition-transform">
              {comm.name.substring(0, 2).toUpperCase()}
            </div>
            <div className="flex-1">
              <h4 className="font-bold text-lg">{comm.name}</h4>
              <p className="text-xs text-neutral-500 line-clamp-1">{comm.description || 'Sem descrição'}</p>
              <div className="flex items-center gap-3 mt-2">
                <span className="text-[10px] font-bold text-rose-500 bg-rose-500/10 px-2 py-0.5 rounded uppercase tracking-wider">
                  {comm.invite_code}
                </span>
                <span className="text-[10px] text-neutral-600 font-medium uppercase tracking-widest flex items-center gap-1">
                  <Users className="w-3 h-3" /> {comm.member_count || 0} Membros
                </span>
                {user.role === 'instructor' && (
                  <button 
                    onClick={(e) => {
                      e.stopPropagation();
                      copyJoinLink(comm.invite_code);
                    }}
                    className="flex items-center gap-1 text-[10px] font-bold text-emerald-500 bg-emerald-500/10 px-2 py-0.5 rounded uppercase tracking-wider hover:bg-emerald-500/20 transition-all"
                  >
                    <LinkIcon className="w-3 h-3" /> {copied === comm.invite_code ? 'Copiado!' : 'Copiar Link'}
                  </button>
                )}
              </div>
            </div>
            <ChevronRight className="w-6 h-6 text-neutral-700 group-hover:text-rose-500 group-hover:translate-x-1 transition-all" />
          </div>
        ))}
        
        {/* Selected Community Details (Instructor only) */}
        {user.role === 'instructor' && communities.length > 0 && (
          <div className="mt-8 space-y-6">
            <div className="h-px bg-white/5" />
            <h3 className="text-lg font-bold">Gerir Grupo Ativo</h3>
            <CardList user={user} communityId={communities[0].id} />
          </div>
        )}

        {communities.length === 0 && (
          <div className="text-center py-20 bg-neutral-900/50 border border-dashed border-white/10 rounded-[40px]">
            <Users className="w-16 h-16 text-neutral-800 mx-auto mb-4" />
            <p className="text-neutral-500 font-medium">Nenhum grupo encontrado</p>
            <p className="text-xs text-neutral-600 mt-1">Começa por criar ou aderir a uma comunidade</p>
          </div>
        )}
      </div>

      {/* Create Modal */}
      <AnimatePresence>
        {showCreate && (
          <div className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center p-4">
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
                <h3 className="text-2xl font-bold">Novo Grupo</h3>
                <button onClick={() => setShowCreate(false)} className="p-2 bg-neutral-800 rounded-full text-neutral-400">
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleCreate} className="space-y-6">
                <div className="space-y-2">
                  <label className="text-[10px] font-bold text-neutral-500 uppercase tracking-widest ml-1">Nome do Grupo</label>
                  <input 
                    type="text"
                    required
                    placeholder="ex: Zumba Escape Porto"
                    className="w-full bg-black/40 border border-white/5 rounded-2xl py-4 px-5 text-white placeholder:text-neutral-700 focus:outline-none focus:ring-2 focus:ring-rose-500/50 transition-all"
                    value={newCommunity.name}
                    onChange={e => setNewCommunity({ ...newCommunity, name: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-bold text-neutral-500 uppercase tracking-widest ml-1">Descrição</label>
                  <textarea 
                    placeholder="Diz aos teus alunos do que se trata este grupo..."
                    rows={3}
                    className="w-full bg-black/40 border border-white/5 rounded-2xl py-4 px-5 text-white placeholder:text-neutral-700 focus:outline-none focus:ring-2 focus:ring-rose-500/50 transition-all resize-none"
                    value={newCommunity.description}
                    onChange={e => setNewCommunity({ ...newCommunity, description: e.target.value })}
                  />
                </div>
                
                {error && <p className="text-rose-500 text-xs font-bold text-center">{error}</p>}

                <button 
                  type="submit"
                  disabled={loading}
                  className="w-full bg-rose-500 hover:bg-rose-600 disabled:opacity-50 text-white font-bold py-4 rounded-2xl shadow-lg shadow-rose-500/20 transition-all"
                >
                  {loading ? 'A criar...' : 'Criar Grupo'}
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Join Modal */}
      <AnimatePresence>
        {showJoin && (
          <div className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowJoin(false)}
              className="absolute inset-0 bg-black/80 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              className="relative w-full max-w-md bg-neutral-900 rounded-t-[40px] sm:rounded-[40px] p-8 border-t sm:border border-white/10 shadow-2xl"
            >
              <div className="flex items-center justify-between mb-8">
                <h3 className="text-2xl font-bold">Aderir a Grupo</h3>
                <button onClick={() => setShowJoin(false)} className="p-2 bg-neutral-800 rounded-full text-neutral-400">
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleJoin} className="space-y-6">
                <div className="space-y-2 text-center">
                  <p className="text-neutral-400 text-sm mb-6">Introduz o código de 6 dígitos fornecido pelo teu instrutor.</p>
                  <input 
                    type="text"
                    required
                    maxLength={6}
                    placeholder="ABC123"
                    className="w-full bg-black/40 border border-white/5 rounded-2xl py-6 px-5 text-center text-3xl font-bold tracking-[0.5em] text-rose-500 placeholder:text-neutral-800 focus:outline-none focus:ring-2 focus:ring-rose-500/50 transition-all uppercase"
                    value={inviteCode}
                    onChange={e => setInviteCode(e.target.value)}
                  />
                </div>
                
                {error && <p className="text-rose-500 text-xs font-bold text-center">{error}</p>}

                <button 
                  type="submit"
                  disabled={loading}
                  className="w-full bg-rose-500 hover:bg-rose-600 disabled:opacity-50 text-white font-bold py-4 rounded-2xl shadow-lg shadow-rose-500/20 transition-all"
                >
                  {loading ? 'A entrar...' : 'Aderir Agora'}
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
