export function supabaseConfig() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  return url && key ? { url, key } : null;
}

export function appOrigin() {
  const configured = process.env.BHOOMI_APP_URL;
  return configured ? new URL(configured).origin : 'http://localhost:3000';
}
