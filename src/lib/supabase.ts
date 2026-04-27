import { createClient } from '@supabase/supabase-js'

const SUPABASE_URL = 'https://oxtfqehupeufzmbksscy.supabase.co'
const SUPABASE_ANON_KEY = 'sb_publishable_l8wkPs6TVI6IaxkyE8g3IA_5aHc6W0r'

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY)

export async function submitScore(name: string, score: number, wave: number) {
  const { error } = await supabase
    .from('scores')
    .insert({ name, score, wave })
  return error
}

export async function getTopScores() {
  const { data, error } = await supabase
    .from('scores')
    .select('name, score, wave')
    .order('score', { ascending: false })
    .limit(10)
  return { data, error }
}