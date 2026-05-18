import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

/**
 * HFPIS Frontend Supabase Client
 * 
 * NOTE: For the Hybrid/Offline-First architecture, DO NOT use this client 
 * for data mutations (Inserts/Updates). Instead, use the electronAPI 
 * (IPC handlers) to ensure changes are saved locally and queued for sync.
 * 
 * Use this client primarily for Real-time listeners or Auth status.
 */
export const supabase = createClient(supabaseUrl, supabaseKey);
