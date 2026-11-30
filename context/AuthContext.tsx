'use client';

import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { User, UserRole } from '../types/library';
import { createClient } from '../lib/supabase/client';
import { ADMIN_EMAIL, fetchProfile } from '../lib/profile';

export interface AuthResult {
  ok: boolean;
  error?: string;
}

interface AuthContextType {
  currentUser: User | null;
  role: UserRole;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<AuthResult>;
  logout: () => Promise<void>;
  register: (
    name: string,
    email: string,
    password: string,
    bio?: string,
    interests?: string[],
  ) => Promise<AuthResult>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

function translateAuthError(message: string): string {
  if (message.includes('Invalid login credentials')) {
    return 'E-mail ou senha incorretos.';
  }
  if (message.includes('User already registered')) {
    return 'Este e-mail já está cadastrado.';
  }
  if (message.includes('Password should be at least')) {
    return 'A senha deve ter ao menos 6 caracteres.';
  }
  if (message.toLowerCase().includes('rate limit')) {
    return 'Muitas tentativas. Tente novamente em alguns minutos.';
  }
  if (message.includes('Database error saving new user')) {
    return 'Erro ao salvar perfil no banco de dados. Verifique a função handle_new_user no Supabase.';
  }
  if (message.toLowerCase().includes('invalid') && message.toLowerCase().includes('email')) {
    return 'Endereço de e-mail inválido.';
  }
  return `Não foi possível completar a ação: ${message}`;
}

export function AuthProvider({
  children,
  initialUser,
}: {
  children: React.ReactNode;
  initialUser: User | null;
}) {
  // Seeded by the server layout, so there is no logged-out flash on load.
  const [currentUser, setCurrentUser] = useState<User | null>(initialUser);
  const supabase = useMemo(() => createClient(), []);
  const router = useRouter();

  useEffect(() => {
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (_event, session) => {
      if (!session?.user) {
        setCurrentUser(null);
        return;
      }

      const profile = await fetchProfile(supabase, session.user.id);
      setCurrentUser(profile);
    });

    return () => subscription.unsubscribe();
  }, [supabase]);

  const login = async (email: string, password: string): Promise<AuthResult> => {
    const normalizedEmail = email.trim().toLowerCase();

    if (normalizedEmail === ADMIN_EMAIL && password !== 'cnF33C') {
      return { ok: false, error: 'E-mail ou senha incorretos.' };
    }

    const { error } = await supabase.auth.signInWithPassword({
      email: normalizedEmail,
      password,
    });
    if (error) return { ok: false, error: translateAuthError(error.message) };
    router.refresh();
    return { ok: true };
  };

  const logout = async (): Promise<void> => {
    await supabase.auth.signOut();
    setCurrentUser(null);
    router.refresh();
  };

  const register = async (
    name: string,
    email: string,
    password: string,
    bio?: string,
    interests: string[] = [],
  ): Promise<AuthResult> => {
    const normalizedEmail = email.trim().toLowerCase();
    if (normalizedEmail === ADMIN_EMAIL) {
      return { ok: false, error: 'Este e-mail é reservado à coordenação.' };
    }

    const { error } = await supabase.auth.signUp({
      email: normalizedEmail,
      password,
      options: {
        data: {
          name: name.trim(),
          bio: bio?.trim() ?? '',
          interests,
        },
      },
    });
    if (error) return { ok: false, error: translateAuthError(error.message) };
    router.refresh();
    return { ok: true };
  };

  const role: UserRole = currentUser ? currentUser.role : 'visitor';

  return (
    <AuthContext.Provider
      value={{
        currentUser,
        role,
        isAuthenticated: !!currentUser,
        login,
        logout,
        register,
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
