import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import {
  User,
  onAuthStateChanged,
  signInWithPopup,
  signOut as firebaseSignOut,
} from 'firebase/auth';
import {
  doc,
  getDoc,
  setDoc,
  updateDoc,
  serverTimestamp,
} from 'firebase/firestore';
import { auth, db, googleProvider, handleFirestoreError, OperationType } from '../lib/firebase';

export interface UserPreferences {
  displayName: string;
  customInstructions: string;
  responsePreference: string;
}

interface AuthContextValue {
  user: User | null;
  authReady: boolean;
  isSigningIn: boolean;
  authError: string | null;
  preferences: UserPreferences;
  signInWithGoogle: () => Promise<void>;
  signOut: () => Promise<void>;
  savePreferences: (prefs: UserPreferences) => Promise<void>;
  clearAuthError: () => void;
}

const DEFAULT_PREFS: UserPreferences = {
  displayName: '',
  customInstructions: '',
  responsePreference: '',
};

const AuthContext = createContext<AuthContextValue | null>(null);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [preferences, setPreferences] = useState<UserPreferences>(DEFAULT_PREFS);

  const syncUserProfile = useCallback(async (firebaseUser: User) => {
    const profilePath = `users/${firebaseUser.uid}`;
    const userRef = doc(db, 'users', firebaseUser.uid);

    try {
      const snap = await getDoc(userRef);
      if (!snap.exists()) {
        const displayName = (firebaseUser.displayName || '').slice(0, 120);
        const email = (firebaseUser.email || '').slice(0, 254);
        const photoURL = (firebaseUser.photoURL || '').slice(0, 1000);
        await setDoc(userRef, {
          uid: firebaseUser.uid,
          displayName,
          ...(email ? { email } : {}),
          ...(photoURL ? { photoURL } : {}),
          customInstructions: '',
          responsePreference: '',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        setPreferences({
          displayName,
          customInstructions: '',
          responsePreference: '',
        });
      } else {
        const data = snap.data();
        setPreferences({
          displayName: typeof data.displayName === 'string' ? data.displayName : '',
          customInstructions:
            typeof data.customInstructions === 'string' ? data.customInstructions : '',
          responsePreference:
            typeof data.responsePreference === 'string' ? data.responsePreference : '',
        });
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, profilePath);
    }
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      if (currentUser) {
        try {
          await syncUserProfile(currentUser);
        } catch (err) {
          console.error('Failed to sync user profile:', err);
        }
      } else {
        setPreferences(DEFAULT_PREFS);
      }
      setAuthReady(true);
    });

    return unsubscribe;
  }, [syncUserProfile]);

  const signInWithGoogle = useCallback(async () => {
    setAuthError(null);
    setIsSigningIn(true);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err: any) {
      const code = err?.code || '';
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        setAuthError(null);
      } else if (code === 'auth/popup-blocked') {
        setAuthError('Pop-up was blocked by your browser. Please allow pop-ups and try again.');
      } else if (code === 'auth/unauthorized-domain') {
        setAuthError('This domain is not yet authorized for Google sign-in.');
      } else {
        setAuthError('Unable to complete Google sign-in. Please try again.');
      }
    } finally {
      setIsSigningIn(false);
    }
  }, []);

  const signOut = useCallback(async () => {
    setAuthError(null);
    try {
      await firebaseSignOut(auth);
      setPreferences(DEFAULT_PREFS);
    } catch (err) {
      console.error('Sign out error:', err);
      setAuthError('Unable to sign out right now. Please try again.');
    }
  }, []);

  const savePreferences = useCallback(
    async (prefs: UserPreferences) => {
      const sanitized: UserPreferences = {
        displayName: prefs.displayName.trim().slice(0, 120),
        customInstructions: prefs.customInstructions.trim().slice(0, 2000),
        responsePreference: prefs.responsePreference.trim().slice(0, 2000),
      };
      setPreferences(sanitized);

      if (!user) return;
      const profilePath = `users/${user.uid}`;
      const userRef = doc(db, 'users', user.uid);
      try {
        await updateDoc(userRef, {
          displayName: sanitized.displayName,
          customInstructions: sanitized.customInstructions,
          responsePreference: sanitized.responsePreference,
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, profilePath);
      }
    },
    [user]
  );

  const clearAuthError = useCallback(() => setAuthError(null), []);

  return (
    <AuthContext.Provider
      value={{
        user,
        authReady,
        isSigningIn,
        authError,
        preferences,
        signInWithGoogle,
        signOut,
        savePreferences,
        clearAuthError,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
