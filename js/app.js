// Caçapava Resolve — aplicativo principal
import {
  CATEGORIES,
  NEIGHBORHOODS,
  STATUS,
  CITY,
  categoryById,
  buildSeedPosts,
} from "./data.js";
import { db } from "./db.js";
import { store } from "./store.js";

/* ============================================================
   Utilidades
   ============================================================ */

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

const esc = (str = "") =>
  String(str).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

const uid = () =>
  typeof crypto !== "undefined" && crypto.randomUUID
    ? crypto.randomUUID()
    : "id-" + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

const timeAgo = (ts) => {
  const diff = Date.now() - ts;
  const min = Math.floor(diff / 60000);
  if (min < 1) return "agora mesmo";
  if (min < 60) return `há ${min} min`;
  const h = Math.floor(min / 60);
  if (h < 24) return `há ${h} h`;
  const d = Math.floor(h / 24);
  if (d === 1) return "ontem";
  if (d < 7) return `há ${d} dias`;
  return new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "short" }).format(ts);
};

const dateFull = (ts) =>
  new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "long", year: "numeric" }).format(ts);

const initials = (name = "") => {
  const clean = name.trim();
  if (!clean || /anônimo/i.test(clean)) return "?";
  const parts = clean.split(/\s+/).filter(Boolean);
  return ((parts[0]?.[0] || "") + (parts.length > 1 ? parts[parts.length - 1][0] : "")).toUpperCase();
};

const AVATAR_COLORS = ["#0b6b53", "#2563a8", "#8a5bd6", "#c2412c", "#b3771b", "#2f7d4f", "#a13f68"];
const avatarColor = (name = "") => {
  let h = 0;
  for (const ch of name) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return AVATAR_COLORS[h % AVATAR_COLORS.length];
};

const mediaUrlCache = new WeakMap();
const mediaSrc = (m) => {
  if (!m) return "";
  if (m.src) return m.src;
  if (m.blob) {
    if (!mediaUrlCache.has(m)) mediaUrlCache.set(m, URL.createObjectURL(m.blob));
    return mediaUrlCache.get(m);
  }
  return "";
};

const ICONS = {
  heart: `<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20.3S4 15.2 4 9.6a4.6 4.6 0 0 1 8-3.1 4.6 4.6 0 0 1 8 3.1c0 5.6-8 10.7-8 10.7Z"/></svg>`,
  comment: `<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M21 11.6a8.4 8.4 0 0 1-9 8.4 9.6 9.6 0 0 1-3.2-.6L3 21l1.6-4.7A8.4 8.4 0 1 1 21 11.6Z"/></svg>`,
  pin: `<svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M12 21s7-5.8 7-11.6A7 7 0 0 0 5 9.4C5 15.2 12 21 12 21Z"/><circle cx="12" cy="9.5" r="2.4"/></svg>`,
  share: `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="18" cy="5" r="2.6"/><circle cx="6" cy="12" r="2.6"/><circle cx="18" cy="19" r="2.6"/><path d="m8.3 10.7 7.4-4.3M8.3 13.3l7.4 4.3"/></svg>`,
  search: `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.2-3.2"/></svg>`,
  camera: `<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4 8.5h3l1.6-2.2h6.8L17 8.5h3a1.5 1.5 0 0 1 1.5 1.5v8A1.5 1.5 0 0 1 20 19.5H4A1.5 1.5 0 0 1 2.5 18v-8A1.5 1.5 0 0 1 4 8.5Z"/><circle cx="12" cy="13.5" r="3.4"/></svg>`,
};

const catPill = (cat, small = false) =>
  `<span class="cat-pill" style="--cat-color:${cat.color}">${cat.emoji} ${esc(cat.name)}</span>`;

const statusPill = (status, plain = false) => {
  const s = STATUS[status] || STATUS.aberto;
  return `<span class="status-pill${plain ? " status-pill--plain" : ""}" data-tone="${s.tone}"><span class="s-dot"></span>${s.label}</span>`;
};

const avatar = (name, cls = "mini-avatar") =>
  `<span class="${cls}" style="background:${avatarColor(name)}" aria-hidden="true">${esc(initials(name))}</span>`;

/* ============================================================
   Estado
   ============================================================ */

const PAGE_SIZE = 500; // margem de segurança; o feed mostra tudo localmente

const state = {
  posts: [],
  route: "inicio",
  filters: { q: "", category: "all", status: "all", neigh: "all", sort: "recent" },
  user: { name: "Você" },
  theme: "light",
  installPrompt: null,
  settings: { notifEnabled: false, notifNeigh: "Centro" },
  draft: null,
  detailId: null,
  lastFocus: null,
};

const tabs = { inicio: "inicio", bairros: "bairros", alertas: "alertas", perfil: "perfil" };

/* ============================================================
   Inicialização
   ============================================================ */

async function boot() {
  const savedTheme = await db.getSetting("theme").catch(() => null);
  state.theme = savedTheme || (window.matchMedia?.("(prefers-color-scheme: dark)").matches ? "dark" : "light");
  applyTheme(state.theme);

  const savedName = await db.getSetting("userName").catch(() => null);
  if (savedName) state.user.name = savedName;

  const notif = await db.getSetting("notif").catch(() => null);
  if (notif) state.settings = { ...state.settings, ...notif };

  if (!store.isRemote()) {
    await ensureSeed();
    state.posts = await db.allPosts();
  } else {
    try {
      state.posts = await store.loadPosts();
    } catch (err) {
      state.posts = [];
      toast(err.message || "Não foi possível carregar as reclamações.", "error");
    }
  }

  bindEvents();
  handleRoute();
  registerSW();
  setupInstall();
}

async function ensureSeed() {
  const seeded = await db.getSetting("seeded").catch(() => null);
  if (seeded) return;
  const seed = buildSeedPosts();
  await db.clearPosts();
  for (const post of seed) await db.putPost(post);
  await db.setSetting("seeded", true);
}

function applyTheme(theme) {
  state.theme = theme;
  document.documentElement.dataset.theme = theme;
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", theme === "dark" ? "#0b1410" : "#0b6b53");
}

async function toggleTheme() {
  applyTheme(state.theme === "dark" ? "light" : "dark");
  await db.setSetting("theme", state.theme);
}

/* ============================================================
   Roteamento
   ============================================================ */

function currentRoute() {
  const raw = location.hash.replace(/^#\/?/, "").split("?")[0].trim();
  return tabs[raw] || "inicio";
}

function handleRoute() {
  state.route = currentRoute();
  $$(".tab").forEach((a) => {
    const active = a.dataset.tab === state.route;
    a.classList.toggle("active", active);
    if (active) a.setAttribute("aria-current", "page");
    else a.removeAttribute("aria-current");
  });
  renderPage(state.route);
  window.scrollTo({ top: 0, behavior: "instant" });
}

function renderPage(route) {
  closeSheet();
  state.detailId = null;
  const main = $("#main");
  if (route === "bairros") main.innerHTML = renderBairros();
  else if (route === "alertas") main.innerHTML = renderAlertas();
  else if (route === "perfil") main.innerHTML = renderPerfil();
  else main.innerHTML = renderFeed();
}

/* ============================================================
   Feed
   ============================================================ */

function renderFeed() {
  const stats = feedStats();
  return `
    <section class="hero" aria-label="Apresentação">
      <span class="hero__crest">
        <img src="assets/brasao-cacapava.png" alt="Brasão de Caçapava" width="480" height="480" />
      </span>
      <span class="hero__eyebrow"><span class="dot"></span>${CITY.name} · ${CITY.state} — participação cidadã</span>
      <h1>Sua cidade,<br /><em>sua voz.</em></h1>
      <p>Registre buracos, iluminação, lixo, saúde e outros problemas do seu bairro com foto e vídeo. Acompanhe as respostas e apoie o que precisa ser resolvido.</p>
      <div class="hero__stats">
        <div class="stat"><strong>${stats.total}</strong><span>reclamações</span></div>
        <div class="stat"><strong>${stats.resolved}</strong><span>resolvidas</span></div>
        <div class="stat"><strong>${stats.neighs}</strong><span>bairros ativos</span></div>
        <div class="stat"><strong>${stats.supports}</strong><span>apoios</span></div>
      </div>
      <div class="hero__cta">
        <button class="btn btn--accent" data-action="open-composer" type="button">
          <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>
          Fazer uma reclamação
        </button>
        <a class="btn btn--on-dark" href="#/bairros">Explorar bairros</a>
      </div>
    </section>

    <div class="toolbar">
      <div class="search">
        ${ICONS.search}
        <input id="searchInput" type="search" placeholder="Buscar por problema, rua ou bairro…" value="${esc(state.filters.q)}" autocomplete="off" aria-label="Buscar reclamações" />
        ${state.filters.q ? `<button class="search__clear" type="button" data-action="clear-search" aria-label="Limpar busca">✕</button>` : ""}
      </div>
      <div class="select-wrap">
        <select id="statusFilter" aria-label="Filtrar por status">
          <option value="all">Todos os status</option>
          ${Object.entries(STATUS).map(([k, v]) => `<option value="${k}" ${state.filters.status === k ? "selected" : ""}>${v.label}</option>`).join("")}
        </select>
      </div>
      <div class="select-wrap">
        <select id="sortFilter" aria-label="Ordenar">
          <option value="recent" ${state.filters.sort === "recent" ? "selected" : ""}>Mais recentes</option>
          <option value="supported" ${state.filters.sort === "supported" ? "selected" : ""}>Mais apoiadas</option>
          <option value="discussed" ${state.filters.sort === "discussed" ? "selected" : ""}>Mais comentadas</option>
        </select>
      </div>
    </div>

    <div class="chips" id="catChips" role="group" aria-label="Filtrar por categoria">
      ${chipsHTML()}
    </div>

    <div id="neighNotice">${neighNoticeHTML()}</div>

    <div class="feed-meta">
      <span id="feedCount">${feedCountText()}</span>
      <span class="only-desktop">${CITY.name} · ${CITY.state}</span>
    </div>

    <div class="feed-grid" id="feedList">${feedCardsHTML()}</div>
  `;
}

function isFiltered() {
  const f = state.filters;
  return !!(f.q || f.category !== "all" || f.status !== "all" || f.neigh !== "all" || f.sort !== "recent");
}

function chipsHTML() {
  return `
    <button class="chip" type="button" data-action="filter-cat" data-cat="all" aria-pressed="${state.filters.category === "all"}">📋 Todas</button>
    ${CATEGORIES.map(
      (c) =>
        `<button class="chip" type="button" data-action="filter-cat" data-cat="${c.id}" aria-pressed="${state.filters.category === c.id}"><span class="emoji">${c.emoji}</span>${esc(c.name)}</button>`
    ).join("")}
    ${isFiltered() ? `<button class="chip chip--clear" type="button" data-action="clear-filters">✕ Limpar filtros</button>` : ""}`;
}

function feedStats() {
  const posts = state.posts;
  return {
    total: posts.length,
    resolved: posts.filter((p) => p.status === "resolvido").length,
    neighs: new Set(posts.map((p) => p.neighborhood)).size,
    supports: posts.reduce((acc, p) => acc + (p.supports || 0), 0),
  };
}

function neighNoticeHTML() {
  if (state.filters.neigh === "all") return "";
  return `
    <div class="active-filter">
      <span>${ICONS.pin} Mostrando apenas <strong>${esc(state.filters.neigh)}</strong></span>
      <button type="button" data-action="clear-neigh" aria-label="Remover filtro de bairro">✕ Limpar</button>
    </div>`;
}

function filteredPosts() {
  const f = state.filters;
  const q = f.q.trim().toLowerCase();
  let list = state.posts.filter((p) => {
    if (f.category !== "all" && p.category !== f.category) return false;
    if (f.status !== "all" && p.status !== f.status) return false;
    if (f.neigh !== "all" && p.neighborhood !== f.neigh) return false;
    if (q) {
      const hay = `${p.title} ${p.description} ${p.neighborhood} ${p.address} ${p.author}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
  if (f.sort === "supported") list = [...list].sort((a, b) => (b.supports || 0) - (a.supports || 0));
  else if (f.sort === "discussed") list = [...list].sort((a, b) => (b.comments?.length || 0) - (a.comments?.length || 0));
  else list = [...list].sort((a, b) => b.createdAt - a.createdAt);
  return list;
}

function feedCountText() {
  const n = filteredPosts().length;
  const total = state.posts.length;
  if (n === total) return `<strong>${total}</strong> ${total === 1 ? "reclamação registrada" : "reclamações registradas"}`;
  return `<strong>${n}</strong> de ${total} reclamações`;
}

function feedCardsHTML() {
  const list = filteredPosts().slice(0, PAGE_SIZE);
  if (!list.length) {
    const hasFilter =
      state.filters.q ||
      state.filters.category !== "all" ||
      state.filters.status !== "all" ||
      state.filters.neigh !== "all";
    return `
      <div class="empty">
        <div class="empty__emoji">${hasFilter ? "🔎" : "🏙️"}</div>
        <h3>${hasFilter ? "Nenhum resultado por aqui" : "A cidade está esperando sua voz"}</h3>
        <p>${hasFilter ? "Tente limpar os filtros ou buscar por outro termo." : "Seja a primeira pessoa a registrar um problema do seu bairro."}</p>
        ${
          hasFilter
            ? `<button class="btn btn--ghost" type="button" data-action="clear-filters">Limpar filtros</button>`
            : `<button class="btn btn--primary" type="button" data-action="open-composer">Fazer a primeira reclamação</button>`
        }
      </div>`;
  }
  return list.map(cardHTML).join("");
}

function cardHTML(p) {
  const cat = categoryById(p.category);
  const first = p.media?.[0];
  const mediaHtml = first
    ? first.type === "video"
      ? `<video src="${mediaSrc(first)}" muted playsinline preload="metadata" aria-hidden="true"></video>`
      : `<img src="${mediaSrc(first)}" alt="${esc(p.title)}" loading="lazy" />`
    : `<div class="media-empty">${ICONS.camera}<span style="margin-top:4px;font-size:11px">Sem mídia</span></div>`;

  return `
    <article class="card">
      <div class="card__media">
        ${mediaHtml}
        <div class="card__status">${statusPill(p.status)}</div>
        ${p.media?.length > 1 ? `<span class="media-count">🖼️ ${p.media.length}</span>` : ""}
      </div>
      <div class="card__body">
        <div class="card__top">
          ${catPill(cat)}
          <span class="loc">${ICONS.pin}${esc(p.neighborhood)}</span>
        </div>
        <h3 class="card__title">${esc(p.title)}</h3>
        <p class="card__desc">${esc(p.description)}</p>
        <div class="card__foot">
          <span class="card__author">
            ${avatar(p.author)}
            <span>${esc(p.author)} · ${timeAgo(p.createdAt)}</span>
          </span>
          <span class="card__actions">
            <button class="action-btn" type="button" data-action="toggle-like" data-like-id="${p.id}" aria-pressed="${!!p.liked}" aria-label="Apoiar esta reclamação">
              ${ICONS.heart}<span data-like-count="${p.id}">${p.supports || 0}</span>
            </button>
            <span class="action-btn" aria-label="Comentários">${ICONS.comment}${p.comments?.length || 0}</span>
          </span>
        </div>
      </div>
      <button class="card__hit" type="button" data-action="open-post" data-id="${p.id}" aria-label="Abrir reclamação: ${esc(p.title)}"></button>
    </article>`;
}

function rerenderFeedList() {
  const listEl = $("#feedList");
  if (!listEl) return;
  listEl.innerHTML = feedCardsHTML();
  const countEl = $("#feedCount");
  if (countEl) countEl.innerHTML = feedCountText();
  const notice = $("#neighNotice");
  if (notice) notice.innerHTML = neighNoticeHTML();
  const chips = $("#catChips");
  if (chips) chips.innerHTML = chipsHTML();
  const clearBtn = $(".search__clear");
  const search = $("#searchInput");
  if (search) {
    if (state.filters.q && !clearBtn) {
      search.insertAdjacentHTML("afterend", `<button class="search__clear" type="button" data-action="clear-search" aria-label="Limpar busca">✕</button>`);
    } else if (!state.filters.q && clearBtn) {
      clearBtn.remove();
    }
  }
}

function updateLikeUI(id) {
  const post = state.posts.find((p) => p.id === id);
  if (!post) return;
  $$(`[data-like-id="${CSS.escape(id)}"]`).forEach((btn) => {
    btn.setAttribute("aria-pressed", String(!!post.liked));
    btn.setAttribute("aria-label", post.liked ? "Remover apoio" : "Apoiar esta reclamação");
  });
  $$(`[data-like-count="${CSS.escape(id)}"]`).forEach((el) => (el.textContent = post.supports));
  const detailCount = $("#detailLikeCount");
  if (detailCount && state.detailId === id) detailCount.textContent = post.supports;
}

async function toggleLike(id) {
  const post = state.posts.find((p) => p.id === id);
  if (!post) return;
  const before = { liked: post.liked, supports: post.supports };
  post.liked = !post.liked;
  post.supports = Math.max(0, (post.supports || 0) + (post.liked ? 1 : -1));
  updateLikeUI(id);
  const ok = await store.support(post);
  if (!ok) {
    post.liked = before.liked;
    post.supports = before.supports;
    updateLikeUI(id);
    toast("Sem conexão. Não foi possível registrar o apoio agora.", "error");
  } else {
    updateLikeUI(id);
  }
}

/* ============================================================
   Bairros
   ============================================================ */

function renderBairros() {
  const counts = NEIGHBORHOODS.map((name) => {
    const list = state.posts.filter((p) => p.neighborhood === name);
    return {
      name,
      total: list.length,
      open: list.filter((p) => p.status !== "resolvido").length,
      resolved: list.filter((p) => p.status === "resolvido").length,
      supports: list.reduce((a, p) => a + (p.supports || 0), 0),
    };
  })
    .filter((n) => n.total > 0)
    .sort((a, b) => b.total - a.total);
  const max = Math.max(1, ...counts.map((c) => c.total));
  const stats = feedStats();

  return `
    <div class="page-head">
      <h1>Bairros de ${CITY.name}</h1>
      <p>Veja onde estão as demandas mais apoiadas da cidade e acompanhe o que já foi resolvido. Toque em um bairro para ver as reclamações.</p>
    </div>

    <div class="stat-cards">
      <div class="stat-card"><strong>${stats.total}</strong><span>reclamações</span></div>
      <div class="stat-card"><strong>${stats.neighs}</strong><span>bairros ativos</span></div>
      <div class="stat-card"><strong>${stats.resolved}</strong><span>resolvidas</span></div>
    </div>

    <div class="section-head">
      <h2>Ranking de participação</h2>
      <p>${counts.length} bairro${counts.length === 1 ? "" : "s"} com registros</p>
    </div>

    ${
      counts.length
        ? `<div class="neigh-grid">
            ${counts
              .map(
                (c, i) => `
              <button class="neigh-row" type="button" data-action="filter-neigh" data-neigh="${esc(c.name)}" aria-label="Ver reclamações de ${esc(c.name)}">
                <span class="neigh-row__rank">${i + 1}</span>
                <span class="neigh-row__main">
                  <span class="neigh-row__title">
                    <span>${esc(c.name)}</span>
                    <small>${c.total} ${c.total === 1 ? "reclamação" : "reclamações"} · ${c.open} aberta${c.open === 1 ? "" : "s"}</small>
                  </span>
                  <span class="bar"><span style="width:${Math.round((c.total / max) * 100)}%"></span></span>
                </span>
                <span class="neigh-row__arrow" aria-hidden="true">→</span>
              </button>`
              )
              .join("")}
          </div>`
        : `<div class="empty"><div class="empty__emoji">🗺️</div><h3>Nenhum bairro com registros ainda</h3><p>As reclamações aparecem aqui assim que forem publicadas.</p></div>`
    }

    <div class="section-head">
      <h2>Todos os bairros</h2>
      <p>${NEIGHBORHOODS.length} bairros e localidades</p>
    </div>
    <div class="search neigh-search">
      ${ICONS.search}
      <input id="neighSearch" type="search" placeholder="Buscar bairro…" autocomplete="off" aria-label="Buscar bairro" />
    </div>
    <div class="chips neigh-chips" id="neighChips">
      ${NEIGHBORHOODS.map((n) => `<button class="chip" type="button" data-action="filter-neigh" data-neigh="${esc(n)}">${esc(n)}</button>`).join("")}
    </div>
    <p class="neigh-empty" id="neighEmpty" hidden>Nenhum bairro encontrado com esse nome.</p>

    <div class="about-card">
      <strong>Por que separar por bairro?</strong><br />
      A visualização por bairro ajuda a identificar regiões com mais demandas e a priorizar ações conjuntas entre moradores, associações e o poder público.
    </div>
  `;
}

/* ============================================================
   Avisos
   ============================================================ */

function renderAlertas() {
  const recent = [...state.posts].sort((a, b) => b.createdAt - a.createdAt).slice(0, 4);
  const official = state.posts
    .flatMap((p) =>
      (p.comments || [])
        .filter((c) => c.official)
        .map((c) => ({ ...c, postId: p.id, postTitle: p.title, postNeigh: p.neighborhood }))
    )
    .sort((a, b) => b.createdAt - a.createdAt)
    .slice(0, 3);

  return `
    <div class="page-head">
      <h1>Avisos</h1>
      <p>Um resumo do que acontece na cidade e das respostas oficiais às reclamações.</p>
    </div>

    <div class="alerts-banner">
      <span class="alerts-banner__icon" aria-hidden="true">📣</span>
      <div>
        <h2>Avisos do seu bairro</h2>
        <p>Escolha um bairro para receber um resumo sempre que houver movimentação. (Neste protótipo, os avisos ficam salvos no aparelho.)</p>
      </div>
    </div>

    <div class="alert-card">
      <div class="setting-row" style="padding-top:0">
        <div class="setting-row__text">
          <strong>Receber avisos</strong>
          <small>Novidades, apoios e respostas sobre o bairro</small>
        </div>
        <label class="switch">
          <input type="checkbox" data-setting="notifEnabled" ${state.settings.notifEnabled ? "checked" : ""} aria-label="Receber avisos do bairro" />
          <span class="switch__track"></span>
        </label>
      </div>
      <div class="setting-row" style="padding-bottom:0">
        <div class="setting-row__text">
          <strong>Bairro de interesse</strong>
          <small>Onde você acompanha as demandas</small>
        </div>
        <div class="select-wrap">
          <select data-setting="notifNeigh" aria-label="Bairro de interesse">
            ${NEIGHBORHOODS.map((n) => `<option value="${esc(n)}" ${state.settings.notifNeigh === n ? "selected" : ""}>${esc(n)}</option>`).join("")}
          </select>
        </div>
      </div>
    </div>

    <div class="section-head">
      <h2>Respostas oficiais</h2>
      <p>${official.length ? "Últimas atualizações" : "Nenhuma ainda"}</p>
    </div>
    ${
      official.length
        ? `<div class="panel">
            ${official
              .map(
                (c) => `
              <button class="my-post" type="button" data-action="open-post" data-id="${c.postId}">
                <span class="my-post__thumb" style="background:var(--primary-soft); color:var(--primary)">🏛️</span>
                <span class="my-post__body">
                  <strong>${esc(c.postTitle)}</strong>
                  <small>${esc(c.postNeigh)} · ${timeAgo(c.createdAt)}</small>
                </span>
                <span class="neigh-row__arrow" aria-hidden="true">→</span>
              </button>`
              )
              .join("")}
          </div>`
        : `<div class="empty" style="padding:36px 20px"><div class="empty__emoji">🏛️</div><h3>Ainda sem respostas oficiais</h3><p>Quando a prefeitura responder uma reclamação, ela aparecerá aqui.</p></div>`
    }

    <div class="section-head">
      <h2>Movimentação recente</h2>
      <a href="#/inicio" style="font-size:13px;color:var(--primary);font-weight:650">Ver tudo →</a>
    </div>
    <div class="panel">
      ${recent
        .map((p) => {
          const cat = categoryById(p.category);
          return `
          <button class="my-post" type="button" data-action="open-post" data-id="${p.id}">
            <span class="my-post__thumb">${cat.emoji}</span>
            <span class="my-post__body">
              <strong>${esc(p.title)}</strong>
              <small>${esc(p.neighborhood)} · ${timeAgo(p.createdAt)} · ${statusPill(p.status, true)}</small>
            </span>
            <span class="neigh-row__arrow" aria-hidden="true">→</span>
          </button>`;
        })
        .join("")}
    </div>

    <div class="about-card">
      <strong>Como funcionarão as notificações na versão final?</strong><br />
      Com o aplicativo publicado e uma base de dados na nuvem, cada morador poderá receber notificações push quando: uma reclamação do seu bairro for respondida, o status mudar ou uma demanda muito apoiada ganhar destaque.
    </div>
  `;
}

/* ============================================================
   Perfil
   ============================================================ */

function renderPerfil() {
  const mine = state.posts.filter((p) => p.mine);
  const supports = mine.reduce((a, p) => a + (p.supports || 0), 0);
  const resolved = mine.filter((p) => p.status === "resolvido").length;

  return `
    <div class="profile-hero">
      <span class="avatar-lg" style="background:${avatarColor(state.user.name)}">${esc(initials(state.user.name))}</span>
      <div style="min-width:0">
        <h1 style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(state.user.name)}</h1>
        <p>Morador(a) de ${CITY.name} · ${CITY.state}</p>
      </div>
      <button class="btn btn--ghost profile-hero__edit" type="button" data-action="edit-name">Editar</button>
    </div>

    <div class="stat-cards">
      <div class="stat-card"><strong>${mine.length}</strong><span>publicações</span></div>
      <div class="stat-card"><strong>${supports}</strong><span>apoios recebidos</span></div>
      <div class="stat-card"><strong>${resolved}</strong><span>resolvidas</span></div>
    </div>

    <div class="section-head">
      <h2>Minhas publicações</h2>
      <p>${mine.length ? `${mine.length} registro${mine.length === 1 ? "" : "s"}` : "Nenhuma ainda"}</p>
    </div>
    ${
      mine.length
        ? `<div class="panel">
            ${mine
              .map((p) => {
                const first = p.media?.[0];
                return `
                <button class="my-post" type="button" data-action="open-post" data-id="${p.id}">
                  ${
                    first && first.type === "image"
                      ? `<img class="my-post__thumb" src="${mediaSrc(first)}" alt="" />`
                      : `<span class="my-post__thumb">${categoryById(p.category).emoji}</span>`
                  }
                  <span class="my-post__body">
                    <strong>${esc(p.title)}</strong>
                    <small>${timeAgo(p.createdAt)} · ${statusPill(p.status, true)}</small>
                  </span>
                  <span class="neigh-row__arrow" aria-hidden="true">→</span>
                </button>`;
              })
              .join("")}
          </div>`
        : `<div class="empty" style="padding:34px 20px">
            <div class="empty__emoji">📝</div>
            <h3>Você ainda não publicou nada</h3>
            <p>Registre um problema do seu bairro. Leva menos de um minuto e pode mudar a sua rua.</p>
            <button class="btn btn--primary" type="button" data-action="open-composer">Criar reclamação</button>
          </div>`
    }

    <div class="section-head"><h2>Preferências</h2></div>
    <div class="panel">
      <div class="setting-row">
        <div class="setting-row__text"><strong>Modo escuro</strong><small>Mais confortável à noite</small></div>
        <label class="switch">
          <input type="checkbox" id="themeSwitch" ${state.theme === "dark" ? "checked" : ""} aria-label="Ativar modo escuro" />
          <span class="switch__track"></span>
        </label>
      </div>
      <div class="setting-row">
        <div class="setting-row__text"><strong>Instalar aplicativo</strong><small>Adicione à tela inicial do celular</small></div>
        <button class="btn btn--ghost" type="button" data-action="install">Instalar</button>
      </div>
      <div class="setting-row">
        <div class="setting-row__text"><strong>Compartilhar aplicativo</strong><small>Envie o link para vizinhos e grupos</small></div>
        <button class="btn btn--ghost" type="button" data-action="share-app">Compartilhar</button>
      </div>
      <div class="setting-row">
        <div class="setting-row__text"><strong>Painel de gestão</strong><small>Responder, moderar e encaminhar reclamações</small></div>
        <a class="btn btn--ghost" href="admin.html">Abrir</a>
      </div>
      <div class="setting-row">
        <div class="setting-row__text">
          <strong>Reclamações compartilhadas</strong>
          <small>${store.isRemote() ? "Ativo — todos os moradores veem as mesmas reclamações" : "Somente neste aparelho — veja o guia para ativar"}</small>
        </div>
        <span class="status-pill" data-tone="${store.isRemote() ? "done" : "progress"}"><span class="s-dot"></span>${store.isRemote() ? "Online" : "Local"}</span>
      </div>
      <div class="setting-row">
        <div class="setting-row__text"><strong>Exportar meus dados</strong><small>Baixe um arquivo com seus registros</small></div>
        <button class="btn btn--ghost" type="button" data-action="export">Exportar</button>
      </div>
      <div class="setting-row">
        <div class="setting-row__text"><strong>Restaurar demonstração</strong><small>Apaga os dados locais e recarrega os exemplos</small></div>
        <button class="btn btn--danger" type="button" data-action="reset">Restaurar</button>
      </div>
    </div>

    <div class="about-card">
      <strong>Caçapava Resolve</strong> · ${store.isRemote() ? "versão compartilhada" : "versão local"}<br />
      ${
        store.isRemote()
          ? "As reclamações são compartilhadas entre todos os moradores. O painel de gestão permite responder oficialmente, mudar o status e encaminhar cada demanda para a secretaria responsável."
          : "Os dados ficam salvos apenas neste aparelho. Para que todos os moradores vejam as mesmas reclamações, ative o banco gratuito seguindo o arquivo COMO-ATIVAR-BANCO.md do projeto."
      }
    </div>

    <section class="credit-card" aria-label="Quem desenvolveu este aplicativo">
      <img
        class="credit-card__logo"
        src="assets/jr-design-digital.png"
        alt="JR Design Digital — criação digital, visual e gráfica"
        width="1082"
        height="262"
        loading="lazy"
      />
      <h3>Desenvolvido pela JR Design Digital</h3>
      <p>
        Este aplicativo foi criado pela <strong>JR Design Digital</strong> — criação digital, visual e gráfica.
        Do projeto visual à programação, feito para aproximar os moradores e o poder público.
      </p>
      <p class="credit-card__pitch">
        <strong>Quer um aplicativo assim?</strong> A JR Design Digital desenvolve apps, sites, identidade visual
        e materiais gráficos para cidades, empresas, campanhas e projetos.
      </p>
      <div class="credit-card__actions">
        <a
          class="btn btn--primary"
          href="https://wa.me/5512981124578?text=Ol%C3%A1!%20Vi%20o%20app%20Ca%C3%A7apava%20Resolve%20e%20quero%20um%20aplicativo%20assim."
          target="_blank"
          rel="noopener"
          >Pedir orçamento no WhatsApp</a
        >
        <a class="btn btn--ghost" href="https://www.instagram.com/jr.design.digital/" target="_blank" rel="noopener">Instagram</a>
        <a class="btn btn--ghost" href="https://jrdesigndigital.com.br" target="_blank" rel="noopener">Site</a>
      </div>
    </section>
  `;
}

/* ============================================================
   Sheets (modal)
   ============================================================ */

function openSheet(html, opts = {}) {
  closeSheet(false);
  state.lastFocus = document.activeElement;
  const root = $("#overlay-root");
  root.innerHTML = `
    <div class="sheet-backdrop" data-action="close-sheet">
      <div class="sheet${opts.wide ? " sheet--wide" : ""}" role="dialog" aria-modal="true" aria-label="${esc(opts.label || "Janela")}">
        <div class="sheet__grab" aria-hidden="true"></div>
        ${html}
      </div>
    </div>`;
  document.body.classList.add("no-scroll");
  requestAnimationFrame(() => {
    const target = root.querySelector("[data-autofocus]") || root.querySelector(".sheet__close");
    target?.focus({ preventScroll: true });
  });
  const body = root.querySelector(".sheet__body");
  if (body) body.scrollTop = 0;
}

function closeSheet(restoreFocus = true) {
  const root = $("#overlay-root");
  if (!root.innerHTML) return;
  root.innerHTML = "";
  document.body.classList.remove("no-scroll");
  state.detailId = null;
  if (restoreFocus && state.lastFocus?.focus) {
    try { state.lastFocus.focus({ preventScroll: true }); } catch { /* ignore */ }
  }
}

/* ============================================================
   Detalhe da reclamação
   ============================================================ */

function openDetail(id) {
  const post = state.posts.find((p) => p.id === id);
  if (!post) {
    toast("Reclamação não encontrada.", "error");
    return;
  }
  openSheet(detailHTML(post), { wide: true, label: "Detalhes da reclamação" });
  state.detailId = id;
}

function detailHTML(p) {
  const cat = categoryById(p.category);
  const media = p.media || [];
  const steps = [
    { key: "aberto", label: "Registrado" },
    { key: "analise", label: "Em análise" },
    { key: "resolvido", label: "Resolvido" },
  ];
  const idx = steps.findIndex((s) => s.key === p.status);
  const comments = p.comments || [];

  return `
    <div class="sheet__head">
      <div>
        <h2>Reclamação</h2>
        <p>${timeAgo(p.createdAt)} · ${esc(p.neighborhood)}</p>
      </div>
      <button class="sheet__close" type="button" data-action="close-sheet" aria-label="Fechar">✕</button>
    </div>

    <div class="sheet__body" id="detailBody">
      ${
        media.length
          ? `<div class="media-strip" aria-label="Mídias da reclamação">
              ${media
                .map((m) =>
                  m.type === "video"
                    ? `<div class="media-item"><video src="${mediaSrc(m)}" controls playsinline preload="metadata"></video></div>`
                    : `<div class="media-item"><img src="${mediaSrc(m)}" alt="${esc(p.title)}" /></div>`
                )
                .join("")}
            </div>`
          : ""
      }

      <div style="margin-top:16px">
        <div class="detail-cat-row">
          ${catPill(cat)}
          ${statusPill(p.status, true)}
        </div>
        <h1 class="detail-title" id="detailTitle">${esc(p.title)}</h1>
        <div class="detail-loc">${ICONS.pin}<span>${esc(p.address || p.neighborhood)} · ${esc(p.neighborhood)}</span></div>
        <p class="detail-desc">${esc(p.description)}</p>

        <div class="detail-meta">
          <div><span>Publicado por</span><strong>${esc(p.author)}</strong></div>
          <div><span>Data</span><strong>${dateFull(p.createdAt)}</strong></div>
          <div><span>Apoios</span><strong id="detailSupports">${p.supports || 0}</strong></div>
          <div><span>Comentários</span><strong id="detailCommentCount">${comments.length}</strong></div>
        </div>

        <div class="timeline" aria-label="Andamento">
          ${steps
            .map((s, i) => {
              const cls = i < idx ? "done" : i === idx ? "done current" : "";
              return `<div class="tl-step ${cls}"><span class="tl-dot">✓</span><span>${s.label}</span></div>`;
            })
            .join("")}
        </div>

        <div class="comments-head">
          <h3>Comentários</h3>
          <span id="commentsCountLabel">${comments.length} ${comments.length === 1 ? "mensagem" : "mensagens"}</span>
        </div>

        <div id="commentsList">
          ${comments.length ? comments.map(commentHTML).join("") : `<p style="font-size:13px;color:var(--muted);padding:6px 0 12px">Seja a primeira pessoa a comentar. Sua participação ajuda a dar visibilidade ao problema.</p>`}
        </div>

        <form class="comment-form" data-form="comment" data-id="${p.id}">
          <input name="comment" type="text" maxlength="280" required placeholder="Escreva um comentário…" aria-label="Escreva um comentário" autocomplete="off" />
          <button class="btn btn--primary" type="submit">Enviar</button>
        </form>

        ${
          p.mine
            ? `<div class="detail-admin">
                ${
                  p.status === "resolvido"
                    ? `<button class="btn btn--ghost" type="button" data-action="reopen-post" data-id="${p.id}">Reabrir reclamação</button>`
                    : `<button class="btn btn--ghost" type="button" data-action="resolve-post" data-id="${p.id}">✓ Marcar como resolvida</button>`
                }
                <button class="btn btn--danger" type="button" data-action="delete-post" data-id="${p.id}">Excluir</button>
              </div>`
            : ""
        }
      </div>
    </div>

    <div class="sheet__footer" style="display:flex;gap:8px">
      <button class="btn btn--primary" style="flex:1" type="button" data-action="toggle-like" data-like-id="${p.id}" aria-pressed="${!!p.liked}">
        ${ICONS.heart} <span>Apoiar</span> · <span id="detailLikeCount">${p.supports || 0}</span>
      </button>
      <button class="btn btn--ghost" type="button" data-action="share-post" data-id="${p.id}" aria-label="Compartilhar reclamação">
        ${ICONS.share}<span class="only-desktop">Compartilhar</span>
      </button>
    </div>`;
}

function commentHTML(c) {
  return `
    <div class="comment">
      ${avatar(c.author)}
      <div class="comment__body">
        <div class="comment__top">
          <strong>${esc(c.author)}</strong>
          ${c.official ? `<span class="official-badge">Oficial</span>` : ""}
          <time>${timeAgo(c.createdAt)}</time>
        </div>
        <p class="comment__text">${esc(c.text)}</p>
      </div>
    </div>`;
}

async function addComment(id, text) {
  const post = state.posts.find((p) => p.id === id);
  if (!post) return;
  const clean = text.trim();
  if (!clean) return;
  const comment = {
    id: uid(),
    author: state.user.name || "Você",
    text: clean.slice(0, 280),
    createdAt: Date.now(),
  };
  post.comments = post.comments || [];
  post.comments.push(comment);
  const ok = await store.addComment(post, comment);
  if (!ok) {
    post.comments.pop();
    toast("Sem conexão. Comentário não enviado.", "error");
    return;
  }
  const list = $("#commentsList");
  if (list) {
    const emptyMsg = list.querySelector("p");
    if (emptyMsg) emptyMsg.remove();
    list.insertAdjacentHTML("beforeend", commentHTML(comment));
  }
  const countLabel = $("#commentsCountLabel");
  if (countLabel)
    countLabel.textContent = `${post.comments.length} ${post.comments.length === 1 ? "mensagem" : "mensagens"}`;
  const detailCount = $("#detailCommentCount");
  if (detailCount) detailCount.textContent = post.comments.length;
  toast("Comentário publicado.", "success");
  rerenderFeedList();
}

/* ============================================================
   Nova reclamação
   ============================================================ */

function openComposer() {
  state.draft = {
    category: "asfalto",
    media: [],
    anonymous: false,
    neighborhood: state.filters.neigh !== "all" ? state.filters.neigh : "Centro",
  };
  openSheet(composerHTML(), { wide: true, label: "Nova reclamação" });
  bindComposer();
}

function composerHTML() {
  const d = state.draft;
  return `
    <div class="sheet__head">
      <div>
        <h2>Nova reclamação</h2>
        <p>Conte o que está acontecendo no seu bairro</p>
      </div>
      <button class="sheet__close" type="button" data-action="close-sheet" aria-label="Fechar">✕</button>
    </div>

    <form class="sheet__body" data-form="post" id="postForm" novalidate>
      <div class="form-alert" id="formAlert" hidden></div>

      <div class="form-section">
        <label for="postTitle">Título <span class="req">*</span></label>
        <input class="field" id="postTitle" name="title" type="text" maxlength="90" required data-autofocus
          placeholder="Ex.: Poste apagado na Rua José de Almeida" autocomplete="off" />
        <span class="counter" id="titleCounter">0/90</span>
      </div>

      <div class="form-section">
        <span class="form-label">Categoria <span class="req">*</span></span>
        <div class="cat-grid" role="group" aria-label="Categoria da reclamação">
          ${CATEGORIES.map(
            (c) => `<button class="cat-option" type="button" data-action="pick-category" data-cat="${c.id}" aria-pressed="${d.category === c.id}">
              <span class="emoji">${c.emoji}</span>${esc(c.name)}
            </button>`
          ).join("")}
        </div>
      </div>

      <div class="form-section">
        <div class="field-row">
          <div>
            <label for="postNeigh">Bairro <span class="req">*</span></label>
            <select class="field" id="postNeigh" name="neighborhood" required>
              ${NEIGHBORHOODS.map((n) => `<option value="${esc(n)}" ${d.neighborhood === n ? "selected" : ""}>${esc(n)}</option>`).join("")}
            </select>
          </div>
          <div>
            <label for="postAddress">Ponto de referência <span class="optional">(opcional)</span></label>
            <input class="field" id="postAddress" name="address" type="text" maxlength="120"
              placeholder="Rua, número ou referência" autocomplete="off" />
          </div>
        </div>
      </div>

      <div class="form-section">
        <label for="postDesc">Descrição <span class="req">*</span></label>
        <textarea class="field" id="postDesc" name="description" maxlength="700" required
          placeholder="Descreva o problema, há quanto tempo acontece e o que você observa no local."></textarea>
        <span class="counter" id="descCounter">0/700</span>
      </div>

      <div class="form-section">
        <span class="form-label">Fotos e vídeos <span class="optional">(até 4)</span></span>
        <label class="drop" id="mediaDrop">
          ${ICONS.camera}
          <span><strong>Toque para adicionar</strong> fotos ou vídeos</span>
          <span style="font-size:11px">JPG, PNG ou MP4 · vídeos até 40 MB</span>
          <input id="mediaInput" type="file" accept="image/*,video/*" multiple aria-label="Adicionar fotos e vídeos" />
        </label>
        <div class="preview-grid" id="previewGrid"></div>
      </div>

      <div class="form-section">
        <label class="check-row" for="anonCheck">
          <input type="checkbox" id="anonCheck" name="anonymous" ${d.anonymous ? "checked" : ""} />
          <span>
            Publicar como anônimo
            <small>Seu nome não aparece na reclamação. Ainda assim, evite publicar dados pessoais de terceiros.</small>
          </span>
        </label>
      </div>

      <div class="form-section" style="margin-bottom:4px">
        <div style="display:flex;gap:8px">
          <button class="btn btn--ghost" type="button" data-action="close-sheet">Cancelar</button>
          <button class="btn btn--primary" type="submit" style="flex:1" id="submitPostBtn">Publicar reclamação</button>
        </div>
        <p style="font-size:11px;color:var(--muted);margin-top:10px;text-align:center">
          Ao publicar, você confirma que as informações são verdadeiras.
        </p>
      </div>
    </form>`;
}

function bindComposer() {
  const input = $("#mediaInput");
  input?.addEventListener("change", async (e) => {
    const files = [...(e.target.files || [])];
    e.target.value = "";
    await addFiles(files);
  });

  const drop = $("#mediaDrop");
  ["dragenter", "dragover"].forEach((ev) =>
    drop?.addEventListener(ev, (e) => {
      e.preventDefault();
      drop.classList.add("dragover");
    })
  );
  ["dragleave", "drop"].forEach((ev) =>
    drop?.addEventListener(ev, (e) => {
      e.preventDefault();
      drop.classList.remove("dragover");
    })
  );
  drop?.addEventListener("drop", async (e) => {
    const files = [...(e.dataTransfer?.files || [])];
    await addFiles(files);
  });

  const title = $("#postTitle");
  title?.addEventListener("input", () => {
    $("#titleCounter").textContent = `${title.value.length}/90`;
  });
  const desc = $("#postDesc");
  desc?.addEventListener("input", () => {
    const el = $("#descCounter");
    el.textContent = `${desc.value.length}/700`;
    el.classList.toggle("over", desc.value.length > 680);
  });
  renderPreviews();
}

async function addFiles(files) {
  if (!files.length) return;
  const d = state.draft;
  if (!d) return;
  const slots = 4 - d.media.length;
  if (slots <= 0) {
    toast("Limite de 4 mídias por reclamação.", "error");
    return;
  }
  const selected = files.slice(0, slots);
  if (files.length > slots) toast(`Apenas ${slots} mídia(s) adicionada(s) — limite de 4.`, "error");

  for (const file of selected) {
    try {
      const item = await fileToMedia(file);
      d.media.push(item);
    } catch (err) {
      toast(err.message || "Não foi possível adicionar o arquivo.", "error");
    }
  }
  renderPreviews();
}

async function fileToMedia(file) {
  if (file.type.startsWith("image/")) {
    if (file.size > 20 * 1024 * 1024) throw new Error("Imagem muito grande (máx. 20 MB).");
    const dataUrl = await compressImage(file);
    return { type: "image", src: dataUrl };
  }
  if (file.type.startsWith("video/")) {
    if (file.size > 40 * 1024 * 1024) throw new Error("Vídeo muito grande (máx. 40 MB).");
    return { type: "video", blob: file };
  }
  throw new Error("Formato não suportado. Use foto ou vídeo.");
}

async function compressImage(file) {
  let bitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    bitmap = await loadImageFallback(file);
  }
  const maxDim = 1600;
  const scale = Math.min(1, maxDim / Math.max(bitmap.width, bitmap.height));
  const width = Math.max(1, Math.round(bitmap.width * scale));
  const height = Math.max(1, Math.round(bitmap.height * scale));
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  ctx.drawImage(bitmap, 0, 0, width, height);
  if (bitmap.close) bitmap.close();
  return canvas.toDataURL("image/jpeg", 0.82);
}

function loadImageFallback(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Não foi possível ler esta imagem."));
    };
    img.src = url;
  });
}

function renderPreviews() {
  const grid = $("#previewGrid");
  if (!grid || !state.draft) return;
  grid.innerHTML = state.draft.media
    .map(
      (m, i) => `
      <div class="preview">
        ${
          m.type === "video"
            ? `<video src="${mediaSrc(m)}" muted playsinline preload="metadata"></video>`
            : `<img src="${mediaSrc(m)}" alt="Prévia ${i + 1}" />`
        }
        <span class="preview__tag">${m.type === "video" ? "Vídeo" : "Foto"}</span>
        <button class="preview__remove" type="button" data-action="remove-media" data-index="${i}" aria-label="Remover mídia ${i + 1}">✕</button>
      </div>`
    )
    .join("");
}

async function submitPost(form) {
  if (!state.draft) return;
  const d = state.draft;
  const field = (name) => form.elements.namedItem(name);
  const titleInput = field("title");
  const descInput = field("description");
  const neighInput = field("neighborhood");
  const addressInput = field("address");
  const anonInput = field("anonymous");
  const title = titleInput.value.trim();
  const description = descInput.value.trim();
  const neighborhood = neighInput.value;
  const address = addressInput.value.trim();
  const btn = $("#submitPostBtn");
  const alert = $("#formAlert");

  const fail = (msg, field) => {
    if (alert) {
      alert.hidden = false;
      alert.textContent = msg;
    }
    field?.focus();
    field?.scrollIntoView({ behavior: "smooth", block: "center" });
  };

  if (title.length < 6) return fail("Escreva um título com pelo menos 6 caracteres.", titleInput);
  if (description.length < 15) return fail("Descreva o problema com pelo menos 15 caracteres.", descInput);
  if (!neighborhood) return fail("Escolha o bairro.", neighInput);

  d.anonymous = !!anonInput?.checked;

  if (btn) {
    btn.disabled = true;
    btn.textContent = "Publicando…";
  }

  const post = {
    id: uid(),
    title,
    description,
    category: d.category,
    neighborhood,
    address,
    status: "aberto",
    createdAt: Date.now(),
    supports: 0,
    comments: [],
    media: d.media,
    author: d.anonymous ? "Anônimo" : state.user.name || "Você",
    mine: true,
    liked: false,
  };

  let saved = post;
  try {
    saved = await store.createPost(post);
  } catch (err) {
    console.error(err);
    if (btn) {
      btn.disabled = false;
      btn.textContent = "Publicar reclamação";
    }
    toast(err.message || "Não foi possível publicar. O armazenamento pode estar cheio.", "error");
    return;
  }

  state.posts.unshift(saved);
  state.filters = { q: "", category: "all", status: "all", neigh: "all", sort: "recent" };
  closeSheet(false);
  toast("Reclamação publicada! Obrigado por participar.", "success");
  if (state.route !== "inicio") location.hash = "#/inicio";
  else renderPage("inicio");
}

/* ============================================================
   Editar nome
   ============================================================ */

function openNameEditor() {
  openSheet(
    `
    <div class="sheet__head">
      <div><h2>Seu nome</h2><p>Como você aparece nas publicações e comentários</p></div>
      <button class="sheet__close" type="button" data-action="close-sheet" aria-label="Fechar">✕</button>
    </div>
    <form class="sheet__body" data-form="name">
      <div class="form-section">
        <label for="nameInput">Nome ou apelido</label>
        <input class="field" id="nameInput" name="name" type="text" maxlength="40" value="${esc(state.user.name)}" required data-autofocus autocomplete="off" />
        <p style="font-size:11.5px;color:var(--muted);margin-top:8px">Use o nome que preferir. Você também pode publicar de forma anônima.</p>
      </div>
      <button class="btn btn--primary btn--block" type="submit">Salvar nome</button>
    </form>`,
    { label: "Editar nome" }
  );
}

async function saveName(form) {
  const input = form.elements.namedItem("name");
  const value = input.value.trim();
  if (!value) {
    toast("Digite um nome.", "error");
    return;
  }
  state.user.name = value.slice(0, 40);
  await db.setSetting("userName", state.user.name);
  // Atualiza o nome nas publicações e comentários próprios
  for (const post of state.posts.filter((p) => p.mine)) {
    if (post.author !== "Anônimo") post.author = state.user.name;
    await db.putPost(post);
  }
  closeSheet();
  renderPage(state.route);
  toast("Nome atualizado.", "success");
}

/* ============================================================
   Ações do perfil / dados
   ============================================================ */

async function exportData() {
  const safe = state.posts.map((p) => ({
    ...p,
    media: (p.media || []).map((m) => ({
      type: m.type,
      ...(m.type === "image" ? { src: m.src } : { note: "vídeo armazenado localmente" }),
    })),
  }));
  const payload = {
    app: "Caçapava Resolve",
    city: `${CITY.name} - ${CITY.state}`,
    exportedAt: new Date().toISOString(),
    posts: safe,
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `cacapava-resolve-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
  toast("Dados exportados.", "success");
}

async function resetDemo() {
  if (!window.confirm("Isso apaga todas as publicações e comentários locais e recarrega os exemplos. Continuar?")) return;
  await db.clearPosts();
  const seed = buildSeedPosts();
  for (const p of seed) await db.putPost(p);
  await db.setSetting("seeded", true);
  state.posts = store.isRemote() ? await store.loadPosts().catch(() => []) : await db.allPosts();
  state.filters = { q: "", category: "all", status: "all", neigh: "all", sort: "recent" };
  closeSheet();
  renderPage(state.route);
  toast("Demonstração restaurada.", "success");
}

async function resolvePost(id, resolved) {
  const post = state.posts.find((p) => p.id === id);
  if (!post) return;
  const before = post.status;
  post.status = resolved ? "resolvido" : "aberto";
  const ok = await store.setStatus(post);
  if (!ok) {
    post.status = before;
    toast("Sem conexão. Não foi possível alterar o status agora.", "error");
    return;
  }
  if (state.detailId === id) {
    openDetail(id);
    $("#overlay-root .sheet__body").scrollTop = 0;
  }
  rerenderFeedList();
  toast(resolved ? "Que ótimo! Reclamação marcada como resolvida." : "Reclamação reaberta.", "success");
}

async function deletePost(id) {
  if (!window.confirm("Excluir esta publicação? Essa ação não pode ser desfeita.")) return;
  const ok = await store.remove(id);
  if (!ok) {
    toast("Sem conexão. Não foi possível excluir agora.", "error");
    return;
  }
  state.posts = state.posts.filter((p) => p.id !== id);
  closeSheet();
  rerenderFeedList();
  if (state.route === "perfil") renderPage("perfil");
  toast("Publicação excluída.", "success");
}

async function sharePost(id) {
  const post = state.posts.find((p) => p.id === id);
  if (!post) return;
  const text = `${post.title} — ${post.neighborhood}, ${CITY.name}/${CITY.state}. Apoie esta reclamação no Caçapava Resolve.`;
  try {
    if (navigator.share) {
      await navigator.share({ title: "Caçapava Resolve", text });
      return;
    }
    await navigator.clipboard.writeText(`${text} ${location.href.split("#")[0]}`);
    toast("Link copiado para a área de transferência.", "success");
  } catch {
    toast("Não foi possível compartilhar.", "error");
  }
}

/* ============================================================
   Toast
   ============================================================ */

function toast(message, type = "info") {
  const root = $("#toast-root");
  if (!root) return;
  const el = document.createElement("div");
  el.className = `toast toast--${type}`;
  el.innerHTML = `<span class="toast__icon">${type === "success" ? "✓" : type === "error" ? "!" : "i"}</span><span>${esc(message)}</span>`;
  root.appendChild(el);
  setTimeout(() => {
    el.style.transition = "opacity .25s ease, transform .25s ease";
    el.style.opacity = "0";
    el.style.transform = "translateY(6px)";
    setTimeout(() => el.remove(), 260);
  }, 3400);
}

/* ============================================================
   PWA / instalação
   ============================================================ */

function setupInstall() {
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    state.installPrompt = e;
    const btn = $("#installBtn");
    if (btn) btn.hidden = false;
  });
  window.addEventListener("appinstalled", () => {
    state.installPrompt = null;
    const btn = $("#installBtn");
    if (btn) btn.hidden = true;
    toast("Aplicativo instalado! 🎉", "success");
  });
}

async function installApp() {
  const isStandalone = window.matchMedia("(display-mode: standalone)").matches;
  if (isStandalone) return toast("O aplicativo já está instalado.", "info");
  if (state.installPrompt) {
    state.installPrompt.prompt();
    const choice = await state.installPrompt.userChoice;
    state.installPrompt = null;
    if (choice?.outcome === "accepted") toast("Instalando…", "success");
    else toast("Instalação cancelada.", "info");
    return;
  }
  openInstallGuide();
}

function openInstallGuide() {
  const link = location.href.split("#")[0];
  openSheet(
    `
    <div class="sheet__head">
      <div><h2>Instalar no celular</h2><p>Sem loja de aplicativos e sem custo</p></div>
      <button class="sheet__close" type="button" data-action="close-sheet" aria-label="Fechar">✕</button>
    </div>
    <div class="sheet__body">
      <div class="install-step">
        <span class="install-step__icon" aria-hidden="true">🤖</span>
        <div>
          <strong>Android (Chrome)</strong>
          <p>Abra o link no Chrome e toque no aviso <b>“Instalar aplicativo”</b> que aparece na tela. Se não aparecer, toque nos <b>três pontinhos</b> e escolha <b>“Adicionar à tela inicial”</b>.</p>
        </div>
      </div>
      <div class="install-step">
        <span class="install-step__icon" aria-hidden="true">🍎</span>
        <div>
          <strong>iPhone (Safari)</strong>
          <p>Abra o link no <b>Safari</b>, toque no botão <b>Compartilhar</b> (quadrado com seta) e escolha <b>“Adicionar à Tela de Início”</b>.</p>
        </div>
      </div>
      <div class="install-step">
        <span class="install-step__icon" aria-hidden="true">💻</span>
        <div>
          <strong>Computador (Chrome/Edge)</strong>
          <p>Clique no ícone de instalação na barra de endereço ou no menu do navegador, em <b>“Instalar Caçapava Resolve”</b>.</p>
        </div>
      </div>

      <div class="install-link">
        <span>Link do aplicativo</span>
        <code>${esc(link)}</code>
      </div>

      <button class="btn btn--primary btn--block" type="button" data-action="share-app" style="margin-top:14px">
        ${ICONS.share} Compartilhar o link
      </button>
      <p style="font-size:11.5px;color:var(--muted);margin-top:10px;text-align:center">
        Dica: no Android, o ícone do app fica igual a um aplicativo instalado. No iPhone, ele abre no Safari.
      </p>
    </div>`,
    { label: "Como instalar o aplicativo" }
  );
}

async function shareApp() {
  const url = location.href.split("#")[0];
  const data = {
    title: "Caçapava Resolve",
    text: "Registre problemas do seu bairro em Caçapava com foto e vídeo, acompanhe as respostas e apoie as demandas da cidade.",
    url,
  };
  try {
    if (navigator.share) {
      await navigator.share(data);
      return;
    }
    await navigator.clipboard.writeText(url);
    toast("Link copiado! Envie para quem quiser.", "success");
  } catch {
    toast("Não foi possível compartilhar agora.", "error");
  }
}

function registerSW() {
  if (!("serviceWorker" in navigator) || location.protocol === "file:") return;
  navigator.serviceWorker.register("./sw.js").catch(() => {
    /* sem suporte ou fora do escopo */
  });
}

/* ============================================================
   Eventos
   ============================================================ */

function bindEvents() {
  document.addEventListener("click", onClick);
  document.addEventListener("submit", onSubmit);
  document.addEventListener("input", onInput);
  document.addEventListener("change", onChange);
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      const root = $("#overlay-root");
      if (root.innerHTML) closeSheet();
    }
  });
  window.addEventListener("hashchange", handleRoute);
}

async function onClick(e) {
  const el = e.target.closest("[data-action]");
  if (!el) return;
  const action = el.dataset.action;

  if (action === "close-sheet") {
    if (el.classList.contains("sheet-backdrop") && e.target !== el) return;
    closeSheet();
    return;
  }

  switch (action) {
    case "open-composer":
      openComposer();
      break;
    case "open-post":
      openDetail(el.dataset.id);
      break;
    case "toggle-like":
      e.stopPropagation();
      await toggleLike(el.dataset.likeId);
      break;
    case "filter-cat":
      state.filters.category = el.dataset.cat;
      rerenderFeedList();
      break;
    case "filter-neigh":
      state.filters.neigh = el.dataset.neigh;
      state.filters.category = "all";
      if (state.route === "inicio") {
        rerenderFeedList();
        $("#feedList")?.scrollIntoView({ behavior: "smooth", block: "start" });
      } else {
        location.hash = "#/inicio";
      }
      break;
    case "clear-neigh":
      state.filters.neigh = "all";
      rerenderFeedList();
      break;
    case "clear-search": {
      state.filters.q = "";
      const input = $("#searchInput");
      if (input) {
        input.value = "";
        input.focus();
      }
      rerenderFeedList();
      break;
    }
    case "clear-filters":
      state.filters = { q: "", category: "all", status: "all", neigh: "all", sort: "recent" };
      renderPage("inicio");
      break;
    case "pick-category":
      if (!state.draft) return;
      state.draft.category = el.dataset.cat;
      $$(".cat-option").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.cat === el.dataset.cat)));
      break;
    case "remove-media":
      if (!state.draft) return;
      state.draft.media.splice(Number(el.dataset.index), 1);
      renderPreviews();
      break;
    case "edit-name":
      openNameEditor();
      break;
    case "export":
      exportData();
      break;
    case "reset":
      resetDemo();
      break;
    case "install":
      installApp();
      break;
    case "resolve-post":
      resolvePost(el.dataset.id, true);
      break;
    case "reopen-post":
      resolvePost(el.dataset.id, false);
      break;
    case "delete-post":
      deletePost(el.dataset.id);
      break;
    case "share-post":
      sharePost(el.dataset.id);
      break;
    case "share-app":
      shareApp();
      break;
    case "toggle-theme":
      toggleTheme();
      break;
    default:
      break;
  }
}

async function onSubmit(e) {
  const form = e.target.closest("form[data-form]");
  if (!form) return;
  e.preventDefault();
  const kind = form.dataset.form;

  if (kind === "post") {
    await submitPost(form);
  } else if (kind === "comment") {
    const input = form.querySelector('input[name="comment"]');
    const text = input?.value || "";
    if (!text.trim()) return;
    input.value = "";
    await addComment(form.dataset.id, text);
  } else if (kind === "name") {
    await saveName(form);
  }
}

function onInput(e) {
  if (e.target.id === "searchInput") {
    state.filters.q = e.target.value;
    rerenderFeedList();
  }
  if (e.target.id === "neighSearch") {
    const q = e.target.value
      .trim()
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "");
    let shown = 0;
    $$("#neighChips .chip").forEach((btn) => {
      const name = (btn.dataset.neigh || "")
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "");
      const match = !q || name.includes(q);
      btn.hidden = !match;
      if (match) shown += 1;
    });
    const empty = $("#neighEmpty");
    if (empty) empty.hidden = shown > 0;
  }
}

async function onChange(e) {
  const t = e.target;

  if (t.id === "statusFilter") {
    state.filters.status = t.value;
    rerenderFeedList();
    return;
  }
  if (t.id === "sortFilter") {
    state.filters.sort = t.value;
    rerenderFeedList();
    return;
  }
  if (t.id === "themeSwitch") {
    applyTheme(t.checked ? "dark" : "light");
    await db.setSetting("theme", state.theme);
    return;
  }
  if (t.dataset.setting) {
    const key = t.dataset.setting;
    state.settings[key] = t.type === "checkbox" ? t.checked : t.value;
    await db.setSetting("notif", state.settings);
    if (key === "notifEnabled") {
      toast(t.checked ? `Avisos ativados para ${state.settings.notifNeigh}.` : "Avisos desativados.", "success");
    } else {
      toast(`Bairro de interesse: ${t.value}.`, "success");
    }
  }
}

/* ============================================================
   Start
   ============================================================ */

document.addEventListener("DOMContentLoaded", () => {
  $("#themeBtn")?.addEventListener("click", toggleTheme);
  $("#installBtn")?.addEventListener("click", installApp);
  $("#newPostBtn")?.addEventListener("click", openComposer);
  setupInstall();
  boot().catch((err) => {
    console.error(err);
    const main = $("#main");
    if (main) {
      main.innerHTML = `<div class="empty"><div class="empty__emoji">⚠️</div><h3>Não foi possível carregar</h3><p>Seu navegador pode estar bloqueando o armazenamento local. Tente abrir em outro navegador ou em uma janela anônima.</p></div>`;
    }
  });
});
