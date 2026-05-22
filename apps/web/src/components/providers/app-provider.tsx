"use client";

import type {
  AppUser,
  MarketTick,
  SupportedLocale,
  TradingSignal,
} from "@signalx-pro/shared";
import React, {
  createContext,
  startTransition,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { io, type Socket } from "socket.io-client";
import { apiFetch } from "@/lib/api";
import { demoMarket } from "@/lib/demo-data";

type InboxNotification = {
  id?: string;
  title: string;
  message: string;
  type?: string;
  createdAt?: string;
};

type AppContextValue = {
  token: string | null;
  user: AppUser | null;
  locale: SupportedLocale;
  liveSignals: TradingSignal[];
  market: MarketTick[];
  notifications: InboxNotification[];
  loadingAuth: boolean;
  setLocale: (locale: SupportedLocale) => void;
  login: (email: string, password: string) => Promise<void>;
  register: (payload: {
    fullName: string;
    email: string;
    password: string;
    locale: SupportedLocale;
    timezone: string;
    referralCode?: string;
  }) => Promise<void>;
  logout: () => void;
  refreshUser: () => Promise<void>;
};

const AUTH_STORAGE_KEY = "signalx.auth.token";
const USER_STORAGE_KEY = "signalx.auth.user";
const LOCALE_STORAGE_KEY = "signalx.locale";

const AppContext = createContext<AppContextValue | undefined>(undefined);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<AppUser | null>(null);
  const [locale, setLocaleState] = useState<SupportedLocale>("en");
  const [market, setMarket] = useState<MarketTick[]>(demoMarket);
  const [liveSignals, setLiveSignals] = useState<TradingSignal[]>([]);
  const [notifications, setNotifications] = useState<InboxNotification[]>([]);
  const [loadingAuth, setLoadingAuth] = useState(true);
  const socketRef = useRef<Socket | null>(null);

  useEffect(() => {
    const storedToken = window.localStorage.getItem(AUTH_STORAGE_KEY);
    const storedUser = window.localStorage.getItem(USER_STORAGE_KEY);
    const storedLocale = window.localStorage.getItem(LOCALE_STORAGE_KEY) as SupportedLocale | null;

    if (storedToken) {
      setToken(storedToken);
    }
    if (storedUser) {
      setUser(JSON.parse(storedUser));
    }
    if (storedLocale) {
      setLocaleState(storedLocale);
    }
    setLoadingAuth(false);
  }, []);

  useEffect(() => {
    if (!token) {
      socketRef.current?.disconnect();
      socketRef.current = null;
      return;
    }

    const socket = io(process.env.NEXT_PUBLIC_SOCKET_URL ?? "http://localhost:4000", {
      auth: { token },
      transports: ["websocket", "polling"],
    });

    socket.on("market:ticks", (ticks: MarketTick[]) => {
      startTransition(() => {
        setMarket(ticks);
      });
    });

    socket.on("signal:new", (signal: TradingSignal) => {
      startTransition(() => {
        setLiveSignals((current) => [signal, ...current].slice(0, 6));
        setNotifications((current) => [
          {
            title: `${signal.pair} ${signal.type}`,
            message: `New signal at ${signal.entryPrice}`,
            type: "SIGNAL",
            createdAt: new Date().toISOString(),
          },
          ...current,
        ]);
      });
    });

    socket.on("notification:new", (notification: InboxNotification) => {
      startTransition(() => {
        setNotifications((current) => [notification, ...current].slice(0, 20));
      });
    });

    socket.on("broadcast:new", (notification: InboxNotification) => {
      startTransition(() => {
        setNotifications((current) => [notification, ...current].slice(0, 20));
      });
    });

    socketRef.current = socket;
    const interval = window.setInterval(() => socket.emit("presence:ping"), 30000);

    return () => {
      window.clearInterval(interval);
      socket.disconnect();
      socketRef.current = null;
    };
  }, [token]);

  useEffect(() => {
    if (!token) {
      return;
    }

    void refreshUser();
  }, [token]);

  useEffect(() => {
    if (token) {
      window.localStorage.setItem(AUTH_STORAGE_KEY, token);
    } else {
      window.localStorage.removeItem(AUTH_STORAGE_KEY);
    }
  }, [token]);

  useEffect(() => {
    if (user) {
      window.localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(user));
    } else {
      window.localStorage.removeItem(USER_STORAGE_KEY);
    }
  }, [user]);

  useEffect(() => {
    window.localStorage.setItem(LOCALE_STORAGE_KEY, locale);
  }, [locale]);

  async function refreshUser() {
    if (!token) {
      return;
    }

    try {
      const nextUser = await apiFetch<AppUser>("/auth/me", { token });
      setUser(nextUser);
    } catch {
      setToken(null);
      setUser(null);
    }
  }

  async function login(email: string, password: string) {
    const response = await apiFetch<{ token: string; user: AppUser }>("/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    });

    setToken(response.token);
    setUser(response.user);
  }

  async function register(payload: {
    fullName: string;
    email: string;
    password: string;
    locale: SupportedLocale;
    timezone: string;
    referralCode?: string;
  }) {
    const response = await apiFetch<{ token: string; user: AppUser }>("/auth/register", {
      method: "POST",
      body: JSON.stringify(payload),
    });

    setToken(response.token);
    setUser(response.user);
  }

  function logout() {
    setToken(null);
    setUser(null);
    setNotifications([]);
    setLiveSignals([]);
  }

  const value = useMemo<AppContextValue>(
    () => ({
      token,
      user,
      locale,
      liveSignals,
      market,
      notifications,
      loadingAuth,
      setLocale: setLocaleState,
      login,
      register,
      logout,
      refreshUser,
    }),
    [token, user, locale, liveSignals, market, notifications, loadingAuth],
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const context = useContext(AppContext);

  if (!context) {
    throw new Error("useApp must be used within AppProvider.");
  }

  return context;
}

