import { createClient } from '@supabase/supabase-js'

// ⚠️  Replace these two values with your own from Supabase dashboard
// Project Settings → API → Project URL and anon/public key
const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY)
