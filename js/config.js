// Configuração do banco compartilhado (Supabase).
//
// Deixe os dois valores vazios para o app funcionar apenas com os dados
// salvos no aparelho (modo atual).
//
// Para ativar as reclamações compartilhadas entre todos os moradores:
// 1. Crie um projeto gratuito em https://supabase.com
// 2. Abra "SQL Editor" e rode o arquivo supabase/schema.sql
// 3. Em "Project Settings > API", copie "Project URL" e "anon public"
// 4. Cole abaixo e publique novamente (publicar.ps1)
//
// O guia completo está em COMO-ATIVAR-BANCO.md

export const SUPABASE_URL = "https://gxxtjkjeqvypciccvkyn.supabase.co";
export const SUPABASE_ANON_KEY = "sb_publishable_G31xuiaLwMZJJGcFY_P45w_DXhLqdqs";

const cleanUrl = () => SUPABASE_URL.trim().replace(/\/+$/, "");
const cleanKey = () => SUPABASE_ANON_KEY.trim();

export const supabaseReady = () =>
  /^https:\/\/[a-z0-9-]+\.supabase\.co$/i.test(cleanUrl()) && cleanKey().length > 40;

export const supabaseBase = () => cleanUrl();
export const supabaseKey = () => cleanKey();

/** Identificador anônimo e aleatório deste aparelho (usado para "minhas publicações"). */
export function deviceId() {
  const KEY = "cr:device";
  try {
    let id = localStorage.getItem(KEY);
    if (!id) {
      id = (crypto.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2)}`).replace(
        /[^a-z0-9-]/gi,
        ""
      );
      localStorage.setItem(KEY, id);
    }
    return id;
  } catch {
    return "aparelho-local";
  }
}
