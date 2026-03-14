import React, { useState, useEffect } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { motion } from 'motion/react';
import { 
  QrCode, 
  Shield, 
  RefreshCw, 
  Info,
  ChevronDown
} from 'lucide-react';
import { User, LoyaltyCard } from '../types';
import { API_URL } from '../config';

interface QRDisplayProps {
  user: User;
}

export default function QRDisplay({ user }: QRDisplayProps) {
  const [cards, setCards] = useState<LoyaltyCard[]>([]);
  const [selectedCard, setSelectedCard] = useState<LoyaltyCard | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchCards = async () => {
      const token = localStorage.getItem('token');
      try {
        const res = await fetch(`${API_URL}/api/student/cards`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        const data = await res.json();
        setCards(data);
        if (data.length > 0) setSelectedCard(data[0]);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchCards();
  }, []);

  if (loading) return null;

  return (
    <motion.div 
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      className="space-y-8"
    >
      <div className="text-center space-y-2">
        <h2 className="text-2xl font-bold">O meu Código QR</h2>
        <p className="text-neutral-500 text-sm">Mostra este código ao teu instrutor para receberes um carimbo</p>
      </div>

      {/* Card Selector */}
      <div className="space-y-3">
        <label className="text-[10px] font-bold text-neutral-500 uppercase tracking-widest ml-1">Selecionar Cartão</label>
        <div className="relative">
          <select 
            className="w-full bg-neutral-900 border border-white/5 rounded-2xl py-4 px-5 text-white appearance-none focus:outline-none focus:ring-2 focus:ring-rose-500/50 transition-all"
            value={selectedCard?.id || ''}
            onChange={(e) => setSelectedCard(cards.find(c => c.id === parseInt(e.target.value)) || null)}
          >
            {cards.map(card => (
              <option key={card.id} value={card.id}>{card.title} ({card.community_name})</option>
            ))}
            {cards.length === 0 && <option value="">Sem cartões ativos</option>}
          </select>
          <ChevronDown className="absolute right-5 top-1/2 -translate-y-1/2 w-5 h-5 text-neutral-500 pointer-events-none" />
        </div>
      </div>

      {/* QR Container */}
      <div className="bg-white p-8 rounded-[40px] shadow-2xl shadow-rose-500/10 max-w-xs mx-auto aspect-square flex flex-col items-center justify-center relative group">
        {selectedCard ? (
          <>
            <QRCodeSVG 
              value={`${user.id}:${selectedCard.id}`}
              size={200}
              level="H"
              includeMargin={false}
              fgColor="#000000"
            />
            <div className="absolute inset-0 border-8 border-white rounded-[40px] pointer-events-none" />
          </>
        ) : (
          <div className="text-center space-y-4">
            <QrCode className="w-16 h-16 text-neutral-200 mx-auto" />
            <p className="text-neutral-400 text-xs font-medium px-4">Entra num grupo primeiro para gerar o teu código QR de fidelidade</p>
          </div>
        )}
      </div>

      {/* Security Info */}
      <div className="bg-neutral-900 border border-white/5 rounded-2xl p-5 flex items-start gap-4">
        <div className="w-10 h-10 bg-emerald-500/10 rounded-xl flex items-center justify-center shrink-0">
          <Shield className="w-5 h-5 text-emerald-500" />
        </div>
        <div className="space-y-1">
          <h4 className="text-sm font-bold">Identificação Segura</h4>
          <p className="text-xs text-neutral-500 leading-relaxed">
            Este código QR é único para a tua conta e para o cartão selecionado. Previne duplicações e garante que os teus carimbos são registados corretamente.
          </p>
        </div>
      </div>

      <div className="flex items-center justify-center gap-2 text-neutral-600">
        <RefreshCw className="w-4 h-4" />
        <span className="text-[10px] font-bold uppercase tracking-widest">Atualiza automaticamente</span>
      </div>
    </motion.div>
  );
}
