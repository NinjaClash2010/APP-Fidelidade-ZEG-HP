import React, { useState, useEffect, useRef } from 'react';
import { Html5Qrcode, Html5QrcodeSupportedFormats } from 'html5-qrcode';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Camera, 
  Zap, 
  Trophy, 
  X, 
  CheckCircle2, 
  AlertCircle,
  RefreshCw,
  FlipHorizontal,
  Loader2
} from 'lucide-react';
import { User } from '../types';
import { API_URL } from '../config';

interface ScannerProps {
  user: User;
}

export default function Scanner({ user }: ScannerProps) {
  const [mode, setMode] = useState<'stamp' | 'reward'>('stamp');
  const [result, setResult] = useState<{ success: boolean; message: string } | null>(null);
  const [isScanning, setIsScanning] = useState(false);
  const [isInitializing, setIsInitializing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const scannerRef = useRef<Html5Qrcode | null>(null);
  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');

  const startScanner = async () => {
    if (scannerRef.current?.isScanning) return;
    
    setIsInitializing(true);
    setError(null);
    
    // Small delay to ensure the DOM element #reader is fully rendered and visible
    await new Promise(resolve => setTimeout(resolve, 300));

    try {
      if (!scannerRef.current) {
        scannerRef.current = new Html5Qrcode("reader");
      }
      
      await scannerRef.current.start(
        { facingMode: facingMode },
        {
          fps: 10,
          qrbox: { width: 250, height: 250 },
        },
        onScanSuccess,
        onScanFailure
      );
      setIsScanning(true);
    } catch (err: any) {
      console.error("Failed to start scanner:", err);
      let userMessage = "Não foi possível aceder à câmara.";
      
      if (err.name === 'NotAllowedError' || err.toString().includes('NotAllowedError')) {
        userMessage = "Acesso negado. Por favor, autoriza a câmara no teu navegador ou tenta abrir a app num novo separador.";
      } else if (err.name === 'NotFoundError' || err.toString().includes('NotFoundError')) {
        userMessage = "Nenhuma câmara detetada. Verifica se a câmara está ligada.";
      } else if (err.name === 'NotReadableError' || err.toString().includes('NotReadableError')) {
        userMessage = "A câmara está a ser usada por outra aplicação ou o navegador bloqueou o acesso.";
      }
      
      setError(userMessage);
    } finally {
      setIsInitializing(false);
    }
  };

  const stopScanner = async () => {
    if (scannerRef.current && scannerRef.current.isScanning) {
      try {
        await scannerRef.current.stop();
        setIsScanning(false);
      } catch (err) {
        console.error("Failed to stop scanner:", err);
      }
    }
  };

  const toggleCamera = async () => {
    const newMode = facingMode === 'environment' ? 'user' : 'environment';
    setFacingMode(newMode);
    if (isScanning) {
      await stopScanner();
      // Small delay to ensure camera is released
      setTimeout(startScanner, 100);
    }
  };

  useEffect(() => {
    // Start scanner on mount
    startScanner();
    
    return () => {
      stopScanner();
    };
  }, []);

  async function onScanSuccess(decodedText: string) {
    await stopScanner();
    
    const token = localStorage.getItem('token');
    const endpoint = `${API_URL}${mode === 'stamp' ? '/api/stamps/add' : '/api/rewards/redeem'}`;
    
    try {
      let body;
      if (mode === 'stamp') {
        const [studentId, cardId] = decodedText.split(':');
        body = { studentId: parseInt(studentId), cardId: parseInt(cardId) };
      } else {
        body = { qrToken: decodedText };
      }

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify(body)
      });
      
      const data = await res.json();
      if (res.ok) {
        setResult({ 
          success: true, 
          message: mode === 'stamp' ? 'Carimbo aplicado com sucesso!' : `Prémio resgatado: ${data.reward}` 
        });
      } else {
        setResult({ success: false, message: data.error });
      }
    } catch (err) {
      setResult({ success: false, message: 'Falha no processamento. Tenta novamente.' });
    }
  }

  function onScanFailure(error: any) {
    // Ignore scan failures (usually just "no QR code in frame")
  }

  const resetScanner = () => {
    setResult(null);
    startScanner();
  };

  const openInNewTab = () => {
    window.open(window.location.href, '_blank');
  };

  return (
    <motion.div 
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="space-y-6"
    >
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold">Scanner</h2>
        <div className="flex gap-2 p-1 bg-neutral-900 rounded-xl border border-white/5">
          <button 
            onClick={() => setMode('stamp')}
            className={`px-4 py-2 rounded-lg text-xs font-bold transition-all ${mode === 'stamp' ? 'bg-rose-500 text-white' : 'text-neutral-500'}`}
          >
            Carimbos
          </button>
          <button 
            onClick={() => setMode('reward')}
            className={`px-4 py-2 rounded-lg text-xs font-bold transition-all ${mode === 'reward' ? 'bg-rose-500 text-white' : 'text-neutral-500'}`}
          >
            Prémios
          </button>
        </div>
      </div>

      <div className="relative aspect-square w-full max-w-sm mx-auto bg-neutral-900 rounded-3xl border border-white/5 overflow-hidden shadow-2xl">
        <div id="reader" className={`w-full h-full ${!isScanning ? 'hidden' : ''}`}></div>
        
        <AnimatePresence>
          {!isScanning && !result && (
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center bg-neutral-900"
            >
              {isInitializing ? (
                <div className="space-y-4">
                  <Loader2 className="w-12 h-12 text-rose-500 animate-spin mx-auto" />
                  <p className="text-neutral-400 text-sm">A iniciar câmara...</p>
                </div>
              ) : error ? (
                <div className="space-y-6">
                  <div className="w-16 h-16 bg-rose-500/20 rounded-full flex items-center justify-center mx-auto">
                    <AlertCircle className="w-8 h-8 text-rose-500" />
                  </div>
                  <div className="space-y-2">
                    <h3 className="text-lg font-bold text-white">Bloqueio de Segurança</h3>
                    <p className="text-neutral-400 text-xs leading-relaxed px-4">
                      O modo de "Pré-visualização" do AI Studio restringe o acesso à câmara. Para usar o scanner, precisas de abrir a app num separador dedicado.
                    </p>
                  </div>
                  
                  <div className="flex flex-col gap-3 w-full">
                    <button 
                      onClick={openInNewTab}
                      className="bg-rose-500 text-white px-6 py-4 rounded-2xl font-bold text-sm hover:bg-rose-600 transition-all shadow-lg shadow-rose-500/20 flex items-center justify-center gap-2"
                    >
                      <Zap className="w-5 h-5 fill-white" /> Abrir App Completa
                    </button>
                    
                    <button 
                      onClick={() => {
                        navigator.clipboard.writeText(window.location.href);
                        alert("Link copiado! Cola-o num novo separador.");
                      }}
                      className="bg-neutral-800 text-neutral-300 px-6 py-3 rounded-xl font-bold text-xs hover:bg-neutral-700 transition-colors"
                    >
                      Copiar Link da App
                    </button>

                    <button 
                      onClick={startScanner}
                      className="text-neutral-600 text-[10px] font-bold uppercase tracking-widest hover:text-neutral-400 transition-colors pt-2"
                    >
                      Tentar Novamente Aqui
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="w-16 h-16 bg-neutral-800 rounded-full flex items-center justify-center mx-auto">
                    <Camera className="w-8 h-8 text-neutral-500" />
                  </div>
                  <p className="text-neutral-400 text-sm">A câmara está desligada</p>
                  <button 
                    onClick={startScanner}
                    className="mt-4 bg-white text-black px-6 py-2 rounded-xl font-bold text-sm hover:bg-neutral-200 transition-colors"
                  >
                    Ligar Câmara
                  </button>
                </div>
              )}
            </motion.div>
          )}

          {result && (
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="absolute inset-0 flex flex-col items-center justify-center p-8 text-center bg-neutral-900"
            >
              {result.success ? (
                <div className="space-y-4">
                  <div className="w-20 h-20 bg-emerald-500/20 rounded-full flex items-center justify-center mx-auto">
                    <CheckCircle2 className="w-12 h-12 text-emerald-500" />
                  </div>
                  <h3 className="text-xl font-bold text-white">Sucesso!</h3>
                  <p className="text-neutral-400 text-sm">{result.message}</p>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="w-20 h-20 bg-rose-500/20 rounded-full flex items-center justify-center mx-auto">
                    <AlertCircle className="w-12 h-12 text-rose-500" />
                  </div>
                  <h3 className="text-xl font-bold text-white">Erro</h3>
                  <p className="text-neutral-400 text-sm">{result.message}</p>
                </div>
              )}
              
              <button 
                onClick={resetScanner}
                className="mt-8 bg-white text-black px-6 py-3 rounded-xl font-bold flex items-center gap-2 mx-auto hover:bg-neutral-200 transition-colors"
              >
                <RefreshCw className="w-5 h-5" /> Ler Novamente
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        {isScanning && (
          <div className="absolute bottom-4 right-4 z-10">
            <button 
              onClick={toggleCamera}
              className="p-3 bg-black/50 backdrop-blur-md border border-white/10 rounded-full text-white hover:bg-black/70 transition-colors"
            >
              <FlipHorizontal className="w-5 h-5" />
            </button>
          </div>
        )}
      </div>

      <div className="bg-neutral-900/50 border border-white/5 rounded-2xl p-4 flex items-center gap-4">
        <div className="w-10 h-10 bg-black/40 rounded-xl flex items-center justify-center">
          <Camera className="w-5 h-5 text-neutral-500" />
        </div>
        <p className="text-xs text-neutral-500 leading-relaxed">
          Posiciona o código QR do aluno dentro do quadrado para processar automaticamente o {mode === 'stamp' ? 'carimbo' : 'prémio'}.
        </p>
      </div>
    </motion.div>
  );
}
