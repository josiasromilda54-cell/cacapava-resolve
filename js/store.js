// Camada de dados do Caçapava Resolve.
//
// - Sempre grava no aparelho (IndexedDB) para funcionar offline.
// - Quando o Supabase está configurado em config.js, sincroniza com o banco
//   compartilhado (reclamações visíveis para todos).

import { db } from "./db.js";
import { supabaseReady, supabaseBase, supabaseKey, deviceId } from "./config.js";

const url = (path) => `${supabaseBase()}${path}`;
const key = () => supabaseKey();

const headers = () => ({
  apikey: key(),
  Authorization: `Bearer ${key()}`,
  "Content-Type": "application/json",
});

async function rpc(fn, args) {
  const res = await fetch(url(`/rest/v1/rpc/${fn}`), {
    method: "POST",
    headers: headers(),
    body: JSON.stringify(args || {}),
  });
  if (!res.ok) {
    let detail = "";
    try {
      const body = await res.json();
      detail = body.message || body.hint || body.details || "";
    } catch {
      detail = await res.text().catch(() => "");
    }
    throw new Error(detail || `Falha na sincronização (${res.status})`);
  }
  const text = await res.text();
  return text ? JSON.parse(text) : null;
}

export function normalizePost(row) {
  if (!row) return null;
  return {
    id: row.id,
    title: row.title || "",
    description: row.description || "",
    category: row.category || "outros",
    neighborhood: row.neighborhood || "",
    address: row.address || "",
    status: row.status || "aberto",
    createdAt: Number(row.createdAt ?? row.created_at ?? Date.now()),
    supports: Number(row.supports ?? 0),
    comments: (row.comments || []).map((c) => ({
      id: c.id || crypto.randomUUID?.() || String(Math.random()),
      author: c.author || "Morador",
      text: c.text || "",
      createdAt: Number(c.createdAt || Date.now()),
      official: !!c.official,
    })),
    media: (row.media || []).filter((m) => m && m.src).map((m) => ({ type: m.type || "image", src: m.src })),
    author: row.author || "Morador",
    mine: !!row.mine,
    liked: !!row.liked,
    secretaria: row.secretaria || "",
    encaminhadoPara: row.encaminhadoPara || "",
    encaminhadoEm: row.encaminhadoEm ? Number(row.encaminhadoEm) : null,
    officialReply: row.officialReply || "",
  };
}

function payloadOf(post) {
  return {
    title: post.title,
    description: post.description,
    category: post.category,
    neighborhood: post.neighborhood,
    address: post.address || "",
    author: post.author || "Morador",
    anonymous: !!post.anonymous,
    media: post.media || [],
  };
}

function extensionFor(blob, type) {
  const fromType = (blob?.type || "").split("/")[1] || "";
  if (fromType.includes("quicktime")) return "mov";
  if (fromType.includes("mpeg")) return "mp3";
  if (fromType) return fromType.split(";")[0];
  return type === "video" ? "mp4" : "jpg";
}

async function uploadMedia(media = []) {
  const uploaded = [];
  for (const item of media) {
    let blob = item.blob;
    if (!blob && item.src) {
      const res = await fetch(item.src);
      if (!res.ok) throw new Error("Não foi possível preparar a imagem para envio.");
      blob = await res.blob();
    }
    if (!blob) continue;

    const path = `${deviceId()}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${extensionFor(blob, item.type)}`;
    const res = await fetch(url(`/storage/v1/object/midias/${path}`), {
      method: "POST",
      headers: {
        apikey: key(),
        Authorization: `Bearer ${key()}`,
        "Content-Type": blob.type || "application/octet-stream",
        "x-upsert": "false",
      },
      body: blob,
    });
    if (!res.ok) {
      const detail = await res.text().catch(() => "");
      throw new Error(`Falha ao enviar ${item.type === "video" ? "o vídeo" : "a foto"}. ${detail}`.trim());
    }
    uploaded.push({ type: item.type, src: url(`/storage/v1/object/public/midias/${path}`) });
  }
  return uploaded;
}

export const store = {
  isRemote: supabaseReady,

  /** Lista as reclamações (banco compartilhado ou aparelho). */
  async loadPosts() {
    if (!supabaseReady()) return db.allPosts();

    try {
      const rows = await rpc("cr_list", { p_device: deviceId() });
      const posts = (rows || [])
        .map(normalizePost)
        .filter(Boolean)
        .sort((a, b) => b.createdAt - a.createdAt);
      await db.setSetting("remoteCache", posts).catch(() => {});
      await db.setSetting("remoteAt", Date.now()).catch(() => {});
      return posts;
    } catch (err) {
      console.warn("[Caçapava Resolve] Sem conexão com o banco compartilhado.", err);
      const cached = await db.getSetting("remoteCache").catch(() => null);
      if (cached) return cached;
      throw new Error(
        "Não foi possível carregar as reclamações. Verifique a internet ou a configuração do banco."
      );
    }
  },

  /** Publica uma nova reclamação. */
  async createPost(post) {
    if (!supabaseReady()) {
      await db.putPost(post);
      return post;
    }
    const media = await uploadMedia(post.media || []);
    const created = await rpc("cr_create", { p: { ...payloadOf(post), media }, p_device: deviceId() });
    const saved = {
      ...post,
      id: created?.id || post.id,
      media,
      supports: 0,
      comments: [],
      status: "aberto",
      mine: true,
    };
    await db.putPost(saved).catch(() => {});
    return saved;
  },

  /** Apoiar / remover apoio (o banco garante 1 por aparelho). */
  async support(post) {
    await db.putPost(post).catch(() => {});
    if (!supabaseReady()) return true;
    try {
      const res = await rpc("cr_support", { p_id: post.id, p_device: deviceId() });
      if (res && typeof res === "object") {
        post.supports = Number(res.supports ?? post.supports);
        post.liked = !!res.liked;
      }
      await db.putPost(post).catch(() => {});
      return true;
    } catch (err) {
      console.warn(err);
      return false;
    }
  },

  /** Adiciona um comentário. */
  async addComment(post, comment) {
    await db.putPost(post).catch(() => {});
    if (!supabaseReady()) return true;
    try {
      await rpc("cr_comment", {
        p_id: post.id,
        p_author: comment.author,
        p_text: comment.text,
        p_device: deviceId(),
      });
      return true;
    } catch (err) {
      console.warn(err);
      return false;
    }
  },

  /** Autor marca como resolvida / reabre. */
  async setStatus(post) {
    await db.putPost(post).catch(() => {});
    if (!supabaseReady()) return true;
    try {
      await rpc("cr_own_status", { p_id: post.id, p_status: post.status, p_device: deviceId() });
      return true;
    } catch (err) {
      console.warn(err);
      return false;
    }
  },

  /** Autor exclui a própria publicação. */
  async remove(postId) {
    await db.deletePost(postId).catch(() => {});
    if (!supabaseReady()) return true;
    try {
      await rpc("cr_own_delete", { p_id: postId, p_device: deviceId() });
      return true;
    } catch (err) {
      console.warn(err);
      return false;
    }
  },

  /** Preferências locais. */
  getSetting: (k) => db.getSetting(k),
  setSetting: (k, v) => db.setSetting(k, v),
  clearLocal: () => db.clearPosts(),
};
