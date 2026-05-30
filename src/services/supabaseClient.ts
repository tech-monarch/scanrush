import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL     = import.meta.env.VITE_SUPABASE_URL as string;
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY as string;

if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
  throw new Error('[ScanRush] Missing VITE_SUPABASE_URL or VITE_SUPABASE_ANON_KEY in .env');
}

// No Database generic — hand-written types don't satisfy Supabase's full
// schema interface (Relationships, Views, Functions, Enums etc.) so passing
// the generic collapses all query types to never.
// Results are typed explicitly with `as RoomRow` etc. in each service.
export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  realtime: {
    params: { eventsPerSecond: 20 },
  },
});