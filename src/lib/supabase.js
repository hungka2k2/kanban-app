import { createClient } from '@supabase/supabase-js'

const SUPABASE_URL = 'https://ydfxexlbcquzwiyvcenv.supabase.co'
const SUPABASE_ANON_KEY = 'sb_publishable_huIHVJeka1KK0QTzHRm5NQ_c18y7WY_'

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY)
