import { getAdminClient } from '../lib/supabase';
import type { SupabaseClient } from '@supabase/supabase-js';

interface AdminSession {
  email: string;
  token: string;
  timestamp: number;
}

const SESSION_DURATION = 24 * 60 * 60 * 1000;

export const getAdminSession = (): AdminSession | null => {
  try {
    const sessionStr = localStorage.getItem('admin_session');
    if (!sessionStr) return null;

    const session: AdminSession = JSON.parse(sessionStr);

    if (Date.now() - session.timestamp > SESSION_DURATION) {
      localStorage.removeItem('admin_session');
      return null;
    }

    return session;
  } catch {
    return null;
  }
};

export const clearAdminSession = (): void => {
  localStorage.removeItem('admin_session');
};

export const isAdminLoggedIn = (): boolean => {
  return getAdminSession() !== null;
};

export const getAuthenticatedAdminClient = (): SupabaseClient | null => {
  const session = getAdminSession();
  if (!session) return null;

  try {
    return getAdminClient();
  } catch (error) {
    console.error('Failed to create admin client:', error);
    return null;
  }
};
