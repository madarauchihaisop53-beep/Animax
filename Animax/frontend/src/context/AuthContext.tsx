import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import type { AuthState, User } from '../types';
import api from '../services/api';

interface UpdateProfileResult {
  ok: boolean;
  data?: unknown;
  error?: string;
}

interface AuthContextType extends AuthState {
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string, name?: string) => Promise<void>;
  logout: () => void;
  updateProfile: (name?: string, avatarUrl?: string) => Promise<UpdateProfileResult>;
  addToWatchlist: (animeId: string) => Promise<void>;
  removeFromWatchlist: (animeId: string) => Promise<void>;
  checkWatchlist: (animeId: string) => Promise<boolean>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const STORAGE_KEY = 'animax_auth';

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<AuthState>({
    user: null,
    token: null,
    isLoading: true,
  });

  // Load auth state from localStorage on mount
  useEffect(() => {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      try {
        const { user, token } = JSON.parse(stored);
        api.setToken(token);
        setState({ user: user as User, token, isLoading: false });

        // Verify token is still valid
        api.getCurrentUser().then((response) => {
          if (response.ok && response.data) {
            setState({ user: response.data as User, token, isLoading: false });
            localStorage.setItem(STORAGE_KEY, JSON.stringify({ user: response.data, token }));
          } else {
            logout();
          }
        }).catch(() => {
          logout();
        });
      } catch {
        logout();
      }
    } else {
      setState({ user: null, token: null, isLoading: false });
    }
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    const response = await api.login(email, password);
    if (response.ok && response.token) {
      const { user, token } = response;
      api.setToken(token);
      setState({ user: user as User, token, isLoading: false });
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ user, token }));
    }
  }, []);

  const register = useCallback(async (email: string, password: string, name?: string) => {
    const response = await api.register(email, password, name);
    if (response.ok && response.token) {
      const { user, token } = response;
      api.setToken(token);
      setState({ user: user as User, token, isLoading: false });
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ user, token }));
    }
  }, []);

  const logout = useCallback(() => {
    api.setToken(null);
    setState({ user: null, token: null, isLoading: false });
    localStorage.removeItem(STORAGE_KEY);
  }, []);

  const updateProfile = useCallback(async (name?: string, avatarUrl?: string) => {
    const response = await api.updateProfile(name, avatarUrl);
    if (response.ok && response.data) {
      const { token } = state;
      const updatedUser = response.data as User;
      setState({ user: updatedUser, token, isLoading: false });
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ user: updatedUser, token }));
    }
    return response;
  }, [state]);

  const addToWatchlist = useCallback(async (animeId: string) => {
    await api.addToWatchlist(animeId);
  }, []);

  const removeFromWatchlist = useCallback(async (animeId: string) => {
    await api.removeFromWatchlist(animeId);
  }, []);

  const checkWatchlist = useCallback(async (animeId: string): Promise<boolean> => {
    const response = await api.checkWatchlist(animeId);
    return response.inWatchlist;
  }, []);

  return (
    <AuthContext.Provider value={{ ...state, login, register, logout, updateProfile, addToWatchlist, removeFromWatchlist, checkWatchlist }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
