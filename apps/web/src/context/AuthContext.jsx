import { createContext, useContext, useEffect, useState, useCallback } from "react";
import {
  onAuthStateChanged,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  sendEmailVerification,
  sendPasswordResetEmail,
  signOut,
} from "firebase/auth";
import { firebaseAuth } from "../lib/firebase";
import { api } from "../lib/apiClient";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [firebaseUser, setFirebaseUser] = useState(undefined); // undefined = loading, null = signed out
  const [profile, setProfile] = useState(null);
  const [claims, setClaims] = useState(null);
  const [loading, setLoading] = useState(true);

  const refreshSession = useCallback(async () => {
    if (!firebaseAuth.currentUser) {
      setProfile(null);
      setClaims(null);
      return;
    }
    const { profile: p, ...rest } = await api.get("/auth/session");
    setProfile(p);
    setClaims(rest);
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(firebaseAuth, async (user) => {
      setFirebaseUser(user);
      if (user) {
        try {
          await refreshSession();
        } catch {
          // Firebase Auth user exists but has no /register'd profile yet
          // (e.g. mid-signup). Leave profile null; SignupForm handles it.
        }
      } else {
        setProfile(null);
        setClaims(null);
      }
      setLoading(false);
    });
    return unsubscribe;
  }, [refreshSession]);

  const signup = async ({ email, password, fullName, phone, role }) => {
    const cred = await createUserWithEmailAndPassword(firebaseAuth, email, password);
    await sendEmailVerification(cred.user);
    await api.post("/auth/register", { fullName, phone, role });
    // Claims were just set server-side — force a fresh token before anything role-gated runs.
    await cred.user.getIdToken(true);
    await refreshSession();
    return cred.user;
  };

  const login = async ({ email, password }) => {
    const cred = await signInWithEmailAndPassword(firebaseAuth, email, password);
    await refreshSession();
    return cred.user;
  };

  const logout = () => signOut(firebaseAuth);

  const forgotPassword = (email) => sendPasswordResetEmail(firebaseAuth, email);

  const resendVerificationEmail = () =>
    firebaseAuth.currentUser ? sendEmailVerification(firebaseAuth.currentUser) : Promise.resolve();

  const value = {
    firebaseUser,
    profile,
    role: claims?.role,
    verified: claims?.verified,
    emailVerified: claims?.emailVerified,
    loading,
    signup,
    login,
    logout,
    forgotPassword,
    resendVerificationEmail,
    refreshSession,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside <AuthProvider>");
  return ctx;
}
