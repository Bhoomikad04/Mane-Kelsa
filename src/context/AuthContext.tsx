import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { User, onAuthStateChanged, signInWithPopup, GoogleAuthProvider, signOut, RecaptchaVerifier, signInWithPhoneNumber, ConfirmationResult, deleteUser } from 'firebase/auth';
import { auth } from '../lib/firebase';

interface AuthContextType {
  user: User | null;
  loading: boolean;
  signIn: () => Promise<void>;
  signInWithPhone: (phoneNumber: string) => Promise<void>;
  verifyOtp: (otp: string) => Promise<void>;
  logout: () => Promise<void>;
  deleteAccount: () => Promise<void>;
  confirmationResult: ConfirmationResult | null;
  resetPhoneAuth: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [confirmationResult, setConfirmationResult] = useState<ConfirmationResult | null>(null);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setUser(user);
      setLoading(false);
    });
    return unsubscribe;
  }, []);

  const signIn = async () => {
    try {
      const provider = new GoogleAuthProvider();
      await signInWithPopup(auth, provider);
    } catch (error: any) {
      if (error.code === 'auth/popup-closed-by-user' || error.code === 'auth/user-cancelled') {
        console.log('Sign-in process was cancelled by the user.');
      } else {
        console.error('Sign-in error:', error);
      }
    }
  };

  const signInWithPhone = async (phoneNumber: string) => {
    try {
      const recaptchaVerifier = new RecaptchaVerifier(auth, 'recaptcha-container', {
        size: 'invisible'
      });
      const result = await signInWithPhoneNumber(auth, phoneNumber, recaptchaVerifier);
      setConfirmationResult(result);
    } catch (error) {
      console.error('Phone sign-in error:', error);
      throw error;
    }
  };

  const verifyOtp = async (otp: string) => {
    if (!confirmationResult) return;
    try {
      await confirmationResult.confirm(otp);
    } catch (error) {
      console.error('OTP verification error:', error);
      throw error;
    }
  };

  const resetPhoneAuth = () => {
    setConfirmationResult(null);
  };

  const logout = async () => {
    await signOut(auth);
    setConfirmationResult(null);
  };

  const deleteAccount = async () => {
    if (!auth.currentUser) return;
    try {
      await deleteUser(auth.currentUser);
      setConfirmationResult(null);
    } catch (error: any) {
      if (error.code === 'auth/requires-recent-login') {
        alert('Please login again to delete your account.');
        await logout();
      } else {
        console.error('Delete account error:', error);
        throw error;
      }
    }
  };

  return (
    <AuthContext.Provider value={{ user, loading, signIn, signInWithPhone, verifyOtp, logout, deleteAccount, confirmationResult, resetPhoneAuth }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider');
  return context;
}
