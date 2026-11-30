import { createClient } from '@supabase/supabase-js';

const supabaseUrl = (import.meta.env.VITE_SUPABASE_URL || '').trim();
const supabasePublishableKey = (
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
  import.meta.env.VITE_SUPABASE_ANON_KEY ||
  ''
).trim();

function isSecretSupabaseKey(key) {
  if (key.startsWith('sb_secret_')) return true;

  const payload = key.split('.')[1];
  if (!payload) return false;

  try {
    const base64 = payload.replace(/-/g, '+').replace(/_/g, '/');
    const paddedBase64 = base64.padEnd(Math.ceil(base64.length / 4) * 4, '=');
    const decoded = atob(paddedBase64);
    return JSON.parse(decoded).role === 'service_role';
  } catch {
    return false;
  }
}

const isSecretKey = isSecretSupabaseKey(supabasePublishableKey);
const hasForbiddenSecretVariable = Boolean(import.meta.env.VITE_SUPABASE_SECRET_KEY);
let hasValidSupabaseUrl = false;
let hasProjectRootUrl = false;

try {
  const parsedUrl = new URL(supabaseUrl);
  hasValidSupabaseUrl = parsedUrl.protocol === 'https:' ||
    (parsedUrl.protocol === 'http:' && parsedUrl.hostname === 'localhost');
  hasProjectRootUrl = hasValidSupabaseUrl &&
    parsedUrl.pathname === '/' &&
    !parsedUrl.search &&
    !parsedUrl.hash;
} catch {
  hasValidSupabaseUrl = false;
  hasProjectRootUrl = false;
}

export const isSupabaseConfigured = Boolean(
  hasProjectRootUrl &&
  supabasePublishableKey &&
  !supabaseUrl.includes('your-project-id') &&
  !isSecretKey &&
  !hasForbiddenSecretVariable
);

// Graceful client fallback
export const supabase = isSupabaseConfigured
  ? createClient(supabaseUrl, supabasePublishableKey)
  : null;

if (isSupabaseConfigured) {
  console.log('✅ Connected to live Supabase backend');
} else if (isSecretKey || hasForbiddenSecretVariable) {
  console.error('Supabase secret/service-role keys must never be used in the browser app. Use a publishable key or legacy anon key.');
} else if (!hasValidSupabaseUrl || !supabasePublishableKey) {
  console.warn('Supabase is not configured. Set VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY; donations will stay in this browser.');
} else if (!hasProjectRootUrl) {
  console.error('VITE_SUPABASE_URL must be the project root URL only; remove paths such as /rest/v1.');
} else {
  console.error('Supabase URL is invalid. Use your HTTPS project URL.');
}
