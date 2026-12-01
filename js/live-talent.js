/* =========================================================
   BS GROUP INTERNATIONAL — LIVE TALENT FROM BRAND XI
   The player cards and the talent globe read the agency's public
   roster from BRAND XI. Add or update a player on BRAND XI and he
   appears here. If BRAND XI can't be reached, the cards already in
   the page stay on screen and the globe uses them.
========================================================= */
(function () {
  "use strict";

  const CONFIG = {
    api: "https://myoddvhwaapxyxrtkpjm.supabase.co/rest/v1/rpc/public_agency_roster",
    key: "sb_publishable_jfwBpDePWR05v1nyt-xptQ_2e0ahscV",
    agency: "BXI-N3CB-93C7",   // BRAND XI ID of BS Group Entertainment Sports LLC
    photos: "https://myoddvhwaapxyxrtkpjm.supabase.co/storage/v1/object/public/profile-photos/",
    profile: "https://brandxi.co/p/",
    home: "https://brandxi.co/",
    firstBatch: 12,
    hub: { name: "Abu Dhabi", lat: 24.45, lng: 54.38 }
  };

  /* ---------- words ---------- */
  const WORDS = {
    en: {
      all: "All", gk: "Goalkeepers", def: "Defenders", mid: "Midfielders", fwd: "Forwards",
      showAll: n => `Show all ${n} players`, showLess: "Show fewer players",
      live: n => `${n} professional players · profiles on `,
      view: "View profile", video: "Watch highlights", none: "No players in this group yet.",
      players: "Players", countries: "Countries", leagues: "Leagues", nations: "Nationalities",
      player: "player", playersLower: "players", hub: "BS Group International", hubSub: "Headquarters · Abu Dhabi",
      clubIn: "Playing in", bornIn: "Players from", pause: "Pause", play: "Play"
    },
    fr: {
      all: "Tous", gk: "Gardiens", def: "Défenseurs", mid: "Milieux", fwd: "Attaquants",
      showAll: n => `Voir les ${n} joueurs`, showLess: "Voir moins de joueurs",
      live: n => `${n} joueurs professionnels · profils sur `,
      view: "Voir le profil", video: "Voir les temps forts", none: "Aucun joueur dans ce groupe pour le moment.",
      players: "Joueurs", countries: "Pays", leagues: "Championnats", nations: "Nationalités",
      player: "joueur", playersLower: "joueurs", hub: "BS Group International", hubSub: "Siège · Abu Dhabi",
      clubIn: "Évoluent en", bornIn: "Joueurs de", pause: "Pause", play: "Lecture"
    },
    es: {
      all: "Todos", gk: "Porteros", def: "Defensas", mid: "Centrocampistas", fwd: "Delanteros",
      showAll: n => `Ver los ${n} jugadores`, showLess: "Ver menos jugadores",
      live: n => `${n} jugadores profesionales · perfiles en `,
      view: "Ver perfil", video: "Ver resumen", none: "Todavía no hay jugadores en este grupo.",
      players: "Jugadores", countries: "Países", leagues: "Ligas", nations: "Nacionalidades",
      player: "jugador", playersLower: "jugadores", hub: "BS Group International", hubSub: "Sede · Abu Dabi",
      clubIn: "Juegan en", bornIn: "Jugadores de", pause: "Pausa", play: "Reproducir"
    }
  };
  const POSITIONS = {
    "Goalkeeper": ["Goalkeeper", "Gardien de but", "Portero", "gk"],
    "Centre-back": ["Centre-Back", "Défenseur central", "Defensa central", "def"],
    "Left-back": ["Left-Back", "Latéral gauche", "Lateral izquierdo", "def"],
    "Right-back": ["Right-Back", "Latéral droit", "Lateral derecho", "def"],
    "Wing-back": ["Wing-Back", "Piston", "Carrilero", "def"],
    "Defensive midfielder": ["Defensive Midfielder", "Milieu défensif", "Mediocentro defensivo", "mid"],
    "Central midfielder": ["Central Midfielder", "Milieu central", "Mediocentro", "mid"],
    "Attacking midfielder": ["Attacking Midfielder", "Milieu offensif", "Mediapunta", "mid"],
    "Left winger": ["Left Winger", "Ailier gauche", "Extremo izquierdo", "fwd"],
    "Right winger": ["Right Winger", "Ailier droit", "Extremo derecho", "fwd"],
    "Centre-forward": ["Centre-Forward", "Avant-centre", "Delantero centro", "fwd"],
    "Striker": ["Striker", "Buteur", "Delantero", "fwd"]
  };
  const LANG_INDEX = { en: 0, fr: 1, es: 2 };
  const lang = () => (WORDS[document.documentElement.lang] ? document.documentElement.lang : "en");
  const W = () => WORDS[lang()];
  const posName = p => (POSITIONS[p] ? POSITIONS[p][LANG_INDEX[lang()]] : p || "");
  const posGroup = p => {
    if (POSITIONS[p]) return POSITIONS[p][3];
    const s = (p || "").toLowerCase();
    if (/keeper|gardien|portero/.test(s)) return "gk";
    if (/back|defen|central/.test(s)) return "def";
    if (/mid|milieu/.test(s)) return "mid";
    if (/wing|forward|striker|attack|ailier|avant/.test(s)) return "fwd";
    return "";
  };
  const C = window.BS_COUNTRIES || {};
  const countryName = code => (C[code] ? C[code][0] : "");
  const NAME_TO_CODE = {};
  Object.keys(C).forEach(code => { NAME_TO_CODE[fold(C[code][0])] = code; });
  NAME_TO_CODE[fold("USA")] = "US"; NAME_TO_CODE[fold("Ivory Coast")] = "CI"; NAME_TO_CODE[fold("Turkey")] = "TR";

  function fold(s) {
    return (s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  }
  function initials(name) {
    return (name || "").split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0].toUpperCase()).join("");
  }

  /* ---------- the cards already in the page: their photos, and a fallback roster ---------- */
  const grid = document.querySelector(".player-grid");
  const localPhotos = {};
  const fallbackRoster = [];
  if (grid) {
    grid.querySelectorAll(".player-card").forEach(card => {
      const img = card.querySelector("img");
      const name = (card.querySelector("h3") || {}).textContent || (img && img.alt) || "";
      if (img && name) localPhotos[fold(name)] = img.getAttribute("src");
      const league = ((card.querySelector(".player-league") || {}).textContent || "").trim();
      const parts = league.split("·").map(x => x.trim());
      const clubCountry = NAME_TO_CODE[fold(parts[parts.length - 1])] || "";
      fallbackRoster.push({
        name: name.trim(), slug: null, photo: img ? img.getAttribute("src") : null,
        position: ((card.querySelector("small") || {}).textContent || "").trim(),
        club: ((card.querySelector(".player-club") || {}).textContent || "").trim(),
        league: parts.length > 1 ? parts[0] : "", leagueLevel: null,
        clubCountry, clubCountryName: countryName(clubCountry) || parts[parts.length - 1] || "",
        nat: "", natName: "", age: null
      });
    });
  }

  /* ---------- BRAND XI ---------- */
  async function loadRoster() {
    const ctl = new AbortController();
    const timer = setTimeout(() => ctl.abort(), 9000);
    try {
      const res = await fetch(CONFIG.api, {
        method: "POST", signal: ctl.signal,
        headers: { "Content-Type": "application/json", apikey: CONFIG.key },
        body: JSON.stringify({ p_agency: CONFIG.agency })
      });
      if (!res.ok) throw new Error("BRAND XI " + res.status);
      const rows = await res.json();
      if (!Array.isArray(rows) || !rows.length) throw new Error("BRAND XI returned no players");
      return rows.map(r => ({
        name: r.display_name, slug: r.slug,
        photo: r.photo_path ? CONFIG.photos + r.photo_path : localPhotos[fold(r.display_name)] || null,
        position: r.primary_position || "", club: r.club || "", league: r.league || "", leagueLevel: r.league_level,
        clubCountry: r.club_country_code || "", clubCountryName: countryName(r.club_country_code) || r.club_country || "",
        nat: r.nationality_code || "", natName: countryName(r.nationality_code) || r.nationality || "", age: r.age
      }));
    } finally {
      clearTimeout(timer);
    }
  }

  /* =========================================================
     PLAYER CARDS
  ========================================================= */
  const state = { roster: [], live: false, filter: "all", expanded: false };
  let toolbar, moreBtn, liveNote;

  function sortRoster(list) {
    return list.slice().sort((a, b) =>
      (!!b.photo - !!a.photo) ||
      ((a.leagueLevel || 9) - (b.leagueLevel || 9)) ||
      a.name.localeCompare(b.name));
  }

  function cardHTML(p) {
    const w = W();
    const videoId = fold(p.name) + "-video";
    const hasVideo = !!document.getElementById(videoId);
    const media = p.photo
      ? `<img src="${esc(p.photo)}" alt="${esc(p.name)}" loading="lazy" onerror="this.replaceWith(Object.assign(document.createElement('div'),{className:'player-initials',textContent:'${esc(initials(p.name))}'}))">`
      : `<div class="player-initials" aria-hidden="true">${esc(initials(p.name))}</div>`;
    const leagueLine = [p.league, p.clubCountryName].filter(Boolean).join(" · ");
    return `<article class="player-card live-card">
      ${media}
      ${p.slug ? `<a class="player-link" href="${CONFIG.profile + encodeURIComponent(p.slug)}" target="_blank" rel="noopener" aria-label="${esc(w.view)}: ${esc(p.name)}"></a>` : ""}
      <div class="player-info">
        <small>${esc(posName(p.position))}</small>
        <h3>${esc(p.name)}</h3>
        ${p.club ? `<p class="player-club">${esc(p.club)}</p>` : ""}
        ${leagueLine ? `<p class="player-league">${esc(leagueLine)}</p>` : ""}
        ${p.natName ? `<p class="player-international">${esc(p.natName)}</p>` : ""}
        <div class="player-actions">
          ${hasVideo ? `<button class="player-video-btn" type="button" onclick="openPlayerVideo('${videoId}')">▶ ${esc(w.video)}</button>` : ""}
          ${p.slug ? `<span class="player-view">${esc(w.view)} →</span>` : ""}
        </div>
      </div>
    </article>`;
  }

  function renderCards() {
    if (!grid || !state.live) return;
    const w = W();
    const list = sortRoster(state.roster).filter(p => state.filter === "all" || posGroup(p.position) === state.filter);
    const shown = state.expanded ? list : list.slice(0, CONFIG.firstBatch);
    grid.innerHTML = shown.length ? shown.map(cardHTML).join("") : `<p class="roster-empty">${esc(w.none)}</p>`;
    toolbar.querySelectorAll("button").forEach(b => {
      b.textContent = w[b.dataset.group];
      b.classList.toggle("active", b.dataset.group === state.filter);
    });
    liveNote.innerHTML = esc(w.live(state.roster.length)) +
      `<a class="brandxi-link" href="${CONFIG.home}" target="_blank" rel="noopener">BRAND XI</a>`;
    moreBtn.hidden = list.length <= CONFIG.firstBatch;
    moreBtn.textContent = state.expanded ? w.showLess : w.showAll(list.length);
  }

  function setupCards() {
    if (!grid) return;
    toolbar = document.createElement("div");
    toolbar.className = "roster-toolbar";
    toolbar.innerHTML = `<div class="roster-filters">${["all", "gk", "def", "mid", "fwd"].map(g => `<button type="button" data-group="${g}"></button>`).join("")}</div><p class="roster-live"></p>`;
    liveNote = toolbar.querySelector(".roster-live");
    grid.parentNode.insertBefore(toolbar, grid);
    moreBtn = document.createElement("button");
    moreBtn.type = "button";
    moreBtn.className = "btn btn-gold roster-more";
    grid.parentNode.insertBefore(moreBtn, grid.nextSibling);
    toolbar.addEventListener("click", e => {
      const b = e.target.closest("button");
      if (!b) return;
      state.filter = b.dataset.group;
      state.expanded = false;
      renderCards();
    });
    moreBtn.addEventListener("click", () => {
      state.expanded = !state.expanded;
      renderCards();
      if (!state.expanded) document.getElementById("talent").scrollIntoView({ behavior: "smooth" });
    });
    toolbar.hidden = true;
    moreBtn.hidden = true;
  }

  /* =========================================================
     TALENT GLOBE — navy sphere, blue glow, dotted continents
  ========================================================= */
  const stage = document.querySelector(".globe-stage");
  const holder = document.getElementById("talentGlobe");
  const panel = document.getElementById("globePlayerCard");
  const modeButtons = document.querySelectorAll(".globe-mode");
  const CONT = [[[-168,72],[-145,70],[-130,58],[-124,49],[-118,33],[-106,23],[-97,17],[-88,20],[-82,26],[-80,34],[-66,45],[-60,53],[-82,59],[-95,70],[-125,73]],[[-81,12],[-73,8],[-61,10],[-49,1],[-36,-6],[-39,-18],[-49,-29],[-55,-39],[-69,-55],[-76,-35],[-81,-12]],[[-12,36],[2,43],[18,45],[30,40],[42,31],[50,12],[43,-12],[33,-26],[18,-35],[11,-28],[8,-7],[-2,6],[-17,16],[-17,29]],[[-11,36],[-10,43],[-5,50],[6,54],[10,60],[22,70],[45,70],[65,75],[100,73],[130,65],[162,58],[180,55],[178,42],[150,35],[135,28],[122,20],[112,4],[105,-7],[95,5],[82,8],[72,23],[59,25],[46,38],[36,43],[29,40],[23,35],[16,38],[8,43]],[[113,-11],[127,-12],[141,-15],[153,-27],[145,-38],[131,-36],[115,-24]],[[43,-13],[50,-14],[49,-25],[45,-26]],[[-52,60],[-42,60],[-39,70],[-44,82],[-57,83],[-60,70]]];
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const G = {
    yaw: -0.35, pitch: 0.42, sway: 0, playing: !reduced, drag: false, moved: 0, lx: 0, ly: 0, mouse: null,
    points: [], arcs: [], max: 1, dots: [], coast: null, ticks: 0, visible: true, raf: 0, hubS: null,
    size: { w: 0, h: 0 }, mode: "clubs", selected: null,
    zoom: 1, tz: 1, ty: null, tp: null      // zoom, and where the globe is turning to
  };
  const rad = d => d * Math.PI / 180;
  const xyz = (lo, la) => [Math.cos(la) * Math.sin(lo), Math.sin(la), Math.cos(la) * Math.cos(lo)];
  function inside(lon, lat, poly) {
    let c = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const a = poly[i], b = poly[j];
      if ((a[1] > lat) !== (b[1] > lat) && lon < (b[0] - a[0]) * (lat - a[1]) / (b[1] - a[1]) + a[0]) c = !c;
    }
    return c;
  }
  function rot(p) {
    const cy = Math.cos(G.yaw), sy = Math.sin(G.yaw), cp = Math.cos(G.pitch), sp = Math.sin(G.pitch);
    const x = p[0] * cy + p[2] * sy, z = p[2] * cy - p[0] * sy;
    return [x, p[1] * cp - z * sp, p[1] * sp + z * cp];
  }
  function radius() { const { w, h } = G.size; return Math.min(w * 0.47, h * 0.45) * G.zoom; }
  function proj(lng, lat) {
    const { w, h } = G.size, r = radius(), p = rot(xyz(rad(lng), rad(lat)));
    return { x: w / 2 + p[0] * r, y: h / 2 - p[1] * r, z: p[2] };
  }
  function arcPoint(a, b, t) {
    const x = xyz(rad(a.lng), rad(a.lat)), y = xyz(rad(b.lng), rad(b.lat));
    const p = x.map((v, i) => v * (1 - t) + y[i] * t), m = Math.hypot(...p) || 1;
    return rot(p.map(v => v / m)).map(v => v * (1 + 0.16 * Math.sin(Math.PI * t)));
  }
  const markerR = n => 7 + 9 * Math.sqrt(n / G.max);

  for (let lat = -84; lat <= 84; lat += 3) for (let lon = -180; lon < 180; lon += 3)
    if (CONT.some(p => inside(lon, lat, p))) G.dots.push([rad(lon), rad(lat)]);

  async function loadLand() {
    try {
      const [{ feature }, topo] = await Promise.all([
        import("https://cdn.jsdelivr.net/npm/topojson-client@3/+esm"),
        fetch("https://cdn.jsdelivr.net/npm/world-atlas@2/land-110m.json").then(r => { if (!r.ok) throw 0; return r.json(); })
      ]);
      const geo = feature(topo, topo.objects.land), polys = [];
      for (const f of (geo.features || [geo])) {
        const g = f.geometry || f;
        const list = g.type === "Polygon" ? [g.coordinates] : g.type === "MultiPolygon" ? g.coordinates : [];
        for (const rings of list) {
          let x0 = 180, x1 = -180, y0 = 90, y1 = -90;
          for (const [x, y] of rings[0]) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
          polys.push({ rings, x0, x1, y0, y1 });
        }
      }
      if (!polys.length) return;
      const land = (lo, la) => {
        for (const p of polys) {
          if (lo < p.x0 || lo > p.x1 || la < p.y0 || la > p.y1) continue;
          let c = false;
          for (const r of p.rings) if (inside(lo, la, r)) c = !c;
          if (c) return true;
        }
        return false;
      };
      const dots = [];
      for (let la = -58; la <= 80; la += 2.2) {
        const st = Math.min(12, 2.2 / Math.max(0.2, Math.cos(rad(la))));
        for (let lo = -180; lo < 180; lo += st) if (land(lo, la)) dots.push([rad(lo), rad(la)]);
      }
      G.dots = dots;
      G.coast = polys.filter(p => p.y1 > -60).map(p => p.rings[0].map(([x, y]) => [rad(x), rad(y)]));
    } catch (_) { /* the simple continents stay */ }
  }

  function buildGlobeData() {
    const groups = {};
    const keyOf = p => (G.mode === "clubs" ? p.clubCountry : p.nat);
    state.roster.forEach(p => {
      const code = keyOf(p);
      if (!code || !C[code]) return;
      (groups[code] = groups[code] || { code, lat: C[code][1], lng: C[code][2], players: [] }).players.push(p);
    });
    G.points = Object.values(groups);
    G.points.forEach(g => { g.n = g.players.length; });
    G.max = Math.max(1, ...G.points.map(g => g.n));
    G.arcs = [];
    if (G.mode === "clubs") {
      G.points.forEach(g => G.arcs.push({ a: CONFIG.hub, b: g, n: g.n }));
    } else {
      const pairs = {};
      state.roster.forEach(p => {
        if (!p.nat || !p.clubCountry || p.nat === p.clubCountry || !C[p.nat] || !C[p.clubCountry]) return;
        const k = p.nat + ">" + p.clubCountry;
        pairs[k] = pairs[k] || { a: { lat: C[p.nat][1], lng: C[p.nat][2] }, b: { lat: C[p.clubCountry][1], lng: C[p.clubCountry][2] }, n: 0 };
        pairs[k].n++;
      });
      G.arcs = Object.values(pairs);
    }
    closePanel();
    renderStats();
  }

  let statsBox, pauseBtn, tip;
  function renderStats() {
    if (!statsBox) return;
    const w = W();
    const clubCountries = new Set(state.roster.map(p => p.clubCountry).filter(Boolean)).size;
    const leagues = new Set(state.roster.map(p => p.league).filter(Boolean)).size;
    const nations = new Set(state.roster.map(p => p.nat || p.natName).filter(Boolean)).size;
    const items = [[state.roster.length, w.players], [clubCountries, w.countries], [leagues, w.leagues]];
    if (nations) items.push([nations, w.nations]);
    statsBox.innerHTML = items.filter(i => i[0]).map(([n, l]) => `<div><strong>${n}</strong><span>${esc(l)}</span></div>`).join("");
    if (pauseBtn) pauseBtn.textContent = G.playing ? w.pause : w.play;
  }

  function hit() {
    if (!G.mouse) return null;
    let best = null, bd = 1e9;
    if (G.mode === "clubs" && G.hubS && G.hubS.z > 0) {
      const d = Math.hypot(G.mouse.x - G.hubS.x, G.mouse.y - G.hubS.y);
      if (d < 14) { best = "hub"; bd = d; }
    }
    for (const p of G.points) {
      if (!p.s || p.s.z <= 0) continue;
      const d = Math.hypot(G.mouse.x - p.s.x, G.mouse.y - p.s.y);
      if (d < markerR(p.n) + 7 && d < bd) { best = p; bd = d; }
    }
    return best;
  }

  function draw() {
    const canvas = holder.querySelector("canvas");
    const ctx = canvas.getContext("2d");
    const rect = holder.getBoundingClientRect();
    const w = Math.max(240, rect.width), h = Math.max(240, rect.height), dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    }
    G.size = { w, h };
    // glide towards a selected country
    if (G.ty !== null) {
      let d = G.ty - G.yaw; d = Math.atan2(Math.sin(d), Math.cos(d));
      G.yaw += d * 0.08; G.pitch += (G.tp - G.pitch) * 0.08;
    }
    G.zoom += (G.tz - G.zoom) * 0.08;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    const cx = w / 2, cy = h / 2, r = radius();

    // outer blue glow
    const glow = ctx.createRadialGradient(cx, cy, r * 0.85, cx, cy, r * 1.32);
    glow.addColorStop(0, "rgba(40,70,255,0.55)");
    glow.addColorStop(0.35, "rgba(30,60,255,0.22)");
    glow.addColorStop(1, "rgba(0,35,255,0)");
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(cx, cy, r * 1.32, 0, Math.PI * 2); ctx.fill();

    // sphere
    const g = ctx.createRadialGradient(cx - r * 0.35, cy - r * 0.4, r * 0.08, cx, cy, r);
    g.addColorStop(0, "#22369f"); g.addColorStop(0.55, "#0d1a6b"); g.addColorStop(1, "#060d3d");
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();

    ctx.save();
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.clip();
    const line = pts => {
      ctx.beginPath(); let s = false;
      for (const [lo, la] of pts) {
        const p = rot(xyz(lo, la));
        if (p[2] > 0) { const x = cx + p[0] * r, y = cy - p[1] * r; s ? ctx.lineTo(x, y) : ctx.moveTo(x, y); s = true; } else s = false;
      }
      ctx.stroke();
    };
    ctx.strokeStyle = "rgba(138,153,255,0.10)"; ctx.lineWidth = 0.7;
    for (let la = -60; la <= 60; la += 30) { const p = []; for (let lo = -180; lo <= 180; lo += 3) p.push([rad(lo), rad(la)]); line(p); }
    for (let lo = -180; lo < 180; lo += 30) { const p = []; for (let la = -90; la <= 90; la += 3) p.push([rad(lo), rad(la)]); line(p); }
    if (G.coast) { ctx.strokeStyle = "rgba(150,170,255,0.32)"; ctx.lineWidth = 0.8; for (const ring of G.coast) line(ring); }
    ctx.fillStyle = "#9fb0ff";
    const ds = Math.max(0.8, Math.min(w, h) * 0.0023);
    for (const d of G.dots) {
      const p = rot(xyz(d[0], d[1]));
      if (p[2] > 0) { ctx.globalAlpha = 0.22 + 0.6 * p[2]; ctx.beginPath(); ctx.arc(cx + p[0] * r, cy - p[1] * r, ds * (0.65 + 0.35 * p[2]), 0, Math.PI * 2); ctx.fill(); }
    }
    ctx.globalAlpha = 1;
    // inner rim light
    const rim = ctx.createRadialGradient(cx, cy, r * 0.82, cx, cy, r);
    rim.addColorStop(0, "rgba(65,90,252,0)"); rim.addColorStop(1, "rgba(110,135,255,0.38)");
    ctx.fillStyle = rim; ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
    ctx.restore();

    // rim stroke with glow
    ctx.save();
    ctx.shadowColor = "#415AFC"; ctx.shadowBlur = 28;
    ctx.strokeStyle = "rgba(140,160,255,0.75)"; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();

    G.ticks++;
    // arcs with travelling lights
    G.arcs.forEach((a, k) => {
      ctx.beginPath(); let on = false;
      for (let j = 0; j <= 48; j++) {
        const q = arcPoint(a.a, a.b, j / 48);
        if (q[2] > 0) { const x = cx + q[0] * r, y = cy - q[1] * r; on ? ctx.lineTo(x, y) : ctx.moveTo(x, y); on = true; } else on = false;
      }
      ctx.strokeStyle = "rgba(130,150,255,0.55)"; ctx.lineWidth = 1 + Math.min(2, a.n * 0.25); ctx.stroke();
      const q = arcPoint(a.a, a.b, (G.ticks * 0.004 + k * 0.137) % 1);
      if (q[2] > 0) {
        const x = cx + q[0] * r, y = cy - q[1] * r;
        ctx.fillStyle = "rgba(120,145,255,0.30)"; ctx.beginPath(); ctx.arc(x, y, 6, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#ffffff"; ctx.beginPath(); ctx.arc(x, y, 2.2, 0, Math.PI * 2); ctx.fill();
      }
    });

    // markers
    for (const p of G.points) p.s = proj(p.lng, p.lat);
    const pulse = (Math.sin(G.ticks * 0.05) + 1) / 2;
    for (const p of [...G.points].sort((a, b) => a.s.z - b.s.z)) {
      if (p.s.z <= 0) continue;
      const rr = markerR(p.n), sel = G.selected === p;
      ctx.save();
      ctx.shadowColor = "#2a4bff"; ctx.shadowBlur = 18;
      ctx.fillStyle = "rgba(65,90,252,0.28)"; ctx.beginPath(); ctx.arc(p.s.x, p.s.y, rr + 4 + pulse * 5, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      ctx.fillStyle = "#ffffff"; ctx.beginPath(); ctx.arc(p.s.x, p.s.y, rr + 2, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = sel ? "#ffffff" : "#0023FF"; ctx.beginPath(); ctx.arc(p.s.x, p.s.y, rr, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = sel ? "#0023FF" : "#ffffff";
      ctx.font = "800 11px Arial, sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText(String(p.n), p.s.x, p.s.y + 0.5);
    }

    // headquarters
    G.hubS = proj(CONFIG.hub.lng, CONFIG.hub.lat);
    if (G.mode === "clubs" && G.hubS.z > 0) {
      ctx.strokeStyle = "rgba(255,255,255,0.55)"; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(G.hubS.x, G.hubS.y, 12 + pulse * 7, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = "#ffffff"; ctx.beginPath(); ctx.arc(G.hubS.x, G.hubS.y, 8, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#0023FF";
      [-3.2, 0, 3.2].forEach(dx => ctx.fillRect(G.hubS.x + dx - 1.1, G.hubS.y - 4, 2.2, 8));
    }

    const hv = hit();
    holder.style.cursor = G.drag ? "grabbing" : hv ? "pointer" : "grab";
    if (hv && !G.drag) {
      const w2 = W(), s = hv === "hub" ? G.hubS : hv.s;
      tip.innerHTML = hv === "hub"
        ? `<b>${esc(w2.hub)}</b>${esc(w2.hubSub)}`
        : `<b>${esc(countryName(hv.code))}</b>${hv.n} ${esc(hv.n === 1 ? w2.player : w2.playersLower)}`;
      tip.style.left = s.x + "px"; tip.style.top = s.y + "px"; tip.classList.add("show");
    } else tip.classList.remove("show");

    if (G.playing && !G.drag && !hv && !G.selected) { G.sway += 0.006; G.yaw += 0.0016 + 0.0008 * Math.cos(G.sway); }
    if (G.visible) G.raf = requestAnimationFrame(draw);
  }

  function openPanel(p) {
    if (!panel) return;
    const w = W();
    G.selected = p;
    G.ty = -rad(p.lng); G.tp = rad(p.lat); G.tz = window.innerWidth < 769 ? 1.45 : 1.7;
    const list = sortRoster(p.players).map(pl => {
      const sub = [posName(pl.position), pl.club, G.mode === "clubs" ? pl.league : pl.clubCountryName].filter(Boolean).join(" · ");
      const inner = `<strong>${esc(pl.name)}</strong><span>${esc(sub)}</span>`;
      return pl.slug
        ? `<a class="globe-card-player" href="${CONFIG.profile + encodeURIComponent(pl.slug)}" target="_blank" rel="noopener">${inner}</a>`
        : `<div class="globe-card-player">${inner}</div>`;
    }).join("");
    panel.innerHTML = `<button type="button" class="globe-card-close" aria-label="Close">×</button>
      <small class="globe-card-mode">${esc(G.mode === "clubs" ? w.clubIn : w.bornIn)}</small>
      <strong class="globe-card-country">${esc(countryName(p.code))}</strong>
      <span class="globe-card-count">${p.n} ${esc(p.n === 1 ? w.player : w.playersLower)}</span>
      <div class="globe-card-list">${list}</div>`;
    panel.hidden = false;
    panel.style.cssText = "";
    panel.querySelector(".globe-card-close").addEventListener("click", closePanel);
  }
  function closePanel() { G.selected = null; G.ty = null; G.tz = 1; if (panel) panel.hidden = true; }

  function setupGlobe() {
    if (!holder || !stage) return false;
    holder.innerHTML = `<canvas role="img" aria-label="Interactive globe of BS Group International players"></canvas>`;
    tip = document.createElement("div"); tip.className = "globe-tip"; holder.appendChild(tip);
    statsBox = document.createElement("div"); statsBox.className = "globe-stats"; stage.appendChild(statsBox);
    pauseBtn = document.createElement("button"); pauseBtn.type = "button"; pauseBtn.className = "globe-pause"; stage.appendChild(pauseBtn);
    pauseBtn.addEventListener("click", () => { G.playing = !G.playing; renderStats(); });

    const pos = e => { const r = holder.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
    holder.addEventListener("pointerdown", e => {
      G.drag = true; G.moved = 0; G.lx = e.clientX; G.ly = e.clientY; G.mouse = pos(e);
      holder.setPointerCapture(e.pointerId);
    });
    holder.addEventListener("pointermove", e => {
      G.mouse = pos(e);
      if (!G.drag) return;
      const dx = e.clientX - G.lx, dy = e.clientY - G.ly;
      G.moved += Math.abs(dx) + Math.abs(dy);
      if (G.moved > 8) G.ty = null;
      G.yaw += dx * 0.006 / G.zoom;
      G.pitch = Math.max(-1.2, Math.min(1.2, G.pitch + dy * 0.005 / G.zoom));
      G.lx = e.clientX; G.ly = e.clientY;
    });
    holder.addEventListener("pointerup", e => {
      G.drag = false;
      if (G.moved < 8) {
        G.mouse = pos(e);
        const hv = hit();
        if (hv && hv !== "hub") openPanel(hv); else if (!hv) closePanel();
      }
      if (e.pointerType !== "mouse") G.mouse = null;
    });
    holder.addEventListener("pointercancel", () => { G.drag = false; });
    holder.addEventListener("pointerleave", () => { if (!G.drag) G.mouse = null; });

    modeButtons.forEach((b, i) => {
      b.addEventListener("click", () => {
        modeButtons.forEach(x => x.classList.toggle("active", x === b));
        G.mode = i === 0 ? "clubs" : "origins";
        buildGlobeData();
      });
    });

    new IntersectionObserver(en => {
      G.visible = en[0].isIntersecting;
      cancelAnimationFrame(G.raf);
      if (G.visible) draw();
    }).observe(stage);
    loadLand();
    return true;
  }

  /* =========================================================
     START
  ========================================================= */
  function apply(roster, live) {
    state.roster = roster;
    state.live = live;
    if (live && toolbar) { toolbar.hidden = false; renderCards(); }
    // with no nationality data, "Player origins" has nothing to show
    const hasOrigins = roster.some(p => p.nat);
    if (modeButtons[1]) modeButtons[1].hidden = !hasOrigins;
    buildGlobeData();
  }

  document.addEventListener("DOMContentLoaded", () => {
    setupCards();
    setupGlobe();   // starts drawing once the globe scrolls into view
    apply(fallbackRoster, false);
    loadRoster()
      .then(roster => apply(roster, true))
      .catch(err => console.info("BS Group talent: using the players in the page.", err.message || err));

    // redraw words when the visitor changes language
    new MutationObserver(() => { renderCards(); renderStats(); if (G.selected) openPanel(G.selected); })
      .observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
  });
})();
