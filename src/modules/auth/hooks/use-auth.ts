// src/modules/auth/hooks/use-auth.ts
// ─────────────────────────────────────────────────────────────────────────────
// Zustand-based unified authentication and session store.
// Guarantees cross-tab and cross-window session persistence and instant hydration.

'use client';

import { useCallback, useEffect } from 'react';
import { create } from 'zustand';
import { api, ApiError } from '@/services';
import { AUTH_TOKEN_KEY, AUTH_USER_KEY } from '@/services/core/types';
import { setAuthToken, getAuthToken, removeAuthToken, syncAuthToken } from '@/lib/auth/token-storage';
import type { User } from '@/types/auth';
import { usePrimaryColor } from '@/hooks/use-primary-color';
import { DEFAULT_PRIMARY_COLOR } from '@/config/settings';

import { normalizeUserFromApi } from '../utils/normalize-user';

interface AuthState {
  user: User | null;
  loading: boolean;
  isLoggingIn: boolean;
  hydrated: boolean;
  setUser: (user: User | null) => void;
  setLoading: (loading: boolean) => void;
  setIsLoggingIn: (isLoggingIn: boolean) => void;
  setHydrated: (hydrated: boolean) => void;
  updateAvatar: (url: string | null) => void;
  updateUser: (partial: Partial<User>) => void;
}

/**
 * Synchronously retrieves cached user session from localStorage.
 * Enables zero-flash, instant user state in new tabs and windows.
 */
function getInitialUser(): User | null {
  if (typeof window === 'undefined') return null;
  try {
    // Zero-Trust: A valid session MUST have an active authentication token.
    const token = getAuthToken();
    if (!token) {
      removeAuthToken();
      return null;
    }
    const raw = localStorage.getItem(AUTH_USER_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object') {
      return normalizeUserFromApi(parsed);
    }
  } catch {}
  return null;
}

const useAuthStore = create<AuthState>((set) => ({
  user: null,
  loading: true,
  isLoggingIn: false,
  hydrated: false,
  setUser: (user) => {
    if (user && typeof window !== 'undefined') {
      try {
        localStorage.setItem(AUTH_USER_KEY, JSON.stringify(user));
        window.dispatchEvent(new CustomEvent('esp:auth-user-changed', { detail: user }));
      } catch {}
    } else if (typeof window !== 'undefined') {
      try {
        window.dispatchEvent(new CustomEvent('esp:auth-user-changed', { detail: null }));
      } catch {}
    }
    set({ user });
  },
  setLoading: (loading) => set({ loading }),
  setIsLoggingIn: (isLoggingIn) => set({ isLoggingIn }),
  setHydrated: (hydrated) => set({ hydrated }),
  updateAvatar: (url) => set((state) => {
    const updated = state.user ? { ...state.user, avatar: url || undefined } : null;
    if (updated && typeof window !== 'undefined') {
      try {
        localStorage.setItem(AUTH_USER_KEY, JSON.stringify(updated));
      } catch {}
    }
    return { user: updated };
  }),
  updateUser: (partial) => set((state) => {
    const updated = state.user ? { ...state.user, ...partial } : null;
    if (updated && typeof window !== 'undefined') {
      try {
        localStorage.setItem(AUTH_USER_KEY, JSON.stringify(updated));
      } catch {}
    }
    return { user: updated };
  }),
}));

let authInitDispatched = false;
let inFlightAuthMe: Promise<User | null> | null = null;
let permissionSyncConsumers = 0;
let permissionSyncTimer: ReturnType<typeof setInterval> | null = null;
let permissionSyncListenersAttached = false;
let lastPermissionSyncMs = 0;
let onGlobalVisibilityChange: (() => void) | null = null;
let onGlobalWindowFocus: (() => void) | null = null;

function fetchMeDeduped(): Promise<User | null> {
  if (!inFlightAuthMe) {
    inFlightAuthMe = api.auth.me().finally(() => {
      inFlightAuthMe = null;
    });
  }
  return inFlightAuthMe;
}

function hasMeaningfulUserDiff(a: User | null, b: User | null): boolean {
  if (!a || !b) return a !== b;
  return (
    a.id !== b.id ||
    a.role !== b.role ||
    a.email !== b.email ||
    a.name !== b.name ||
    a.fullNameFa !== b.fullNameFa ||
    a.avatar !== b.avatar ||
    a.primaryColor !== b.primaryColor ||
    JSON.stringify(a.modulesAccess || []) !== JSON.stringify(b.modulesAccess || [])
  );
}

export function useAuth() {
  const store = useAuthStore();
  const { setColor } = usePrimaryColor();

  useEffect(() => {
    // Synchronize initial color if available
    if (store.user?.primaryColor) {
      setColor(store.user.primaryColor as any);
    }
  }, [store.user?.primaryColor, setColor]);

  useEffect(() => {
    // Only initialize once across all mounted useAuth() consumers
    if (store.hydrated || authInitDispatched) {
      return;
    }
    authInitDispatched = true;

    const currentStore = useAuthStore.getState();

    // Immediately hydrate cached user from localStorage on client mount
    const cached = currentStore.user || getInitialUser();
    if (cached) {
      if (!currentStore.user) {
        currentStore.setUser(cached);
      }
      currentStore.setLoading(false);
      currentStore.setHydrated(true);
      if (cached.primaryColor) {
        setColor(cached.primaryColor as any);
      }

      // Re-validate once in background with /users/me without flashing or replacing unchanged object refs
      const token = typeof window !== 'undefined' ? localStorage.getItem(AUTH_TOKEN_KEY) : null;
      if (token) {
        fetchMeDeduped().then((freshUser) => {
          if (freshUser) {
            const dbColor = freshUser.primaryColor;
            if (dbColor && typeof window !== "undefined") {
              try {
                localStorage.setItem('esp-global-primary-color', dbColor);
              } catch {}
            }
            const mergedUser = { ...freshUser, primaryColor: dbColor || cached.primaryColor };
            localStorage.setItem(AUTH_USER_KEY, JSON.stringify(mergedUser));
            const latest = useAuthStore.getState().user;
            if (hasMeaningfulUserDiff(latest, mergedUser)) {
              useAuthStore.getState().setUser(mergedUser);
            }
            if (mergedUser.primaryColor) setColor(mergedUser.primaryColor as any);
          }
        }).catch(() => {
          // If backend check fails, keep existing authenticated session intact
        });
      }
      return;
    }

    const initAuth = async () => {
      try {
        const token = getAuthToken();
        if (token) {
          try {
            const user = await fetchMeDeduped();
            if (user) {
              if (typeof window !== "undefined") {
                localStorage.setItem(AUTH_USER_KEY, JSON.stringify(user));
              }
              if (user.primaryColor) {
                setColor(user.primaryColor as any);
              }
              useAuthStore.getState().setUser(user);
              return;
            }
          } catch (err: any) {
            // Check if we have a valid cached user in localStorage
            if (typeof window !== "undefined") {
              const raw = localStorage.getItem(AUTH_USER_KEY);
              if (raw) {
                try {
                  const cachedUser = JSON.parse(raw) as User;
                  if (cachedUser && (cachedUser.email || cachedUser.fullName || cachedUser.name)) {
                    useAuthStore.getState().setUser(cachedUser);
                    if (cachedUser.primaryColor) setColor(cachedUser.primaryColor as any);
                    return;
                  }
                } catch {}
              }
            }

            if (err?.status === 401 || err?.code === "UNAUTHORIZED" || err?.code === "MISSING_TOKEN") {
              removeAuthToken();
              useAuthStore.getState().setUser(null);
              setColor(DEFAULT_PRIMARY_COLOR);
              return;
            }
          }
        }

        // Zero-Trust Security: If no token exists, the user is unauthenticated.
        // Wipe any orphaned cached user data immediately.
        removeAuthToken();

        useAuthStore.getState().setUser(null);
        setColor(DEFAULT_PRIMARY_COLOR);
      } catch {
        useAuthStore.getState().setUser(null);
      } finally {
        useAuthStore.getState().setLoading(false);
        useAuthStore.getState().setHydrated(true);
      }
    };

    initAuth();
  }, [store.hydrated, setColor]);

  // Singleton background sync: updates permissions & module access without N-consumer fan-out
  useEffect(() => {
    if (typeof window === "undefined") return;

    permissionSyncConsumers += 1;

    const syncPermissions = async () => {
      const now = Date.now();
      if (now - lastPermissionSyncMs < 10000) return;
      const latestUser = useAuthStore.getState().user;
      if (!latestUser) return;
      const token = localStorage.getItem(AUTH_TOKEN_KEY);
      if (!token) return;
      lastPermissionSyncMs = now;
      try {
        const freshUser = await fetchMeDeduped();
        const current = useAuthStore.getState().user;
        if (freshUser && current) {
          const oldMods = JSON.stringify(current.modulesAccess || []);
          const newMods = JSON.stringify(freshUser.modulesAccess || []);
          const roleChanged = freshUser.role !== current.role;
          const colorChanged = Boolean(freshUser.primaryColor && freshUser.primaryColor !== current.primaryColor);
          if (oldMods !== newMods || roleChanged || colorChanged) {
            const preferredColor = freshUser.primaryColor || localStorage.getItem("esp-global-primary-color");
            const merged = { ...freshUser, primaryColor: preferredColor || freshUser.primaryColor };
            localStorage.setItem(AUTH_USER_KEY, JSON.stringify(merged));
            useAuthStore.getState().setUser(merged);
            if (colorChanged && preferredColor) {
              setColor(preferredColor as any);
            }
          }
        }
      } catch {}
    };

    if (!permissionSyncListenersAttached) {
      permissionSyncListenersAttached = true;
      permissionSyncTimer = setInterval(syncPermissions, 15000);
      onGlobalVisibilityChange = () => {
        if (document.visibilityState === "visible") syncPermissions();
      };
      onGlobalWindowFocus = () => {
        syncPermissions();
      };
      window.addEventListener("visibilitychange", onGlobalVisibilityChange);
      window.addEventListener("focus", onGlobalWindowFocus);
    }

    return () => {
      permissionSyncConsumers = Math.max(0, permissionSyncConsumers - 1);
      if (permissionSyncConsumers === 0 && permissionSyncListenersAttached) {
        permissionSyncListenersAttached = false;
        if (permissionSyncTimer) {
          clearInterval(permissionSyncTimer);
          permissionSyncTimer = null;
        }
        if (onGlobalVisibilityChange) {
          window.removeEventListener("visibilitychange", onGlobalVisibilityChange);
          onGlobalVisibilityChange = null;
        }
        if (onGlobalWindowFocus) {
          window.removeEventListener("focus", onGlobalWindowFocus);
          onGlobalWindowFocus = null;
        }
      }
    };
  }, []);

  // Synchronize auth tokens between localStorage and cookies on mount
  useEffect(() => {
    syncAuthToken();
    const handleUnauthorized = () => {
      removeAuthToken();
      store.setUser(null);
      setColor(DEFAULT_PRIMARY_COLOR);
    };
    window.addEventListener("esp_auth_unauthorized", handleUnauthorized);
    return () => window.removeEventListener("esp_auth_unauthorized", handleUnauthorized);
  }, [setColor, store]);

  const login = useCallback(async (identifier: string, password: string) => {
    store.setIsLoggingIn(true);
    try {
      const { user: loggedIn, token } = await api.auth.login({ identifier, password });
      setAuthToken(token);
      localStorage.setItem(AUTH_USER_KEY, JSON.stringify(loggedIn));
      store.setUser(loggedIn);
      
      if (loggedIn.primaryColor) {
        setColor(loggedIn.primaryColor as any);
      }
      
      return loggedIn;
    } finally {
      store.setIsLoggingIn(false);
    }
  }, [setColor]);

  const logout = useCallback(async () => {
    try {
      await api.auth.logout();
    } catch {
      // ignore
    } finally {
      removeAuthToken();
      store.setUser(null);
      setColor(DEFAULT_PRIMARY_COLOR);
    }
  }, [setColor]);

  const updateUser = useCallback((partial: Partial<User>) => {
    store.updateUser(partial);
    
    // Retrieve latest user from store or local storage fallback
    const currentUser = useAuthStore.getState().user || (
      typeof window !== 'undefined'
        ? JSON.parse(localStorage.getItem(AUTH_USER_KEY) || 'null')
        : null
    );

    if (!currentUser) return;

    const updatedUser: User = { ...currentUser, ...partial };
    useAuthStore.getState().setUser(updatedUser);

    if (partial.primaryColor) {
      setColor(partial.primaryColor as any);
    }

    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem(AUTH_USER_KEY, JSON.stringify(updatedUser));

        // Sync with esp_user_profile if exists
        const storedProfile = localStorage.getItem("esp_user_profile");
        if (storedProfile) {
          const parsedProfile = JSON.parse(storedProfile);
          if (parsedProfile.personal) {
            if (partial.primaryColor) parsedProfile.personal.primaryColor = partial.primaryColor;
            if (partial.avatarColor) parsedProfile.personal.avatarColor = partial.avatarColor;
            localStorage.setItem("esp_user_profile", JSON.stringify(parsedProfile));
          }
        }

        if (partial.avatarColor) {
          window.dispatchEvent(new CustomEvent("esp_avatar_color_changed", { detail: { avatarColor: partial.avatarColor } }));
        }
      } catch {}
    }
  }, [setColor]);

  const updatePrimaryColor = useCallback(async (color: string) => {
    // Persist sequentially to database first (no concurrent worker race) before applying site-wide
    await api.user.updateProfile({ primaryColor: color });
    await api.preferences.update({ primaryColor: color });

    setColor(color as any);
    updateUser({ primaryColor: color });

    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem('esp-global-primary-color', color);
        window.dispatchEvent(new CustomEvent('esp-primary-color-change', { detail: color }));
      } catch {}
    }
  }, [setColor, updateUser]);

  const updateAvatarColor = useCallback(async (color: string) => {
    updateUser({ avatarColor: color });

    if (typeof window !== 'undefined') {
      try {
        api.user.updateProfile({ avatarColor: color }).catch(() => {});
      } catch {}
    }
  }, [updateUser]);

  return {
    user: store.user,
    loading: store.loading,
    isLoggingIn: store.isLoggingIn,
    login,
    logout,
    updateAvatar: store.updateAvatar,
    updateAvatarColor,
    updateUser,
    updatePrimaryColor,
  };
}

export function getAuthErrorKey(err: unknown): 'invalidCredentials' | 'invalidForm' {
  if (err instanceof ApiError && err.code === 'INVALID_CREDENTIALS') return 'invalidCredentials';
  return 'invalidForm';
}