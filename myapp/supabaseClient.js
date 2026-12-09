import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.warn('VITE_SUPABASE_URL atau VITE_SUPABASE_ANON_KEY belum diatur di .env');
}

export const supabase = createClient(supabaseUrl, supabaseKey);
