// Caçapava Resolve — Painel de gestão (moderação e encaminhamento)

import { CATEGORIES, STATUS, categoryById } from "./data.js";
import { supabaseReady, supabaseBase, supabaseKey } from "./config.js";

const SESSION_KEY = "cr:adminSession";
const APP_URL = `${location.origin}${location.pathname.replace(/admin\.html$/, "index.html")}`;

const SECRETARIAS = [
  "Iluminação Pública",
  "Obras e Infraestrutura",
  "Saneamento e Água",
  "Limpeza e Meio Ambiente",
  "Saúde",
  "Educação",
  "Segurança e Trânsito",
  "Transporte e Mobilidade",
  "Assistência Social",
  "Gabinete do Prefeito",
  "Câmara de Vereadores",
  "Outro",
];

const $ = (sel) => document.querySelector(sel);
const esc = (str = "") =>
  String(str).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

const timeAgo = (ts) => {
  const diff = Math.max(0, Date.now() - Number(ts || 0));
  const min = Math.floor(diff / 60000);
  if (min < 1) return "agora";
  if (min < 60) return `${min} min`;
  const h = Math.floor(min / 60);
  if (h < 24) return `${h} h`;
  const d = Math.floor(h / 24);
  if (d < 30) return `${d} d`;
  return new Date(Number(ts)).toLocaleDateString("pt-BR");
};

const dateFull = (ts) =>
  new Date(Number(ts || 0)).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" });

const protocol = (id) => String(id || "").slice(0, 8).toUpperCase();

const state = {
  session: null,
  posts: [],
  loading: false,
  filters: { q: "", status: "all", category: "all", secretaria: "all", order: "recent" },
  selected: null,
};

/* ============================================================
   Sessão
   ============================================================ */

function loadSession() {
  try {
    const raw = sessionStorage.getItem(SESSION_KEY) || localStorage.getItem(SESSION_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function saveSession(session) {
  state.session = session;
  try {
    sessionStorage.setItem(SESSION_KEY, JSON.stringify(session));
    localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  } catch {}
}

function clearSession() {
  state.session = null;
  try {
    sessionStorage.removeItem(SESSION_KEY);
    localStorage.removeItem(SESSION_KEY);
  } catch {}
}

/* ============================================================
   Chamadas ao Supabase
   ============================================================ */

const base = () => supabaseBase();
const apiKey = () => supabaseKey();

async function refreshSession() {
  const s = state.session;
  if (!s?.refresh_token) return false;
  const res = await fetch(`${base()}/auth/v1/token?grant_type=refresh_token`, {
    method: "POST",
    headers: { apikey: apiKey(), "Content-Type": "application/json" },
    body: JSON.stringify({ refresh_token: s.refresh_token }),
  });
  if (!res.ok) return false;
  const data = await res.json();
  saveSession({
    access_token: data.access_token,
    refresh_token: data.refresh_token,
    expires_at: Date.now() + (data.expires_in || 3600) * 1000,
    email: data.user?.email || s.email,
  });
  return true;
}

async function ensureSession() {
  const s = state.session;
  if (!s?.access_token) throw new Error("Sessão expirada. Entre novamente.");
  if (s.expires_at && s.expires_at - Date.now() < 90_000) {
    const ok = await refreshSession().catch(() => false);
    if (!ok) throw new Error("Sessão expirada. Entre novamente.");
  }
}

async function signIn(email, password) {
  const res = await fetch(`${base()}/auth/v1/token?grant_type=password`, {
    method: "POST",
    headers: { apikey: apiKey(), "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });
  if (!res.ok) {
    let msg = "E-mail ou senha incorretos.";
    try {
      const body = await res.json();
      const code = body.error_code || body.code;
      if (res.status === 429) {
        msg = "Muitas tentativas seguidas. Aguarde 1 minuto e tente novamente.";
      } else if (code === "invalid_credentials" || res.status === 400) {
        msg = "E-mail ou senha incorretos. Confira se o Caps Lock está ligado e digite a senha exatamente como recebeu (o e-mail não tem acento e termina em @gmail.com).";
      } else if (body.msg) {
        msg = body.msg;
      } else if (body.error_description) {
        msg = body.error_description;
      }
    } catch {}
    throw new Error(msg);
  }
  const data = await res.json();
  saveSession({
    access_token: data.access_token,
    refresh_token: data.refresh_token,
    expires_at: Date.now() + (data.expires_in || 3600) * 1000,
    email: data.user?.email || email,
  });
}

async function rpc(fn, args = {}) {
  await ensureSession();
  const res = await fetch(`${base()}/rest/v1/rpc/${fn}`, {
    method: "POST",
    headers: {
      apikey: apiKey(),
      Authorization: `Bearer ${state.session.access_token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(args),
  });
  if (res.status === 401) {
    clearSession();
    throw new Error("Sessão expirada. Entre novamente.");
  }
  if (!res.ok) {
    let detail = "";
    try {
      const body = await res.json();
      detail = body.message || body.hint || body.details || "";
    } catch {}
    throw new Error(detail || `Falha inesperada (${res.status}).`);
  }
  const text = await res.text();
  return text ? JSON.parse(text) : null;
}

/* ============================================================
   Toast
   ============================================================ */

function toast(message, type = "info") {
  const root = $("#toastRoot");
  if (!root) return;
  const node = document.createElement("div");
  node.className = "admin-toast";
  node.dataset.type = type;
  node.textContent = message;
  root.appendChild(node);
  setTimeout(() => node.remove(), 3600);
}

/* ============================================================
   Renderização
   ============================================================ */

function render() {
  const main = $("#adminMain");
  if (!main) return;
  const logout = $("#logoutBtn");
  if (logout) logout.hidden = !state.session?.access_token;

  if (!supabaseReady()) {
    main.innerHTML = setupHTML();
    return;
  }
  if (!state.session?.access_token) {
    main.innerHTML = loginHTML();
    $("#loginForm")?.addEventListener("submit", onLogin);
    $("#passToggle")?.addEventListener("click", () => {
      const input = $("#loginPass");
      const btn = $("#passToggle");
      if (!input || !btn) return;
      const show = input.type === "password";
      input.type = show ? "text" : "password";
      btn.textContent = show ? "Ocultar" : "Mostrar";
      btn.setAttribute("aria-pressed", String(show));
      btn.setAttribute("aria-label", show ? "Ocultar senha" : "Mostrar senha");
      input.focus();
    });
    return;
  }
  main.innerHTML = dashboardHTML();
  bindDashboard();
  loadPosts();
}

function setupHTML() {
  return `
    <div class="gate">
      <h1>Ativar o banco compartilhado</h1>
      <p>O painel precisa do Supabase configurado para guardar as reclamações de todos os moradores.</p>
      <ol style="font-size:13.5px;line-height:2;padding-left:18px;margin:0 0 18px">
        <li>Crie um projeto gratuito em <a href="https://supabase.com" target="_blank" rel="noopener" style="color:var(--primary);font-weight:700">supabase.com</a></li>
        <li>Abra <strong>SQL Editor</strong> e rode o arquivo <code>supabase/schema.sql</code></li>
        <li>Em <strong>Project Settings → API</strong>, copie a URL e a chave <code>anon public</code></li>
        <li>Cole em <code>js/config.js</code> e publique novamente</li>
      </ol>
      <pre>export const SUPABASE_URL = "https://SEUPROJETO.supabase.co";
export const SUPABASE_ANON_KEY = "eyJhbGciOi...";</pre>
      <div class="gate__hint">
        Depois disso, crie o acesso da equipe em <strong>Authentication → Users → Add user</strong>.
        Desative o cadastro público em <strong>Authentication → Providers → Email</strong>.
        O guia completo está em <code>COMO-ATIVAR-BANCO.md</code>.
      </div>
    </div>`;
}

function loginHTML() {
  return `
    <div class="gate">
      <h1>Painel de gestão</h1>
      <p>Entre com o e-mail e a senha da equipe responsável pelas reclamações.</p>
      <form id="loginForm" novalidate>
        <label class="admin-label" for="loginEmail">E-mail
          <input class="field" id="loginEmail" name="email" type="email" autocomplete="username"
            inputmode="email" autocapitalize="none" autocorrect="off" spellcheck="false" required
            placeholder="equipe@cacapava.sp.gov.br" />
        </label>
        <label class="admin-label" for="loginPass">Senha
          <span class="pass-wrap">
            <input class="field" id="loginPass" name="password" type="password" autocomplete="current-password"
              autocapitalize="none" autocorrect="off" spellcheck="false" required placeholder="••••••••" />
            <button class="pass-toggle" type="button" id="passToggle" aria-pressed="false" aria-label="Mostrar senha">Mostrar</button>
          </span>
        </label>
        <button class="btn btn--primary btn--block" type="submit" id="loginBtn">Entrar</button>
      </form>
      <div class="gate__hint">
        Acesso restrito à equipe. Se aparecer “e-mail ou senha incorretos”, toque em <strong>Mostrar</strong> para conferir o que foi digitado — e veja se o Caps Lock está ligado.
      </div>
    </div>`;
}

async function onLogin(event) {
  event.preventDefault();
  const email = $("#loginEmail").value.trim().toLowerCase();
  const password = $("#loginPass").value.trim();
  const btn = $("#loginBtn");
  if (!email || !password) return toast("Preencha e-mail e senha.", "error");
  if (!email.includes("@") || !email.includes(".")) return toast("Confira o e-mail: falta o @ ou o final (ex.: @gmail.com).", "error");
  if (btn) {
    btn.disabled = true;
    btn.textContent = "Entrando…";
  }
  try {
    await signIn(email, password);
    render();
  } catch (err) {
    toast(err.message || "Não foi possível entrar.", "error");
    if (btn) {
      btn.disabled = false;
      btn.textContent = "Entrar";
    }
  }
}

function dashboardHTML() {
  return `
    <div id="dashRoot">
      <div class="dash-head">
        <div>
          <h1>Reclamações da cidade</h1>
          <p id="dashSub">Carregando…</p>
        </div>
        <div class="detail-actions">
          <button class="btn btn--ghost" type="button" data-action="reload">Atualizar</button>
          <button class="btn btn--ghost" type="button" data-action="csv">Baixar CSV</button>
        </div>
      </div>

      <div class="stat-row" id="statRow"></div>

      <div class="toolbar">
        <input class="field toolbar__search" id="fSearch" type="search" placeholder="Buscar por título, bairro ou rua…" autocomplete="off" />
        <select class="field" id="fStatus" aria-label="Filtrar por status">
          <option value="all">Todos os status</option>
          <option value="aberto">Abertos</option>
          <option value="analise">Em análise</option>
          <option value="resolvido">Resolvidos</option>
        </select>
        <select class="field" id="fCategory" aria-label="Filtrar por categoria">
          <option value="all">Todas as categorias</option>
          ${CATEGORIES.map((c) => `<option value="${c.id}">${esc(c.name)}</option>`).join("")}
        </select>
        <select class="field" id="fSecretaria" aria-label="Filtrar por secretaria">
          <option value="all">Todas as secretarias</option>
          <option value="__none">Sem encaminhamento</option>
          ${SECRETARIAS.map((s) => `<option value="${esc(s)}">${esc(s)}</option>`).join("")}
        </select>
        <select class="field" id="fOrder" aria-label="Ordenar">
          <option value="recent">Mais recentes</option>
          <option value="supports">Mais apoiadas</option>
        </select>
        <button class="btn btn--ghost" type="button" data-action="clear-filters">Limpar</button>
      </div>

      <div class="workspace">
        <div class="list-panel" id="claimList"></div>
        <aside class="detail-panel" id="detailPanel">
          <div class="detail-empty">Selecione uma reclamação para ver os detalhes, responder e encaminhar.</div>
        </aside>
      </div>
    </div>`;
}

function bindDashboard() {
  const search = $("#fSearch");
  let timer = null;
  search?.addEventListener("input", () => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      state.filters.q = search.value.trim().toLowerCase();
      renderList();
    }, 180);
  });
  $("#fStatus")?.addEventListener("change", (e) => {
    state.filters.status = e.target.value;
    renderList();
  });
  $("#fCategory")?.addEventListener("change", (e) => {
    state.filters.category = e.target.value;
    renderList();
  });
  $("#fSecretaria")?.addEventListener("change", (e) => {
    state.filters.secretaria = e.target.value;
    renderList();
  });
  $("#fOrder")?.addEventListener("change", (e) => {
    state.filters.order = e.target.value;
    renderList();
  });
}

async function loadPosts() {
  state.loading = true;
  const sub = $("#dashSub");
  if (sub) sub.textContent = "Carregando reclamações…";
  try {
    const rows = await rpc("cr_admin_list");
    state.posts = (rows || []).map((r) => ({
      ...r,
      createdAt: Number(r.createdAt || 0),
      supports: Number(r.supports || 0),
      comments: r.comments || [],
      media: r.media || [],
    }));
    if (state.selected && !state.posts.some((p) => p.id === state.selected)) state.selected = null;
    renderStats();
    renderList();
    renderDetail();
    if (sub) {
      sub.textContent = `${state.posts.length} reclamação(ões) · atualizado ${new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}`;
    }
  } catch (err) {
    toast(err.message || "Não foi possível carregar as reclamações.", "error");
    if (!state.session) render();
    else if (sub) sub.textContent = "Falha ao carregar. Tente novamente.";
  } finally {
    state.loading = false;
  }
}

function renderStats() {
  const row = $("#statRow");
  if (!row) return;
  const counts = {
    total: state.posts.length,
    aberto: state.posts.filter((p) => p.status === "aberto").length,
    analise: state.posts.filter((p) => p.status === "analise").length,
    resolvido: state.posts.filter((p) => p.status === "resolvido").length,
  };
  row.innerHTML = `
    <div class="stat-box"><strong>${counts.total}</strong><span>Total</span></div>
    <div class="stat-box"><strong>${counts.aberto}</strong><span>Aguardando</span></div>
    <div class="stat-box"><strong>${counts.analise}</strong><span>Em análise</span></div>
    <div class="stat-box"><strong>${counts.resolvido}</strong><span>Resolvidas</span></div>`;
}

function visiblePosts() {
  const f = state.filters;
  let list = state.posts.filter((p) => {
    if (f.status !== "all" && p.status !== f.status) return false;
    if (f.category !== "all" && p.category !== f.category) return false;
    if (f.secretaria === "__none" && p.secretaria) return false;
    if (f.secretaria !== "all" && f.secretaria !== "__none" && p.secretaria !== f.secretaria) return false;
    if (f.q) {
      const hay = `${p.title} ${p.neighborhood} ${p.address} ${p.description} ${p.author}`.toLowerCase();
      if (!hay.includes(f.q)) return false;
    }
    return true;
  });
  list = list.sort((a, b) =>
    f.order === "supports" ? b.supports - a.supports || b.createdAt - a.createdAt : b.createdAt - a.createdAt
  );
  return list;
}

function renderList() {
  const box = $("#claimList");
  if (!box) return;
  const list = visiblePosts();
  if (!list.length) {
    box.innerHTML = `<div class="empty-list">Nenhuma reclamação encontrada com esses filtros.</div>`;
    return;
  }
  box.innerHTML = list
    .map((p) => {
      const cat = categoryById(p.category);
      const first = p.media?.[0];
      const thumb =
        first && first.type === "image"
          ? `<img src="${esc(first.src)}" alt="" loading="lazy" />`
          : esc(cat.emoji);
      return `
        <button class="claim${state.selected === p.id ? " is-active" : ""}" type="button" data-id="${p.id}">
          <span class="claim__thumb">${thumb}</span>
          <span class="claim__body">
            <strong>${esc(p.title)}</strong>
            <span class="claim__meta">
              <span>${esc(cat.name)}</span><span class="sep">·</span>
              <span>${esc(p.neighborhood || "Bairro não informado")}</span><span class="sep">·</span>
              <span>${timeAgo(p.createdAt)}</span>
              ${p.encaminhadoPara ? `<span class="sep">·</span><span>${esc(p.encaminhadoPara)}</span>` : ""}
            </span>
          </span>
          <span class="claim__right">
            <span class="status-pill" data-tone="${STATUS[p.status]?.tone || "open"}"><span class="s-dot"></span>${STATUS[p.status]?.label || p.status}</span>
            <span class="claim__sup">👏 ${p.supports} · 💬 ${p.comments.length}</span>
          </span>
        </button>`;
    })
    .join("");
}

function selectedPost() {
  return state.posts.find((p) => p.id === state.selected) || null;
}

function renderDetail() {
  const panel = $("#detailPanel");
  if (!panel) return;
  const p = selectedPost();
  if (!p) {
    panel.classList.remove("is-open");
    panel.innerHTML = `<div class="detail-empty">Selecione uma reclamação para ver os detalhes, responder e encaminhar.</div>`;
    return;
  }
  const cat = categoryById(p.category);
  panel.innerHTML = `
    <div class="detail-scroll">
      <div class="detail-head">
        <h2>${esc(p.title)}</h2>
        <button class="detail-close" type="button" data-action="close-detail" aria-label="Fechar detalhes">✕</button>
      </div>
      <div class="detail-meta">
        <span class="status-pill" data-tone="${STATUS[p.status]?.tone || "open"}"><span class="s-dot"></span>${STATUS[p.status]?.label || p.status}</span>
        <span class="cat-pill" style="--cat-color:${cat.color}">${cat.emoji} ${esc(cat.name)}</span>
        <span>Protocolo #${protocol(p.id)}</span>
      </div>
      <div class="detail-meta">
        <span>👤 ${esc(p.anonymous ? "Anônimo" : p.author)}</span>
        <span>·</span>
        <span>${esc(p.neighborhood)}</span>
        ${p.address ? `<span>·</span><span>${esc(p.address)}</span>` : ""}
        <span>·</span>
        <span>${dateFull(p.createdAt)}</span>
        <span>·</span>
        <span>👏 ${p.supports} apoios</span>
      </div>

      <p class="detail-desc">${esc(p.description)}</p>

      ${
        p.media?.length
          ? `<div class="detail-media">${p.media
              .map((m) =>
                m.type === "video"
                  ? `<video src="${esc(m.src)}" controls preload="metadata" playsinline></video>`
                  : `<a href="${esc(m.src)}" target="_blank" rel="noopener"><img src="${esc(m.src)}" alt="Foto da reclamação" loading="lazy" /></a>`
              )
              .join("")}</div>`
          : ""
      }

      <div class="detail-section">
        <h3>Status</h3>
        <div class="status-actions">
          ${Object.entries(STATUS)
            .map(
              ([key, s]) =>
                `<button class="chip-btn${p.status === key ? " is-on" : ""}" type="button" data-action="set-status" data-status="${key}">${s.label}</button>`
            )
            .join("")}
        </div>
      </div>

      <div class="detail-section">
        <h3>Encaminhamento</h3>
        <div class="field-row">
          <label class="admin-label">Secretaria
            <select id="dSecretaria">
              <option value="">Não encaminhado</option>
              ${SECRETARIAS.map(
                (s) => `<option value="${esc(s)}"${p.secretaria === s ? " selected" : ""}>${esc(s)}</option>`
              ).join("")}
            </select>
          </label>
          <label class="admin-label">Vereador / responsável
            <input id="dDestino" type="text" maxlength="80" value="${esc(p.encaminhadoPara || "")}" placeholder="Ex.: Vereador João / Setor de Obras" />
          </label>
        </div>
        <div class="detail-actions">
          <button class="btn btn--primary" type="button" data-action="save-forward">Salvar encaminhamento</button>
          <button class="btn btn--ghost" type="button" data-action="copy">Copiar texto</button>
          <button class="btn btn--ghost" type="button" data-action="whatsapp">WhatsApp</button>
          <button class="btn btn--ghost" type="button" data-action="email">E-mail</button>
        </div>
        ${
          p.encaminhadoEm
            ? `<p style="font-size:11.5px;color:var(--muted);margin:10px 0 0">Encaminhado em ${dateFull(p.encaminhadoEm)}</p>`
            : ""
        }
      </div>

      <div class="detail-section">
        <h3>Resposta oficial</h3>
        <textarea class="admin-textarea" id="dReply" maxlength="1200" placeholder="Ex.: Equipe informada. A previsão de reparo é até 20/12.">${esc(p.officialReply || "")}</textarea>
        <div class="detail-actions">
          <button class="btn btn--primary" type="button" data-action="reply">Publicar resposta</button>
          <a class="btn btn--ghost" href="${APP_URL}#/inicio" target="_blank" rel="noopener">Abrir no app</a>
        </div>
        ${
          p.comments.length
            ? `<div class="comment-list" style="margin-top:14px">
                ${p.comments
                  .slice()
                  .sort((a, b) => a.createdAt - b.createdAt)
                  .map(
                    (c) => `
                    <div class="comment-item${c.official ? " is-official" : ""}">
                      <strong>${esc(c.author)}</strong> <span style="color:var(--muted);font-size:11px">${timeAgo(c.createdAt)}</span>
                      <p>${esc(c.text)}</p>
                    </div>`
                  )
                  .join("")}
              </div>`
            : ""
        }
      </div>

      <div class="detail-section">
        <h3>Anotação interna</h3>
        <textarea class="admin-textarea" id="dNote" maxlength="1000" placeholder="Visível apenas para a equipe.">${esc(p.adminNote || "")}</textarea>
        <div class="detail-actions">
          <button class="btn btn--ghost" type="button" data-action="save-note">Salvar anotação</button>
          <button class="btn btn--danger" type="button" data-action="delete">Excluir reclamação</button>
        </div>
      </div>
    </div>`;
  panel.classList.add("is-open");
}

/* ============================================================
   Ações
   ============================================================ */

async function updatePost(patch, successMessage) {
  const p = selectedPost();
  if (!p) return;
  try {
    await rpc("cr_admin_update", {
      p_id: p.id,
      p_status: patch.status ?? null,
      p_secretaria: patch.secretaria ?? null,
      p_encaminhado: patch.encaminhado ?? null,
      p_note: patch.note ?? null,
    });
    await loadPosts();
    if (successMessage) toast(successMessage, "success");
  } catch (err) {
    toast(err.message || "Não foi possível salvar.", "error");
  }
}

async function replyOfficial() {
  const p = selectedPost();
  if (!p) return;
  const text = $("#dReply")?.value.trim();
  if (!text) return toast("Escreva a resposta oficial.", "error");
  try {
    await rpc("cr_admin_reply", { p_id: p.id, p_text: text });
    if (p.status === "aberto") {
      await rpc("cr_admin_update", { p_id: p.id, p_status: "analise" }).catch(() => {});
    }
    await loadPosts();
    toast("Resposta oficial publicada.", "success");
  } catch (err) {
    toast(err.message || "Não foi possível publicar a resposta.", "error");
  }
}

function forwardingText(p) {
  const cat = categoryById(p.category);
  const lines = [
    `*Caçapava Resolve — encaminhamento*`,
    ``,
    `Protocolo: #${protocol(p.id)}`,
    `Assunto: ${p.title}`,
    `Categoria: ${cat.name}`,
    `Bairro: ${p.neighborhood}${p.address ? ` — ${p.address}` : ""}`,
    `Registrado em: ${dateFull(p.createdAt)}`,
    `Apoios da comunidade: ${p.supports}`,
    `Status atual: ${STATUS[p.status]?.label || p.status}`,
    p.secretaria ? `Secretaria sugerida: ${p.secretaria}` : null,
    p.encaminhadoPara ? `Encaminhado para: ${p.encaminhadoPara}` : null,
    ``,
    `Descrição: ${p.description}`,
    p.media?.length ? `` : null,
    p.media?.length ? `Fotos/vídeos: ${p.media.map((m) => m.src).join(" ")}` : null,
    ``,
    `Acompanhe no app: ${APP_URL}`,
    ``,
    `Mensagem gerada pelo painel de gestão do Caçapava Resolve.`,
  ].filter(Boolean);
  return lines.join("\n");
}

async function copyForwarding() {
  const p = selectedPost();
  if (!p) return;
  try {
    await navigator.clipboard.writeText(forwardingText(p));
    toast("Texto copiado. Cole no ofício, e-mail ou grupo.", "success");
  } catch {
    toast("Não foi possível copiar automaticamente.", "error");
  }
}

function openWhatsApp() {
  const p = selectedPost();
  if (!p) return;
  window.open(`https://wa.me/?text=${encodeURIComponent(forwardingText(p))}`, "_blank", "noopener");
}

function openEmail() {
  const p = selectedPost();
  if (!p) return;
  const subject = `Encaminhamento #${protocol(p.id)} — ${p.title}`;
  location.href = `mailto:?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(forwardingText(p))}`;
}

async function deleteSelected() {
  const p = selectedPost();
  if (!p) return;
  if (!window.confirm(`Excluir a reclamação "#${protocol(p.id)} — ${p.title}"? Não pode ser desfeito.`)) return;
  try {
    await rpc("cr_admin_delete", { p_id: p.id });
    state.selected = null;
    await loadPosts();
    toast("Reclamação excluída.", "success");
  } catch (err) {
    toast(err.message || "Não foi possível excluir.", "error");
  }
}

function exportCSV() {
  const list = visiblePosts();
  if (!list.length) return toast("Nada para exportar com esses filtros.", "error");
  const header = [
    "Protocolo",
    "Titulo",
    "Categoria",
    "Bairro",
    "Endereco",
    "Status",
    "Apoios",
    "Comentarios",
    "Autor",
    "Anonimo",
    "Secretaria",
    "Encaminhado para",
    "Encaminhado em",
    "Registrado em",
    "Resposta oficial",
    "Link",
  ];
  const cell = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const rows = list.map((p) =>
    [
      `#${protocol(p.id)}`,
      p.title,
      categoryById(p.category).name,
      p.neighborhood,
      p.address,
      STATUS[p.status]?.label || p.status,
      p.supports,
      p.comments.length,
      p.anonymous ? "Anônimo" : p.author,
      p.anonymous ? "Sim" : "Não",
      p.secretaria,
      p.encaminhadoPara,
      p.encaminhadoEm ? dateFull(p.encaminhadoEm) : "",
      dateFull(p.createdAt),
      p.officialReply,
      APP_URL,
    ]
      .map(cell)
      .join(";")
  );
  const csv = "\ufeff" + [header.map(cell).join(";"), ...rows].join("\r\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = `cacapava-resolve-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(link.href), 2000);
  toast(`${list.length} reclamação(ões) exportada(s).`, "success");
}

/* ============================================================
   Eventos
   ============================================================ */

document.addEventListener("click", (event) => {
  const claim = event.target.closest(".claim");
  if (claim) {
    state.selected = claim.dataset.id;
    renderList();
    renderDetail();
    return;
  }

  const btn = event.target.closest("[data-action]");
  if (!btn) return;
  const action = btn.dataset.action;

  if (action === "reload") return loadPosts();
  if (action === "csv") return exportCSV();
  if (action === "close-detail") {
    state.selected = null;
    renderList();
    renderDetail();
    return;
  }
  if (action === "set-status") return updatePost({ status: btn.dataset.status }, "Status atualizado.");
  if (action === "save-forward") {
    return updatePost(
      {
        secretaria: $("#dSecretaria")?.value || "",
        encaminhado: $("#dDestino")?.value.trim() || "",
      },
      "Encaminhamento salvo."
    );
  }
  if (action === "reply") return replyOfficial();
  if (action === "save-note") return updatePost({ note: $("#dNote")?.value.trim() || "" }, "Anotação salva.");
  if (action === "copy") return copyForwarding();
  if (action === "whatsapp") return openWhatsApp();
  if (action === "email") return openEmail();
  if (action === "delete") return deleteSelected();
  if (action === "clear-filters") {
    state.filters = { q: "", status: "all", category: "all", secretaria: "all", order: "recent" };
    $("#fSearch").value = "";
    $("#fStatus").value = "all";
    $("#fCategory").value = "all";
    $("#fSecretaria").value = "all";
    $("#fOrder").value = "recent";
    return renderList();
  }
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") {
    state.selected = null;
    renderList();
    renderDetail();
  }
});

$("#logoutBtn")?.addEventListener("click", () => {
  clearSession();
  state.posts = [];
  state.selected = null;
  render();
});

/* ============================================================
   Início
   ============================================================ */

async function init() {
  state.session = loadSession();
  render();
}

init();
