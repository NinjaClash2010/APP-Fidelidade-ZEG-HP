import React, { useState } from 'react';
import { motion } from 'motion/react';
import { Zap, Mail, Lock, User as UserIcon, ArrowRight, Chrome } from 'lucide-react';
import { 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword,
  updateProfile,
  signInWithPopup,
  sendEmailVerification,
  sendPasswordResetEmail
} from 'firebase/auth';
import { auth, googleProvider } from '../lib/firebase';
import { User } from '../types';
import { API_URL } from '../config';

interface AuthProps {
  onLogin: (user: User) => void;
}

export default function Auth({ onLogin }: AuthProps) {
  const [isLogin, setIsLogin] = useState(true);
  const [role, setRole] = useState<'student' | 'instructor'>('student');
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: ''
  });
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);

  const validatePassword = (password: string) => {
    if (password.length < 6) return "A palavra-passe deve ter pelo menos 6 caracteres.";
    if (!/[A-Z]/.test(password)) return "A palavra-passe deve conter pelo menos uma letra maiúscula.";
    if (!/[0-9]/.test(password)) return "A palavra-passe deve conter pelo menos um número.";
    return null;
  };

  const syncUserWithServer = async (idToken: string, name: string, userRole: string) => {
    const res = await fetch(`${API_URL}/api/auth/sync`, {
      method: 'POST',
      headers: { 
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${idToken}`
      },
      body: JSON.stringify({ name, role: userRole })
    });

    const contentType = res.headers.get("content-type");
    let data;
    
    if (contentType && contentType.includes("application/json")) {
      data = await res.json();
    } else {
      const text = await res.text();
      throw new Error(text || `Erro do servidor (${res.status})`);
    }

    if (!res.ok) throw new Error(data.error || 'Falha na sincronização com o servidor');
    return data.user;
  };

  const handleGoogleLogin = async () => {
    setError('');
    setSuccess('');
    setLoading(true);
    try {
      const result = await signInWithPopup(auth, googleProvider);
      const idToken = await result.user.getIdToken();
      
      // For Google login, we use the student role by default if it's a new user
      // or we can let them choose, but usually it's better to default to student.
      const user = await syncUserWithServer(idToken, result.user.displayName || '', 'student');
      
      localStorage.setItem('token', idToken);
      onLogin(user);
    } catch (err: any) {
      console.error("Google Auth error:", err);
      setError("Falha ao entrar com o Google.");
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPassword = async () => {
    if (!formData.email) {
      setError("Por favor, insira o seu email primeiro.");
      return;
    }
    setLoading(true);
    setError('');
    setSuccess('');
    try {
      await sendPasswordResetEmail(auth, formData.email);
      setSuccess("Email de recuperação enviado! Verifique a sua caixa de entrada.");
    } catch (err: any) {
      setError("Erro ao enviar email de recuperação. Verifique se o email está correto.");
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setLoading(true);

    try {
      let userCredential;
      
      if (isLogin) {
        userCredential = await signInWithEmailAndPassword(auth, formData.email, formData.password);
        
        if (!userCredential.user.emailVerified) {
          setError("Por favor, verifique o seu email antes de entrar. Verifique a sua caixa de entrada.");
          setLoading(false);
          return;
        }
      } else {
        const passwordError = validatePassword(formData.password);
        if (passwordError) {
          setError(passwordError);
          setLoading(false);
          return;
        }

        userCredential = await createUserWithEmailAndPassword(auth, formData.email, formData.password);
        await updateProfile(userCredential.user, { displayName: formData.name });
        await sendEmailVerification(userCredential.user);
        
        setSuccess("Conta criada! Por favor, verifique o seu email para ativar a conta.");
        setIsLogin(true);
        setLoading(false);
        return;
      }

      const idToken = await userCredential.user.getIdToken();
      const user = await syncUserWithServer(idToken, formData.name, role);

      localStorage.setItem('token', idToken);
      onLogin(user);
    } catch (err: any) {
      console.error("Auth error:", err);
      let message = "Falha na autenticação";
      if (err.code === 'auth/user-not-found' || err.code === 'auth/wrong-password' || err.code === 'auth/invalid-credential') {
        message = "Email ou palavra-passe incorretos";
      } else if (err.code === 'auth/email-already-in-use') {
        message = "Este email já está em uso";
      } else if (err.code === 'auth/weak-password') {
        message = "A palavra-passe deve ter pelo menos 6 caracteres";
      } else if (err.code === 'auth/invalid-email') {
        message = "Email inválido";
      } else {
        message = err.message;
      }
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-neutral-950 flex flex-col items-center justify-center p-6">
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md"
      >
        <div className="flex flex-col items-center mb-10">
          <div className="w-16 h-16 bg-rose-500 rounded-2xl flex items-center justify-center mb-4 shadow-lg shadow-rose-500/20">
            <Zap className="w-10 h-10 text-white fill-white" />
          </div>
          <h1 className="text-3xl font-bold text-white tracking-tight">Zumba Escape</h1>
          <p className="text-neutral-500 font-medium">Programa de Fidelidade Digital</p>
        </div>

        <div className="bg-neutral-900/50 backdrop-blur-xl border border-white/5 rounded-3xl p-8 shadow-2xl">
          <div className="flex gap-4 mb-8 p-1 bg-black/40 rounded-xl">
            <button 
              onClick={() => { setIsLogin(true); setError(''); setSuccess(''); }}
              className={`flex-1 py-2 rounded-lg text-sm font-semibold transition-all ${isLogin ? 'bg-neutral-800 text-white shadow-lg' : 'text-neutral-500'}`}
            >
              Entrar
            </button>
            <button 
              onClick={() => { setIsLogin(false); setError(''); setSuccess(''); }}
              className={`flex-1 py-2 rounded-lg text-sm font-semibold transition-all ${!isLogin ? 'bg-neutral-800 text-white shadow-lg' : 'text-neutral-500'}`}
            >
              Registar
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            {!isLogin && (
              <>
                <div className="space-y-2">
                  <label className="text-xs font-bold text-neutral-500 uppercase tracking-widest ml-1">Tipo de Conta</label>
                  <div className="grid grid-cols-2 gap-3">
                    <button 
                      type="button"
                      onClick={() => setRole('student')}
                      className={`py-3 rounded-xl border text-sm font-medium transition-all ${role === 'student' ? 'bg-rose-500/10 border-rose-500 text-rose-500' : 'bg-neutral-800/50 border-white/5 text-neutral-400'}`}
                    >
                      Aluno
                    </button>
                    <button 
                      type="button"
                      onClick={() => setRole('instructor')}
                      className={`py-3 rounded-xl border text-sm font-medium transition-all ${role === 'instructor' ? 'bg-rose-500/10 border-rose-500 text-rose-500' : 'bg-neutral-800/50 border-white/5 text-neutral-400'}`}
                    >
                      Instrutor
                    </button>
                  </div>
                </div>
                <div className="relative">
                  <UserIcon className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-neutral-500" />
                  <input 
                    type="text"
                    placeholder="Nome Completo"
                    required
                    className="w-full bg-black/40 border border-white/5 rounded-xl py-4 pl-12 pr-4 text-white placeholder:text-neutral-600 focus:outline-none focus:ring-2 focus:ring-rose-500/50 transition-all"
                    value={formData.name}
                    onChange={e => setFormData({ ...formData, name: e.target.value })}
                  />
                </div>
              </>
            )}

            <div className="relative">
              <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-neutral-500" />
              <input 
                type="email"
                placeholder="Endereço de Email"
                required
                className="w-full bg-black/40 border border-white/5 rounded-xl py-4 pl-12 pr-4 text-white placeholder:text-neutral-600 focus:outline-none focus:ring-2 focus:ring-rose-500/50 transition-all"
                value={formData.email}
                onChange={e => setFormData({ ...formData, email: e.target.value })}
              />
            </div>

            <div className="relative">
              <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-neutral-500" />
              <input 
                type="password"
                placeholder="Palavra-passe"
                required
                className="w-full bg-black/40 border border-white/5 rounded-xl py-4 pl-12 pr-4 text-white placeholder:text-neutral-600 focus:outline-none focus:ring-2 focus:ring-rose-500/50 transition-all"
                value={formData.password}
                onChange={e => setFormData({ ...formData, password: e.target.value })}
              />
            </div>

            {isLogin && (
              <div className="flex justify-end">
                <button 
                  type="button"
                  onClick={handleForgotPassword}
                  className="text-xs font-semibold text-rose-500 hover:text-rose-400 transition-colors"
                >
                  Esqueci-me da palavra-passe
                </button>
              </div>
            )}

            {error && (
              <motion.p 
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                className="text-rose-500 text-sm font-medium text-center"
              >
                {error}
              </motion.p>
            )}

            {success && (
              <motion.p 
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                className="text-emerald-500 text-sm font-medium text-center"
              >
                {success}
              </motion.p>
            )}

            <button 
              type="submit"
              disabled={loading}
              className="w-full bg-rose-500 hover:bg-rose-600 disabled:opacity-50 text-white font-bold py-4 rounded-xl shadow-lg shadow-rose-500/20 flex items-center justify-center gap-2 transition-all group"
            >
              {loading ? 'A processar...' : (isLogin ? 'Entrar' : 'Criar Conta')}
              {!loading && <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />}
            </button>

            <div className="relative py-2">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-white/5"></div>
              </div>
              <div className="relative flex justify-center text-xs uppercase">
                <span className="bg-neutral-900 px-2 text-neutral-500 font-bold tracking-widest">Ou continuar com</span>
              </div>
            </div>

            <button 
              type="button"
              onClick={handleGoogleLogin}
              disabled={loading}
              className="w-full bg-white/5 hover:bg-white/10 border border-white/5 text-white font-semibold py-4 rounded-xl flex items-center justify-center gap-3 transition-all"
            >
              <Chrome className="w-5 h-5" />
              Google
            </button>
          </form>
        </div>
      </motion.div>
    </div>
  );
}
