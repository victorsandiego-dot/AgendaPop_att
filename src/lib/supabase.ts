import { createClient } from '@supabase/supabase-js';

const fallbackSupabaseUrl = 'https://mypoihnqfyresjwuizwr.supabase.co';
const fallbackSupabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im15cG9paG5xZnlyZXNqd3VpendyIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzMzOTU5NjUsImV4cCI6MjA4ODk3MTk2NX0.TybGD_gIcFHHqFnPJ8Jm5SWFRu0diTC4qSwJzwD8_FI';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || fallbackSupabaseUrl;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || fallbackSupabaseAnonKey;

export const supabase = createClient(supabaseUrl, supabaseAnonKey);
