import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.121.0';

export const SUPABASE_URL = 'https://syrjstplunaxnxywtfbc.supabase.co';
export const SUPABASE_PROJECT_REF = 'syrjstplunaxnxywtfbc';
export const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_OkY9fBRWW813RBi6s1quqw_MaPeAlC8';
export const ATTACHMENT_BUCKET = 'school-board-attachments';
export const SCHOOL_EMAIL_DOMAIN = 'dshs.kr';
export const MAX_ATTACHMENT_BYTES = 20 * 1024 * 1024;

export const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
  },
});

export function isSchoolEmail(email = '') {
  const normalized = email.trim().toLowerCase();
  return normalized.endsWith(`@${SCHOOL_EMAIL_DOMAIN}`);
}
