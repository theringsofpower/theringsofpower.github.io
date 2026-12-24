// The Rings of Power CCG — browser auth helper (Supabase JS v2)
// 1) Replace the two placeholders below with your Supabase Project URL and publishable/anon key.
// 2) Include this file as a module from the game entry point.
// Never place a service_role/secret key in GitHub Pages.

import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const SUPABASE_URL = "https://haenidwgpircljvrefob.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_6ZywjEvhOy0CcbDQORlyLg_B7-aZGeY";
const SITE_URL = "https://theringsofpower.github.io";

export const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true
  }
});

function normalizeNickname(value) {
  return String(value || "").trim();
}

/* Comprueba (sin gastarlo) si un código de invitación vale. La comprobación que de verdad manda está en el servidor (migration_005.sql). */
export async function checkInviteCode(code) {
  const { data, error } = await supabase.rpc("check_invite_code", { p_code: String(code || "").trim() });
  if (error) throw error;
  return data === true;
}

export async function registerPlayer({ nickname, email, password, inviteCode }) {
  const cleanNickname = normalizeNickname(nickname);
  if (!/^[A-Za-z0-9_ -]{3,20}$/.test(cleanNickname)) {
    throw new Error("El nickname debe tener entre 3 y 20 caracteres. Puedes usar letras, números, espacios, _ y -.");
  }
  if (!email || !String(email).includes("@")) throw new Error("Introduce un correo válido.");
  if (!password || password.length < 8) throw new Error("La contraseña debe tener al menos 8 caracteres.");

  const { data, error } = await supabase.auth.signUp({
    email: String(email).trim().toLowerCase(),
    password,
    options: {
      data: { nickname: cleanNickname, invite_code: String(inviteCode || "").trim().toUpperCase() },
      emailRedirectTo: SITE_URL
    }
  });
  if (error) throw error;

  // With "Allow unverified email sign-ins" enabled, a session can be returned
  // immediately even while email_confirmed_at is still null.
  return {
    user: data.user,
    session: data.session,
    emailVerificationPending: !data.user?.email_confirmed_at
  };
}

export async function loginPlayer({ email, password }) {
  const { data, error } = await supabase.auth.signInWithPassword({
    email: String(email).trim().toLowerCase(),
    password
  });
  if (error) throw error;
  return data;
}

export async function logoutPlayer() {
  const { error } = await supabase.auth.signOut();
  if (error) throw error;
}

export async function getCurrentPlayer() {
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error) throw error;
  if (!user) return null;

  const { data: profile, error: profileError } = await supabase
    .from("player_profiles")
    .select("user_id,nickname,created_at")
    .eq("user_id", user.id)
    .single();

  if (profileError) throw profileError;
  return { user, profile, emailVerified: Boolean(user.email_confirmed_at) };
}

export async function resendVerificationEmail() {
  const { data: { user }, error: userError } = await supabase.auth.getUser();
  if (userError) throw userError;
  if (!user?.email) throw new Error("No hay una cuenta iniciada.");
  const { error } = await supabase.auth.resend({
    type: "signup",
    email: user.email,
    options: { emailRedirectTo: SITE_URL }
  });
  if (error) throw error;
}

export async function sendPasswordRecovery(email) {
  const { error } = await supabase.auth.resetPasswordForEmail(
    String(email).trim().toLowerCase(),
    { redirectTo: `${SITE_URL}/` }
  );
  if (error) throw error;
}

export async function changePlayerPassword(newPassword) {
  if (!newPassword || newPassword.length < 8) {
    throw new Error("La contraseña debe tener al menos 8 caracteres.");
  }
  const { error } = await supabase.auth.updateUser({ password: newPassword });
  if (error) throw error;
}

// Subscribe to this from the UI to update the menu when login/logout occurs.
export function onPlayerAuthChange(callback) {
  const { data } = supabase.auth.onAuthStateChange((event, session) => {
    callback({ event, session, user: session?.user ?? null });
  });
  return () => data.subscription.unsubscribe();
}

// Example save/load helpers for a player's collection.
// card_code must be a stable internal ID from the game's card catalogue,
// never a display name that can change between game updates.
export async function saveOwnedCard(cardCode, quantity) {
  const { data: { user }, error: userError } = await supabase.auth.getUser();
  if (userError) throw userError;
  if (!user) throw new Error("Inicia sesión para guardar tu colección.");

  const { error } = await supabase.from("player_cards").upsert({
    user_id: user.id,
    card_code: cardCode,
    quantity
  }, { onConflict: "user_id,card_code" });
  if (error) throw error;
}

export async function loadOwnedCards() {
  const { data, error } = await supabase
    .from("player_cards")
    .select("card_code,quantity")
    .order("card_code");
  if (error) throw error;
  return data;
}
