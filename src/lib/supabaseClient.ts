import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { CustomSupabaseConfig } from '../types';

const CONFIG_STORAGE_KEY = 'gk_supabase_config_v1';

let cachedClient: SupabaseClient | null = null;
let cachedKey = '';

export function isValidSupabaseUrl(url: string): boolean {
  try {
    const parsed = new URL(url.trim());
    return parsed.protocol === 'https:' && parsed.hostname.endsWith('.supabase.co');
  } catch {
    return false;
  }
}

export function looksLikeServiceRoleKey(key: string): boolean {
  const trimmed = key.trim();
  if (trimmed.startsWith('sb_secret_')) return true;
  // Detect JWT payload role === "service_role" without relying on external libraries
  const parts = trimmed.split('.');
  if (parts.length === 3) {
    try {
      const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
      const padded = base64 + '='.repeat((4 - (base64.length % 4)) % 4);
      const payload = JSON.parse(atob(padded)) as { role?: string };
      return payload.role === 'service_role';
    } catch {
      return false;
    }
  }
  return false;
}

export function getCustomSupabaseConfig(): CustomSupabaseConfig | null {
  try {
    const raw = localStorage.getItem(CONFIG_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<CustomSupabaseConfig>;
    if (!parsed.url || !parsed.anonKey) return null;
    if (!isValidSupabaseUrl(parsed.url)) return null;
    if (looksLikeServiceRoleKey(parsed.anonKey)) return null;
    return { url: parsed.url.trim(), anonKey: parsed.anonKey.trim() };
  } catch {
    return null;
  }
}

export function saveCustomSupabaseConfig(config: CustomSupabaseConfig): void {
  const url = config.url.trim();
  const anonKey = config.anonKey.trim();
  if (!isValidSupabaseUrl(url)) {
    throw new Error('URL Supabase mesti bermula dengan https:// dan berakhir dengan .supabase.co');
  }
  if (!anonKey || anonKey.length < 20) {
    throw new Error('Anon key Supabase tidak sah.');
  }
  if (looksLikeServiceRoleKey(anonKey)) {
    throw new Error('AMARAN: Itu kelihatan seperti service_role/secret key! Jangan guna di frontend. Sila guna anon/publishable key sahaja.');
  }
  localStorage.setItem(CONFIG_STORAGE_KEY, JSON.stringify({ url, anonKey }));
  cachedClient = null;
  cachedKey = '';
}

export function clearCustomSupabaseConfig(): void {
  localStorage.removeItem(CONFIG_STORAGE_KEY);
  cachedClient = null;
  cachedKey = '';
}

export function getActiveSupabaseConfig(): { url: string; anonKey: string; source: 'env' | 'custom' } | null {
  const custom = getCustomSupabaseConfig();
  if (custom) {
    return { ...custom, source: 'custom' };
  }
  const envUrl = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim();
  const envAnon = (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined)?.trim();
  if (envUrl && envAnon && isValidSupabaseUrl(envUrl) && !looksLikeServiceRoleKey(envAnon)) {
    return { url: envUrl, anonKey: envAnon, source: 'env' };
  }
  return null;
}

export function isEnvSupabaseConfigured(): boolean {
  const envUrl = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim();
  const envAnon = (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined)?.trim();
  return Boolean(
    envUrl && envAnon && isValidSupabaseUrl(envUrl) && !looksLikeServiceRoleKey(envAnon)
  );
}

export function isSupabaseConfigured(): boolean {
  return getActiveSupabaseConfig() !== null;
}

export function getSupabaseClient(): SupabaseClient {
  const active = getActiveSupabaseConfig();
  if (!active) {
    throw new Error('Supabase belum disambungkan. Sila masukkan URL & Anon Key atau guna Mod Demo.');
  }
  const cacheSignature = `${active.url}|${active.anonKey}`;
  if (cachedClient && cachedKey === cacheSignature) {
    return cachedClient;
  }
  cachedClient = createClient(active.url, active.anonKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
  cachedKey = cacheSignature;
  return cachedClient;
}
