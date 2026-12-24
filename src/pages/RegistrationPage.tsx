import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { useAppContext } from '../context/AppContext';
import { User as UserIcon, ArrowRight } from 'lucide-react';
import { useDragToScroll } from '../hooks/useDragToScroll';
import { auth, db } from '../lib/firebase';
import { collection, doc, query, where, getDocs, setDoc } from 'firebase/firestore';
import { 
  signInAnonymously,
  updateProfile,
  setPersistence,
  browserLocalPersistence,
  browserSessionPersistence
} from 'firebase/auth';

interface RegistrationPageProps {
  onComplete: () => void;
}

const RegistrationPage: React.FC<RegistrationPageProps> = ({ onComplete }) => {
  const { setUser, playClick, t } = useAppContext();
  const scrollRef = useDragToScroll();
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);

  // Pre-fill name if remembered
  useEffect(() => {
    const savedName = localStorage.getItem('remembered_name');
    if (savedName) {
      setName(savedName);
      setRememberMe(true);
    }
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isLoading) return;
    
    const trimmedName = name.trim();
    if (!trimmedName) {
      setError('Please enter a player name');
      return;
    }

    playClick();
    setError('');

    if (import.meta.env.VITE_WEB_DEMO === 'true') {
      if (rememberMe) {
        localStorage.setItem('remembered_name', trimmedName);
      } else {
        localStorage.removeItem('remembered_name');
      }
      setUser({ name: trimmedName, email: '' });
      onComplete();
      return;
    }

    setIsLoading(true);

    const completeLocally = () => {
      if (rememberMe) {
        localStorage.setItem('remembered_name', trimmedName);
      } else {
        localStorage.removeItem('remembered_name');
      }
      setUser({ name: trimmedName, email: '' });
      onComplete();
    };

    try {
      // Guard Firebase/Firestore with a 4.5s timeout so restricted/slow review networks never freeze registration
      const authFlow = async () => {
        await setPersistence(auth, rememberMe ? browserLocalPersistence : browserSessionPersistence);
        const firebaseUser = auth.currentUser || (await signInAnonymously(auth)).user;

        const profilesRef = collection(db, 'public_profiles');
        const lowerName = trimmedName.toLowerCase();
        const [exactSnap, lowerSnap] = await Promise.all([
          getDocs(query(profilesRef, where('name', '==', trimmedName))),
          getDocs(query(profilesRef, where('nameLower', '==', lowerName))),
        ]);
        const takenByOther =
          exactSnap.docs.some(d => d.id !== firebaseUser.uid) ||
          lowerSnap.docs.some(d => d.id !== firebaseUser.uid);

        if (takenByOther) {
          return 'TAKEN' as const;
        }

        await updateProfile(firebaseUser, { displayName: trimmedName });
        await setDoc(
          doc(db, 'public_profiles', firebaseUser.uid),
          { name: trimmedName, nameLower: lowerName, avatarIndex: 0, updatedAt: Date.now() },
          { merge: true }
        );
        await setDoc(
          doc(db, 'users', firebaseUser.uid),
          { name: trimmedName },
          { merge: true }
        );
        return 'OK' as const;
      };

      const timeoutPromise = new Promise<'TIMEOUT'>((resolve) =>
        setTimeout(() => resolve('TIMEOUT'), 4500)
      );

      const outcome = await Promise.race([authFlow(), timeoutPromise]);

      if (outcome === 'TAKEN') {
        setError('This name is already taken. Please choose another one.');
        setIsLoading(false);
        return;
      }

      completeLocally();
    } catch (err: any) {
      console.warn('Auth fallback to local profile:', err);
      // Never block user entry if Firebase/network is unreachable on test devices
      completeLocally();
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div
      ref={scrollRef}
      className="h-full w-full flex flex-col bg-emerald-50 px-8 py-12 pb-24 overflow-y-auto select-none"
    >
      <div className="flex flex-col items-center mb-10 pt-10">
        <h1
          className="text-4xl font-cooper text-emerald-500 text-center leading-tight drop-shadow-xl"
          style={{
            textShadow: '3px 3px 0 #fff, -1px -1px 0 #fff, 1px -1px 0 #fff, -1px 1px 0 #fff, 1px 1px 0 #fff'
          }}
        >
          LUCKY OR NOT
        </h1>
        <p className="text-slate-500 font-bold text-center mt-3 text-sm italic">
          {t('splash.tagline')}
        </p>
      </div>

      <form onSubmit={handleSubmit} className={`flex flex-col gap-6 ${isLoading ? 'opacity-70 pointer-events-none' : ''}`}>
        
        <div className="flex flex-col gap-1.5">
          <label className="text-xs font-bold text-slate-400 uppercase tracking-widest ml-1">{t('register.playerName')}</label>
          <div className="relative">
            <UserIcon className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={t('register.placeholder')}
              disabled={isLoading}
              className="w-full bg-white border border-slate-100 rounded-2xl py-4 pl-12 pr-4 font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all"
            />
          </div>
        </div>

        <div className="flex items-center gap-2 ml-1">
          <label className="relative flex items-center cursor-pointer group">
            <input
              type="checkbox"
              checked={rememberMe}
              onChange={(e) => setRememberMe(e.target.checked)}
              className="sr-only"
            />
            <div className={`w-10 h-5 rounded-full transition-colors ${rememberMe ? 'bg-emerald-500' : 'bg-slate-200'}`}>
              <div className={`absolute top-0.5 left-0.5 w-4 h-4 bg-white rounded-full transition-transform ${rememberMe ? 'translate-x-5' : 'translate-x-0'} shadow-sm`}></div>
            </div>
            <span className="ml-3 text-sm font-bold text-slate-500 group-hover:text-slate-700 transition-colors">{t('register.rememberMe')}</span>
          </label>
        </div>

        {error && (
          <motion.p 
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-red-500 text-sm font-bold text-center bg-red-50 p-3 rounded-xl border border-red-100"
          >
            {error}
          </motion.p>
        )}

        <button
          type="submit"
          disabled={isLoading}
          className="mt-2 w-full bg-emerald-500 text-white py-5 rounded-3xl font-black text-lg shadow-xl shadow-emerald-500/20 hover:bg-emerald-600 transition-all flex items-center justify-center gap-2 group active:scale-95 disabled:bg-slate-300 disabled:shadow-none"
        >
          {isLoading ? (
            <div className="w-6 h-6 border-4 border-white/30 border-t-white rounded-full animate-spin"></div>
          ) : (
            <>
              {t('register.start')}
              <ArrowRight className="group-hover:translate-x-1 transition-transform" size={20} />
            </>
          )}
        </button>

      </form>

      <p className="mt-auto text-center text-slate-400 text-xs font-medium">
        By continuing, you agree to our Terms of Service and Privacy Policy.
      </p>
    </div>
  );
};

export default RegistrationPage;

