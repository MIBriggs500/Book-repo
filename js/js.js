// ════════════════════════════════
//  SECTION FILES — edit this list to add/remove/reorder sections
// ════════════════════════════════
const sectionFiles = ["sections/home.htm", "sections/read.htm", "sections/about.htm"];

async function loadSections() {
  const main = document.querySelector('main'), parser = new DOMParser();
  const results = await Promise.all(sectionFiles.map(f => fetch(f).then(r => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.text() }).catch(e => { console.error('Could not load section:', f, e); return null })));
  for (const t of results) { if (!t) continue; const sec = parser.parseFromString(t, 'text/html').querySelector('section'); if (sec) main.appendChild(sec) }
}
document.addEventListener('DOMContentLoaded', async () => { await loadSections(); init() });

// ════════════════════════════════
//  CONTENT — chapters
// ════════════════════════════════
const CHAPTERS = [ // add a line per chapter: {title, file}
  { title: 'Prologue', file: 'page/pro.md' },
  { title: 'Chapter One: Chance Encounter', file: 'page/ch1.md' }
];


function init() {
  // ───────── helpers ─────────
  const $ = s => document.querySelector(s);
  const store = { get(k) { try { return localStorage.getItem(k) } catch (e) { return null } }, set(k, v) { try { localStorage.setItem(k, v) } catch (e) { } } };
  const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');

  // ───────── parser (your syntax + cues) ─────────
  function parse(md) {
    const L = md.replace(/\r/g, '').split('\n'), out = []; let buf = [], font = '';
    const cls = () => font ? ` class="f-${font}"` : '';
    const inl = t => t.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').replace(/\*(.+?)\*/g, '<em>$1</em>').replace(/(^|\W)_(.+?)_(?=\W|$)/g, '$1<em>$2</em>');
    const flush = () => { if (buf.length) out.push(`<p${cls()}>${buf.join(' ')}</p>`); buf = [] };
    for (let i = 0; i < L.length; i++) {
      const l = L[i].trim();
      if (!l) { flush(); continue }
      let m = l.match(/^:(font|image|scare):\s*(.*)$/);
      if (m) {
        flush(); const [, k, v] = m;
        if (k === 'font') font = v === 'normal' ? '' : v;
        else if (k === 'image') { const [u, c] = v.split('|'); out.push(`<figure><img src="${esc(u.trim())}" alt="${esc((c || '').trim())}" loading="lazy">${c ? `<figcaption>${esc(c.trim())}</figcaption>` : ''}</figure>`) }
        else out.push(`<i class="cue" data-k="${k}" data-v="${esc(v)}"></i>`);
        continue
      }
      if (l.startsWith('#### ')) { flush(); out.push(`<h4${cls()}>${inl(l.slice(5))}</h4>`); continue }
      if (l.startsWith('### ')) { flush(); out.push(`<h3>${inl(l.slice(4))}</h3>`); continue }
      if (l.startsWith('## ')) { flush(); out.push(`<h2>${inl(l.slice(3))}</h2>`); continue }
      if (l.startsWith('> ')) { flush(); const q = []; while (i < L.length && L[i].trim().startsWith('> ')) { q.push(inl(L[i].trim().slice(2))); i++ } i--; out.push(`<blockquote${cls()}>${q.join('<br>')}</blockquote>`); continue }
      if (/^(-{3,}|\*{3,})$/.test(l)) { flush(); out.push('<hr>'); continue }
      if (l.length > 4 && l.startsWith('::') && l.endsWith('::')) { flush(); out.push(`<p class="etched">${inl(l.slice(2, -2).trim())}</p>`); continue }
      if (l === ':quote:') { flush(); const q = []; i++; while (i < L.length && L[i].trim()) { q.push(inl(L[i].trim())); i++ } out.push(`<p class="quote">${q.join('<br>')}</p>`); continue }
      if (l.startsWith(':quote:')) { flush(); out.push(`<p class="quote">${inl(l.slice(7).trim())}</p>`); continue }
      buf.push(inl(l));
    }
    flush(); return out.join('\n');
  }

  // ───────── jumpscares (only where you place :scare: cues) ─────────
  const SCARES = false; // set to true to switch :scare: cues on
  let scareOn = SCARES;
  function scare(txt) { if (!scareOn) return; const s = $('#scare'); s.textContent = txt || ''; s.classList.add('on'); if (navigator.vibrate) try { navigator.vibrate([80, 40, 160]) } catch (e) { } setTimeout(() => s.classList.remove('on'), 1100) }
  $('#scare').onclick = () => $('#scare').classList.remove('on');

  // ───────── reader (paged, like your original) ─────────
  const PARAS_PER_PAGE = 8, seen = new Set(); let idx = 0, pg = 0, pages = [];
  function paginate(html) {
    const w = document.createElement('div'); w.innerHTML = html; const out = []; let cur = [], n = 0;
    [...w.children].forEach(el => { if (n >= PARAS_PER_PAGE) { out.push(cur); cur = []; n = 0 } cur.push(el.outerHTML); if (!el.classList.contains('cue')) n++ });
    if (cur.length) out.push(cur); return out
  }
  async function open(i, p) {
    const c = CHAPTERS[i]; if (!c) return; idx = i; $('#chsel').value = i;
    if (c.md == null) { $('#book').innerHTML = '<p><em>Loading…</em></p>'; try { const r = await fetch(c.file); if (!r.ok) throw 0; c.md = await r.text() } catch (e) { $('#book').innerHTML = '<p><em>This chapter failed to load.</em></p>'; return } }
    pages = paginate(parse(c.md)); show(p || 0)
  }
  function show(p, go) {
    pg = Math.max(0, Math.min(p, pages.length - 1)); const last = pg === pages.length - 1;
    let jump = ''; for (let k = Math.max(0, pg - 3); k <= Math.min(pages.length - 1, pg + 3); k++)jump += `<button class="pj${k === pg ? ' cp' : ''}" data-p="${k}"${k === pg ? ' aria-current="page"' : ''}>${k + 1}</button>`;
    $('#book').innerHTML = (pg ? '' : `<h2>${esc(CHAPTERS[idx].title)}</h2>`) + pages[pg].join('') +
      `<div class="pager"><button class="btn" id="pv"${pg ? '' : ' disabled'}>Previous</button><span class="pjs">${jump}</span>` +
      (last ? (CHAPTERS[idx + 1] ? '<button class="btn" id="nx">Next chapter</button>' : '<button class="btn" disabled>To be continued</button>') : '<button class="btn" id="nt">Next</button>') + '</div>';
    $('#prog').style.width = (pg + 1) / pages.length * 100 + '%';
    const b = $('#book'), on = (s, f) => { const e = $(s); if (e) e.onclick = f };
    on('#pv', () => show(pg - 1, 1)); on('#nt', () => show(pg + 1, 1)); on('#nx', () => { open(idx + 1); b.scrollIntoView() });
    b.querySelectorAll('.pj').forEach(x => x.onclick = () => show(+x.dataset.p, 1));
    if (go) b.scrollIntoView({ behavior: 'smooth', block: 'start' });
    const key = idx + ':' + pg, cue = b.querySelector('.cue[data-k="scare"]');
    if (cue && !seen.has(key)) { seen.add(key); setTimeout(() => scare(cue.dataset.v), 700) }
  }
  function fillSel() { $('#chsel').innerHTML = CHAPTERS.map((c, i) => `<option value="${i}">${esc(c.title)}</option>`).join('') }
  $('#chsel').onchange = e => { seen.clear(); open(+e.target.value) };
  fillSel(); open(0);

  // ───────── embers ─────────
  (function () {
    const c = $('#embers'), x = c.getContext('2d'); if (!x || matchMedia('(prefers-reduced-motion:reduce)').matches) return; let P = [];
    const mq = matchMedia('(prefers-color-scheme:dark)');
    const isDark = () => { const t = document.documentElement.dataset.theme; return t === 'dark' || (t !== 'light' && mq.matches) };
    const sz = () => { c.width = innerWidth; c.height = innerHeight }; sz(); addEventListener('resize', sz);
    for (let i = 0; i < (innerWidth < 700 ? 28 : 55); i++)P.push({ x: Math.random() * c.width, y: Math.random() * c.height, r: Math.random() * 1.8 + .4, v: Math.random() * .6 + .2, w: Math.random() * 6 });
    (function f() {
      if (document.getElementById('read').classList.contains('on')) {
        const dark = isDark(); x.clearRect(0, 0, c.width, c.height);
        P.forEach(p => { p.y -= p.v; p.w += .02; p.x += Math.sin(p.w) * .4; if (p.y < -5) { p.y = c.height + 5; p.x = Math.random() * c.width } x.fillStyle = dark ? `rgba(255,${120 + p.r * 40 | 0},40,${.35 + p.r / 4})` : `rgba(180,${55 + p.r * 25 | 0},20,${.22 + p.r / 6})`; x.beginPath(); x.arc(p.x, p.y, p.r, 0, 7); x.fill() });
      }
      requestAnimationFrame(f);
    })();
  })();

  const LOGO = "img/phoenix.png";
  document.querySelectorAll('img.lg').forEach(i => i.src = LOGO);

  // ───────── shared WebGL quad helper ─────────
  const VS = "\n        precision mediump float;\n        varying vec2 vUv;\n        attribute vec2 a_position;\n        void main() {\n            vUv = a_position;\n            gl_Position = vec4(a_position, 0.0, 1.0);\n        }\n    ";
  function createQuadGL(cv, fsSource, uniformNames) {
    let gl;
    try { gl = cv.getContext('webgl', { alpha: true, premultipliedAlpha: false }) || cv.getContext('experimental-webgl', { alpha: true, premultipliedAlpha: false }) } catch (e) { }
    if (!gl) return null;
    const sh = (s, t) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); return gl.getShaderParameter(x, gl.COMPILE_STATUS) ? x : null };
    const v = sh(VS, gl.VERTEX_SHADER), f = sh(fsSource, gl.FRAGMENT_SHADER); if (!v || !f) return null;
    const pr = gl.createProgram(); gl.attachShader(pr, v); gl.attachShader(pr, f); gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return null;
    gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.useProgram(pr);
    const U = {}; uniformNames.forEach(n => U[n] = gl.getUniformLocation(pr, n));
    const bf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, bf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const pos = gl.getAttribLocation(pr, 'a_position'); gl.enableVertexAttribArray(pos); gl.vertexAttribPointer(pos, 2, gl.FLOAT, false, 0, 0);
    return { gl, U };
  }

  // ───────── hero background fire ─────────
  const HERO_FS = "\n        precision mediump float;\n        varying vec2 vUv;\n        uniform vec2 u_resolution;\n        uniform float u_time;\n\n        float rand(vec2 n) {\n            return fract(sin(dot(n, vec2(127.1, 311.7))) * 43758.5453123);\n        }\n        float noise(vec2 n) {\n            vec2 b = floor(n), f = smoothstep(0.0, 1.0, fract(n));\n            return mix(mix(rand(b), rand(b + vec2(1.0, 0.0)), f.x), mix(rand(b + vec2(0.0, 1.0)), rand(b + vec2(1.0, 1.0)), f.x), f.y);\n        }\n        float fbm(vec2 n) {\n            float total = 0.0, amp = 0.5;\n            mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);\n            for (int i = 0; i < 4; i++) {\n                total += noise(n) * amp;\n                n = rot * n * 2.02;\n                amp *= 0.5;\n            }\n            return total;\n        }\n\n        void main() {\n            vec2 p = vUv * 0.5 + 0.5;\n            float aspect = u_resolution.x / max(u_resolution.y, 1.0);\n            vec2 q = vec2((p.x - 0.5) * aspect, p.y);\n            float t = u_time;\n\n            vec2 flow = vec2(q.x * 2.1, q.y * 1.45 - t * 0.65);\n            vec2 warp = vec2(\n                fbm(flow + vec2(1.7, 9.2)),\n                fbm(flow * 1.15 + vec2(8.3, 2.8 - t * 0.35))\n            );\n            float n1 = fbm(flow * 1.35 + (warp - 0.5) * 1.15 - vec2(0.0, t * 0.55));\n            float n2 = fbm(flow * 2.7 - (warp - 0.5) * 0.85 - vec2(0.4, t * 0.95));\n            float flame = n1 * 0.65 + n2 * 0.35;\n\n            float edgeFade = 1.0 - smoothstep(0.18, 0.96, abs(p.x - 0.5) * 2.0);\n            float base = pow(clamp(1.0 - p.y, 0.0, 1.0), 1.15);\n            float topFade = smoothstep(1.0, 0.65, p.y);\n\n            float heat = flame * (0.45 + 0.75 * base) - p.y * 0.52;\n            heat += pow(clamp(1.0 - p.y * 2.1, 0.0, 1.0), 2.0) * 0.28;\n            heat *= (0.3 + 0.7 * edgeFade) * topFade;\n\n            float intensity = smoothstep(0.06, 0.62, heat);\n            intensity *= 0.93 + 0.07 * sin(t * 6.1 + sin(t * 2.7) * 1.5);\n\n            vec3 col = mix(vec3(0.42, 0.04, 0.01), vec3(0.91, 0.34, 0.09), smoothstep(0.0, 0.52, intensity));\n            col = mix(col, vec3(1.0, 0.74, 0.30), smoothstep(0.52, 0.98, intensity));\n            gl_FragColor = vec4(col * intensity, intensity);\n        }\n    ";
  (function () {
    const cv = $('.hero-fire'), home = $('#home');
    if (!cv || !home || matchMedia('(prefers-reduced-motion:reduce)').matches) return;
    const ctx = createQuadGL(cv, HERO_FS, ['u_resolution', 'u_time']);
    if (!ctx) return;
    const { gl, U } = ctx, t0 = performance.now();
    let alive = true;
    cv.addEventListener('webglcontextlost', e => { e.preventDefault(); alive = false });
    (function loop(now) {
      if (!alive) return;
      if (home.classList.contains('on') && !document.hidden && cv.clientWidth > 0 && cv.clientHeight > 0) {
        const w = Math.max(1, Math.round(cv.clientWidth * 0.5)), h = Math.max(1, Math.round(cv.clientHeight * 0.5));
        if (cv.width !== w || cv.height !== h) {
          cv.width = w; cv.height = h;
          gl.viewport(0, 0, w, h);
          gl.uniform2f(U.u_resolution, w, h);
        }
        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT);
        gl.uniform1f(U.u_time, (now - t0) * 0.001);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      }
      requestAnimationFrame(loop);
    })(t0);
  })();

  // ───────── fire transition (your WebGL burn) ─────────
  const FS = "\n        precision mediump float;\n        varying vec2 vUv;\n        uniform vec2 u_resolution;\n        uniform float u_progress;\n        uniform float u_time;\n        uniform vec3 u_paper_color;\n\n        float rand(vec2 n) {\n            return fract(cos(dot(n, vec2(12.9898, 4.1414))) * 43758.5453);\n        }\n        float noise(vec2 n) {\n            const vec2 d = vec2(0., 1.);\n            vec2 b = floor(n), f = smoothstep(vec2(0.0), vec2(1.0), fract(n));\n            return mix(mix(rand(b), rand(b + d.yx), f.x), mix(rand(b + d.xy), rand(b + d.yy), f.x), f.y);\n        }\n        float fbm(vec2 n) {\n            float total = 0.0, amplitude = .4;\n            for (int i = 0; i < 3; i++) {\n                total += noise(n) * amplitude;\n                n += n;\n                amplitude *= 0.6;\n            }\n            return total;\n        }\n\n        void main() {\n            vec2 uv = vUv;\n            uv.x *= min(1., u_resolution.x / u_resolution.y);\n            uv.y *= min(1., u_resolution.y / u_resolution.x);\n\n            float t = u_progress;\n            vec3 color = u_paper_color;\n\n            float main_noise = 1. - fbm(.75 * uv + 10. - vec2(.3, .9 * t));\n            float paper_darkness = smoothstep(main_noise - .1, main_noise, t);\n            color -= u_paper_color * paper_darkness;\n\n            vec3 fire_color = fbm(6. * uv - vec2(0., .005 * u_time)) * vec3(6., 1.4, .0);\n            float show_fire = smoothstep(.4, .9, fbm(10. * uv + 2. - vec2(0., .005 * u_time)));\n            show_fire += smoothstep(.7, .8, fbm(.5 * uv + 5. - vec2(0., .001 * u_time)));\n\n            float fire_border = .02 * show_fire;\n            float fire_edge = smoothstep(main_noise - fire_border, main_noise - .5 * fire_border, t);\n            fire_edge *= (1. - smoothstep(main_noise - .5 * fire_border, main_noise, t));\n            color += fire_color * fire_edge;\n\n            float opacity = 1. - smoothstep(main_noise - .0005, main_noise, t);\n            gl_FragColor = vec4(color, opacity);\n        }\n    ";
  const fire = (function () {
    const cv = $('#fire'), o = { ok: false, t: 1 };
    if (matchMedia('(prefers-reduced-motion:reduce)').matches) return o;
    const dpr = Math.min(devicePixelRatio || 1, innerWidth < 768 ? 1 : 1.5);
    const ctx = createQuadGL(cv, FS, ['u_resolution', 'u_progress', 'u_time', 'u_paper_color']);
    if (!ctx) return o;
    const { gl, U } = ctx; let raf = 0;
    cv.addEventListener('webglcontextlost', e => { e.preventDefault(); o.ok = false });
    function size() { cv.width = innerWidth * dpr; cv.height = innerHeight * dpr; gl.viewport(0, 0, cv.width, cv.height); gl.uniform2f(U.u_resolution, cv.width, cv.height) }
    function paper() { const m = getComputedStyle(document.body).backgroundColor.match(/[\d.]+/g) || [254, 255, 243]; gl.uniform3f(U.u_paper_color, m[0] / 255, m[1] / 255, m[2] / 255) }
    function draw() { gl.uniform1f(U.u_time, performance.now()); gl.uniform1f(U.u_progress, o.t); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4) }
    function tween(to, dur, ease, done) {
      cancelAnimationFrame(raf); const from = o.t, s = performance.now();
      (function step(n) { const k = Math.min(1, (n - s) / (dur * 1000)); o.t = from + (to - from) * ease(k); draw(); if (k < 1) raf = requestAnimationFrame(step); else done && done() })(s)
    }
    o.go = function (cb) {
      size(); paper(); cv.style.display = 'block';
      tween(.3, 1.15, k => k * k, () => { cb(); tween(1, 2.75, k => 1 - Math.pow(1 - k, 3), () => { cv.style.display = 'none' }) })
    };
    o.ok = true; return o
  })();

  // ───────── routing ─────────
  const ids = [...document.querySelectorAll('main>section')].map(s => s.id);
  function apply() {
    const h = (location.hash || '#home').slice(1); const id = ids.includes(h) ? h : 'home';
    document.querySelectorAll('main>section').forEach(s => s.classList.toggle('on', s.id === id));
    document.querySelectorAll('nav a').forEach(a => a.classList.toggle('cur', a.hash === '#' + id));
    $('#links').classList.remove('open'); $('#menu').setAttribute('aria-expanded', 'false'); window.scrollTo(0, 0);
  }
  let firstRoute = true;
  function route() { if (firstRoute || !fire.ok) { firstRoute = false; apply(); return } fire.go(apply) }
  addEventListener('hashchange', route); route();
  $('#menu').onclick = function () { const o = $('#links').classList.toggle('open'); this.setAttribute('aria-expanded', o) };

}
