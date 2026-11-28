import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  type ReactNode,
} from 'react';
import type { DemoAccount, Language, UserProfile } from '../types';
import {
  fetchCurrentUser,
  logoutUser,
  getDemoAccounts,
  isDemoAccount,
  loginUser,
  loginGoogleCredential,
  registerUser,
  registerOfficialAccount,
  loginDemoAccount,
  deleteMyAccount,
  isDemoMode,
} from '../services/authService';

const PROFILE_CACHE_KEY = 'sunosaathi-profile-cache';

function readCachedProfile(): UserProfile | null {
  try {
    const raw = sessionStorage.getItem(PROFILE_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as UserProfile;
    return {
      ...parsed,
      createdAt: new Date(parsed.createdAt),
      updatedAt: new Date(parsed.updatedAt),
    };
  } catch {
    return null;
  }
}

function writeCachedProfile(profile: UserProfile | null) {
  try {
    if (!profile) {
      sessionStorage.removeItem(PROFILE_CACHE_KEY);
    } else {
      sessionStorage.setItem(PROFILE_CACHE_KEY, JSON.stringify(profile));
    }
  } catch {
    // Ignore storage errors
  }
}

interface AuthContextType {
  user: UserProfile | null;
  userProfile: UserProfile | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<UserProfile>;
  loginWithGoogle: (credential: string) => Promise<UserProfile>;
  register: (
    email: string,
    password: string,
    name: string,
    language?: Language
  ) => Promise<UserProfile>;
  registerOfficial: (params: {
    name: string;
    email: string;
    password: string;
    department: 'roads' | 'electrical' | 'water' | 'sanitation';
    portalPath: string;
    hostname: string;
  }) => Promise<UserProfile>;
  logout: () => Promise<void>;
  deleteAccount: () => Promise<void>;
  loginAsDemo: (role: 'citizen' | 'admin') => Promise<UserProfile>;
  demoAccounts: DemoAccount[];
  isDemoUser: boolean;
  demoModeEnabled: boolean;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [userProfile, setUserProfile] = useState<UserProfile | null>(() => readCachedProfile());
  const [loading, setLoading] = useState<boolean>(() => !readCachedProfile());
  const [demoAccounts] = useState<DemoAccount[]>(() => getDemoAccounts());

  const refreshProfile = useCallback(async () => {
    try {
      const profile = await fetchCurrentUser();
      setUserProfile(profile);
      writeCachedProfile(profile);
    } catch {
      setUserProfile(null);
      writeCachedProfile(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshProfile();
  }, [refreshProfile]);

  const login = async (email: string, password: string) => {
    const profile = await loginUser(email, password);
    setUserProfile(profile);
    writeCachedProfile(profile);
    return profile;
  };

  const loginWithGoogle = async (credential: string) => {
    const profile = await loginGoogleCredential(credential);
    setUserProfile(profile);
    writeCachedProfile(profile);
    return profile;
  };

  const register = async (
    email: string,
    password: string,
    name: string,
    language: Language = 'en'
  ) => {
    const profile = await registerUser(email, password, name, language);
    setUserProfile(profile);
    writeCachedProfile(profile);
    return profile;
  };

  const registerOfficial = async (params: {
    name: string;
    email: string;
    password: string;
    department: 'roads' | 'electrical' | 'water' | 'sanitation';
    portalPath: string;
    hostname: string;
  }) => {
    const profile = await registerOfficialAccount(params);
    setUserProfile(profile);
    writeCachedProfile(profile);
    return profile;
  };

  const logout = async () => {
    await logoutUser();
    setUserProfile(null);
    writeCachedProfile(null);
  };

  const deleteAccount = async () => {
    await deleteMyAccount();
    setUserProfile(null);
    writeCachedProfile(null);
  };

  const loginAsDemo = async (role: 'citizen' | 'admin') => {
    const profile = await loginDemoAccount(role);
    setUserProfile(profile);
    writeCachedProfile(profile);
    return profile;
  };

  const isDemoUser = userProfile ? isDemoAccount(userProfile.email || '') : false;

  return (
    <AuthContext.Provider
      value={{
        user: userProfile,
        userProfile,
        loading,
        login,
        loginWithGoogle,
        register,
        registerOfficial,
        logout,
        deleteAccount,
        loginAsDemo,
        demoAccounts,
        isDemoUser,
        demoModeEnabled: isDemoMode,
        refreshProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
