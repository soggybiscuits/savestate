import { createClient } from '@supabase/supabase-js';

export function createBackend(config) {
  const url = new URL(config.url);
  if (url.origin !== 'http://127.0.0.1:55321') throw new Error('Only the local Supabase API is supported.');
  const client = createClient(url.origin, config.anonKey);
  const unwrap = ({ data, error }) => { if (error) throw new Error(error.message); return data; };
  return {
    session: async () => unwrap(await client.auth.getSession()).session,
    onSession: callback => client.auth.onAuthStateChange((_event, session) => { setTimeout(() => callback(session), 0); }),
    signIn: async (email, password) => unwrap(await client.auth.signInWithPassword({ email, password })),
    signUp: async (email, password) => unwrap(await client.auth.signUp({ email, password })),
    signOut: async () => unwrap(await client.auth.signOut()),
    async load(signedIn) {
      const [saves, counts, bookmarks, requests, activity] = await Promise.all([
        client.from('saves').select('id,title,category,instructions,created_at,published_at,release:releases(platform_id,version,game:games(title))').eq('status','approved').order('published_at',{ ascending: false }).limit(100),
        client.from('weekly_counts').select('save_id,downloads').eq('week_start', utcMonday()),
        signedIn ? client.from('bookmarks').select('save_id') : Promise.resolve({ data: [], error: null }),
        client.from('requests').select('id,title,description,status,created_at').order('created_at',{ ascending: false }).limit(100),
        client.from('activity').select('id,kind,save_id,request_id,created_at').order('created_at',{ ascending: false }).limit(20)
      ]);
      return { saves: unwrap(saves), counts: unwrap(counts), bookmarks: unwrap(bookmarks), requests: unwrap(requests), activity: unwrap(activity) };
    },
    async bookmark(id, userId, add) {
      const result = add ? await client.from('bookmarks').insert({ save_id: id, user_id: userId })
        : await client.from('bookmarks').delete().eq('save_id', id).eq('user_id', userId);
      unwrap(result);
    },
    async request(title, description) {
      return unwrap(await client.rpc('create_request', { p_title: title, p_description: description }));
    }
  };
}
export function utcMonday(now = new Date()) {
  const day = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  day.setUTCDate(day.getUTCDate() - (day.getUTCDay() + 6) % 7);
  return day.toISOString().slice(0, 10);
}
