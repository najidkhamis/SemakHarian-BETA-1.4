import {
  createContext,
  ReactNode,
  useContext,
  useEffect,
  useState,
} from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  User,
} from 'firebase/auth';
import { auth, googleProvider } from '../firebase';

interface FirebaseAuthContextValue {
  authReady: boolean;
  user: User | null;
  authLoading: boolean;
  authError: string | null;
  signInWithGoogle: () => Promise<void>;
  signOutUser: () => Promise<void>;
  clearAuthError: () => void;
}

const FirebaseAuthContext = createContext<FirebaseAuthContextValue | null>(
  null
);

export function FirebaseProvider({ children }: { children: ReactNode }) {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
    });
    return unsubscribe;
  }, []);

  async function signInWithGoogle() {
    setAuthError(null);
    setAuthLoading(true);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (error) {
      const code =
        typeof error === 'object' && error !== null && 'code' in error
          ? String((error as { code?: unknown }).code)
          : '';
      if (code === 'auth/popup-closed-by-user') {
        setAuthError('Tetingkap log masuk ditutup sebelum selesai.');
      } else if (code === 'auth/popup-blocked') {
        setAuthError(
          'Pelayar menyekat tetingkap timbul. Sila benarkan tetingkap timbul dan cuba lagi.'
        );
      } else {
        setAuthError('Log masuk Google gagal. Sila cuba sebentar lagi.');
      }
    } finally {
      setAuthLoading(false);
    }
  }

  async function signOutUser() {
    setAuthError(null);
    try {
      await signOut(auth);
    } catch {
      setAuthError('Gagal log keluar. Sila cuba lagi.');
    }
  }

  function clearAuthError() {
    setAuthError(null);
  }

  return (
    <FirebaseAuthContext.Provider
      value={{
        authReady,
        user,
        authLoading,
        authError,
        signInWithGoogle,
        signOutUser,
        clearAuthError,
      }}
    >
      {children}
    </FirebaseAuthContext.Provider>
  );
}

export function useFirebaseAuth(): FirebaseAuthContextValue {
  const ctx = useContext(FirebaseAuthContext);
  if (!ctx) {
    throw new Error('useFirebaseAuth must be used inside FirebaseProvider');
  }
  return ctx;
}
