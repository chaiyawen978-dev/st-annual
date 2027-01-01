// 酒馆年度 v1.1.0

const VER = '1.1.0';
const KEY = 'nd-set';
const D = document;
const ctx = () => SillyTavern.getContext();
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const el = h => { const t = D.createElement('template'); t.innerHTML = h.trim(); return t.content.firstElementChild; };
const pad = n => String(n).padStart(2, '0');
const fmtN = n => Number(n || 0).toLocaleString('zh-CN');
const avUrl = a => `/thumbnail?type=avatar&file=${encodeURIComponent(a)}`;

const DEF = { fab: false, fabX: null, fabY: null, privacy: false, exclude: [], api: { mode: 'main', url: '', key: '', model: '' }, letters: {}, lines: {}, capsules: [], sums: {}, scenes: {}, rels: {}, sfx: true, bgm: false, tpl: 'ticket' };
let S = load();
function load() { try { return Object.assign({}, DEF, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { return Object.assign({}, DEF); } }
function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* ignore */ } }

const IC = {
    x: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>',
    gear: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>',
    back: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 18l-6-6 6-6"/></svg>',
    down: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4v11M7 10l5 5 5-5M5 20h14"/></svg>',
    cal: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3.5" y="5" width="17" height="15" rx="3"/><path d="M3.5 10h17M8 3v4M16 3v4"/></svg>',
};

// ---------------- 数据 ----------------
async function post(url, body) {
    const r = await fetch(url, { method: 'POST', headers: ctx().getRequestHeaders(), body: JSON.stringify(body || {}) });
    if (!r.ok) throw new Error(url + ' ' + r.status);
    return r.json();
}
function tsOf(m) {
    const v = m && (m.send_date ?? m.gen_finished ?? m.gen_started);
    if (v === undefined || v === null || v === '') return NaN;
    try { const mo = ctx().timestampToMoment(v); if (mo && mo.isValid()) return mo.valueOf(); } catch (e) { /* ignore */ }
    const t = Date.parse(v); return isNaN(t) ? NaN : t;
}
const stripText = s => String(s || '').replace(/<[^>]*>/g, '').replace(/```[\s\S]*?```/g, '').replace(/\{\{[^}]*\}\}/g, '').replace(/\s+/g, ' ').trim();
const STOP = new Set('我们 你们 他们 她们 它们 自己 什么 怎么 这个 那个 这样 那样 就是 还是 可以 没有 不是 一下 一个 已经 因为 所以 但是 然后 如果 只是 时候 知道 现在 一样 还有 这么 那么 真的 不会 不要 起来 出来 过来 下来 一点 有点 觉得 看着 看到 一边 一声 他的 她的 你的 我的 声音 目光 微微 轻轻 低头 嘴角 眼睛 手指 身体 似乎 仿佛 之后 之前 并且 而且 或者 只有 这些 那些 那里 这里 哪里 东西 the and you that with for this was are not have but'.split(' '));
let seg = null;
try { seg = new Intl.Segmenter('zh', { granularity: 'word' }); } catch (e) { seg = null; }
function countWords(text, map) {
    const t = text.slice(0, 4000);
    if (seg) {
        for (const s of seg.segment(t)) {
            if (!s.isWordLike) continue; const w = s.segment.toLowerCase();
            if (w.length < 2 || w.length > 6 || STOP.has(w) || /^\d+$/.test(w)) continue;
            map[w] = (map[w] || 0) + 1;
        }
    } else {
        const m = t.match(/[\u4e00-\u9fa5]{2,4}/g) || [];
        m.forEach(w => { if (!STOP.has(w)) map[w] = (map[w] || 0) + 1; });
    }
}
const topK = (map, k) => Object.entries(map).sort((a, b) => b[1] - a[1]).slice(0, k);
const dayKey = t => { const d = new Date(t); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };

let R = null; // 当前报告
let busy = false;

// opt: { t0, t1, title, year, only (avatar|''), key }
async function compute(opt, onProg) {
    const all = await post('/api/characters/all', {});
    let chars = (Array.isArray(all) ? all : []).filter(c => c && c.avatar && !S.exclude.includes(c.avatar));
    if (opt.only) chars = chars.filter(c => c.avatar === opt.only);
    const y0 = opt.t0, y1 = opt.t1, span = y1 - y0, p0 = y0 - span;
    const per = {}; const days = {}; const hours = new Array(24).fill(0);
    const uw = {}, cw = {}, cwOne = {};
    let msgs = 0, words = 0, userMsgs = 0, first = null, late = null, lastU = null, everBefore = new Set();
    const dayChar = {}, months = {}, models = {}, apis = {};
    let swipes = 0, mostSwipe = null;
    const prev = { msgs: 0, words: 0, chars: new Set(), days: new Set() };
    const pool = {}; // 名场面候选（每个角色随机 20 条）
    let done = 0;
    for (const c of chars) {
        done++; onProg && onProg(done, chars.length, c.name);
        let files = [];
        try { files = await post('/api/characters/chats', { avatar_url: c.avatar, simple: true }); } catch (e) { files = []; }
        if (!Array.isArray(files)) files = [];
        for (const f of files) {
            const id = f.file_id || String(f.file_name || '').replace(/\.jsonl$/, '');
            if (!id) continue;
            let data = [];
            try { data = await post('/api/chats/get', { ch_name: c.name, file_name: id, avatar_url: c.avatar }); } catch (e) { data = []; }
            if (!Array.isArray(data)) continue;
            let mi = -1;
            for (const m of data) {
                if (m && !m.chat_metadata) mi++;
                if (!m || m.chat_metadata || m.is_system || typeof m.mes !== 'string') continue;
                const t = tsOf(m); if (isNaN(t)) continue;
                if (t < y0) {
                    everBefore.add(c.avatar);
                    if (t >= p0) { const tx = stripText(m.mes); if (tx) { prev.msgs++; prev.words += tx.replace(/\s/g, '').length; prev.chars.add(c.avatar); prev.days.add(dayKey(t)); } }
                    continue;
                }
                if (t >= y1) continue;
                const txt = stripText(m.mes); if (!txt) continue;
                const len = txt.replace(/\s/g, '').length;
                msgs++; words += len;
                const p = per[c.avatar] || (per[c.avatar] = { avatar: c.avatar, name: c.name, n: 0, w: 0, days: new Set(), first: Infinity, last: 0 });
                p.n++; p.w += len; const dk = dayKey(t); p.days.add(dk); p.first = Math.min(p.first, t); p.last = Math.max(p.last, t);
                days[dk] = (days[dk] || 0) + 1;
                const dc = dayChar[dk] || (dayChar[dk] = {}); dc[c.avatar] = (dc[c.avatar] || 0) + 1;
                const d = new Date(t); const h = d.getHours(); hours[h]++;
                const mk = `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;
                const mo = months[mk] || (months[mk] = { n: 0, w: 0, ch: {}, line: null });
                mo.n++; mo.w += len; mo.ch[c.name] = (mo.ch[c.name] || 0) + 1;
                if (m.is_user) {
                    userMsgs++; countWords(txt, uw);
                    if (!first || t < first.t) first = { t, avatar: c.avatar, name: c.name, text: txt.slice(0, 80) };
                    if (!lastU || t > lastU.t) lastU = { t, avatar: c.avatar, name: c.name, text: txt.slice(0, 80) };
                    if (len >= 8 && len <= 60 && Math.random() < 0.08) mo.line = { text: txt.slice(0, 60), name: c.name };
                    const score = (h < 5 ? h + 24 : h) * 60 + d.getMinutes();
                    if (h >= 21 || h < 5) { if (!late || score > late.score) late = { t, score, avatar: c.avatar, name: c.name, text: txt.slice(0, 80) }; }
                } else {
                    countWords(txt, cw); if (opt.only) countWords(txt, cwOne);
                    const ex = m.extra || {};
                    if (ex.model) models[ex.model] = (models[ex.model] || 0) + 1;
                    if (ex.api) apis[ex.api] = (apis[ex.api] || 0) + 1;
                    const sw = Array.isArray(m.swipes) ? m.swipes.length - 1 : 0;
                    if (sw > 0) { swipes += sw; if (!mostSwipe || sw > mostSwipe.n) mostSwipe = { n: sw, avatar: c.avatar, name: c.name, file: id, idx: mi, t, text: txt.slice(0, 80) }; }
                    if (len >= 40 && len <= 500) { const pl = pool[c.avatar] || (pool[c.avatar] = { k: 0, a: [] }); pl.k++; const item = { avatar: c.avatar, name: c.name, file: id, idx: mi, t, text: txt.slice(0, 220) }; if (pl.a.length < 20) pl.a.push(item); else { const r = Math.floor(Math.random() * pl.k); if (r < 20) pl.a[r] = item; } }
                }
                if (!m.is_user && !lastU) { /* noop */ }
            }
        }
    }
    const list = Object.values(per).map(p => ({ avatar: p.avatar, name: p.name, n: p.n, w: p.w, days: p.days.size, first: p.first, last: p.last })).sort((a, b) => b.n - a.n);
    const busiest = Object.entries(days).sort((a, b) => b[1] - a[1])[0] || null;
    let busyChar = null;
    if (busiest) { const dc = dayChar[busiest[0]]; const top = Object.entries(dc).sort((a, b) => b[1] - a[1])[0]; const p = list.find(x => x.avatar === top[0]); busyChar = p ? p.name : ''; }
    const newChars = list.filter(p => !everBefore.has(p.avatar));
    const now = Date.now();
    const missed = list.filter(p => now - p.last > 30 * 864e5).sort((a, b) => b.n - a.n)[0] || null;
    const night = hours.slice(0, 5).reduce((a, b) => a + b, 0) + hours[23] + hours[22];
    const part = [['清晨', 5, 9], ['白天', 9, 18], ['傍晚', 18, 22], ['深夜', 22, 29]].map(([n, a, b]) => { let s2 = 0; for (let i = a; i < b; i++) s2 += hours[i % 24]; return [n, s2]; }).sort((a, b) => b[1] - a[1]);
    const mlist = Object.entries(months).sort((a, b) => a[0].localeCompare(b[0])).map(([k, v]) => ({ k, n: v.n, w: v.w, top: (Object.entries(v.ch).sort((a, b) => b[1] - a[1])[0] || [''])[0], line: v.line }));
    const scenePool = list.slice(0, 6).flatMap(p => (pool[p.avatar] || { a: [] }).a.slice(0, opt.only ? 40 : 10));
    return {
        key: opt.key, title: opt.title, year: opt.year, only: opt.only || '', t0: y0, t1: y1,
        msgs, words, userMsgs, activeDays: Object.keys(days).length, days, list, first, late, lastU, busiest, busyChar,
        newChars: newChars.length, newNames: newChars.slice(0, 3).map(p => p.name), missed, hours, night, topPart: part[0] ? part[0][0] : '',
        uw: topK(uw, 6), cw: topK(opt.only ? cwOne : cw, 6), cloud: topK(Object.assign({}, cw, uw), 36), charCount: list.length, at: now,
        months: mlist, models: topK(models, 3), apis: topK(apis, 3), swipes, mostSwipe, scenePool,
        prev: { msgs: prev.msgs, words: prev.words, chars: prev.chars.size, days: prev.days.size }, prevChars: [...prev.chars],
    };
}

function label(r) {
    const top = r.list[0]; const share = top && r.msgs ? top.n / r.msgs : 0;
    const nightShare = r.msgs ? r.night / r.msgs : 0;
    const avgLen = r.userMsgs ? r.words / r.msgs : 0;
    if (nightShare > 0.35) return ['深夜恋爱脑', '你的故事大多发生在别人睡着以后。'];
    if (share > 0.6) return ['专一体质', `一整年，你把大部分时间都给了${top.name}。`];
    if (r.charCount >= 15) return ['酒馆常客', `今年你和 ${r.charCount} 个角色说过话，谁都想认识一下。`];
    if (avgLen > 260) return ['剧情党', '你写得认真，每一段都像在写小说。'];
    if (r.activeDays > 200) return ['全勤住户', `一年里有 ${r.activeDays} 天，你都回到了这里。`];
    return ['温柔访客', '不常来，但每次来都很认真。'];
}

// ---------------- AI ----------------
async function ai(prompt) {
    const a = S.api || {};
    if (a.mode === 'custom' && a.url) {
        const base = a.url.replace(/\/+$/, '').replace(/\/chat\/completions$/, '');
        const r = await fetch(base + '/chat/completions', { method: 'POST', headers: { 'Content-Type': 'application/json', ...(a.key ? { Authorization: 'Bearer ' + a.key } : {}) }, body: JSON.stringify({ model: a.model, messages: [{ role: 'user', content: prompt }], temperature: 0.9, stream: false }) });
        if (!r.ok) throw new Error('API ' + r.status);
        const j = await r.json(); return String(j?.choices?.[0]?.message?.content || '').trim();
    }
    const c = ctx();
    if (c.generateQuietPrompt) return String(await c.generateQuietPrompt({ quietPrompt: '[暂停角色扮演，这是一个后台写作任务，不要续写聊天，不要输出状态栏或思考过程。]\n' + prompt, removeReasoning: true }) || '').replace(/<(think|thinking)[^>]*>[\s\S]*?<\/\1>/gi, '').trim();
    const g = c.generateRaw; if (!g) throw new Error('酒馆版本太旧');
    return String(await g({ prompt }) || '').trim();
}
async function pullModels() {
    const a = S.api; const base = a.url.replace(/\/+$/, '').replace(/\/chat\/completions$/, '');
    const r = await fetch(base + '/models', { headers: a.key ? { Authorization: 'Bearer ' + a.key } : {} });
    if (!r.ok) throw new Error('拉取失败 ' + r.status);
    const j = await r.json(); return (j.data || j.models || []).map(m => m.id || m.name || m).filter(Boolean);
}
async function charInfo(avatar) {
    try { const c = await post('/api/characters/get', { avatar_url: avatar }); return c; } catch (e) { return null; }
}
async function sampleLines(avatar, name, year, n, from) {
    const out = [];
    try {
        const files = await post('/api/characters/chats', { avatar_url: avatar, simple: true });
        for (const f of (from === 'early' ? (files || []).slice(0, 3) : (files || []).slice(-3))) {
            const id = f.file_id || String(f.file_name || '').replace(/\.jsonl$/, '');
            const data = await post('/api/chats/get', { ch_name: name, file_name: id, avatar_url: avatar });
            (data || []).forEach(m => { const tt = tsOf(m); if (m && typeof m.mes === 'string' && !m.is_system && (R && R.t0 ? tt >= R.t0 && tt < R.t1 : new Date(tt).getFullYear() === year)) out.push((m.is_user ? (ctx().name1 || '我') + '：' : name + '：') + stripText(m.mes).slice(0, 160)); });
        }
    } catch (e) { /* ignore */ }
    return from === 'early' ? out.slice(0, n) : out.slice(-n);
}

// ---------------- 界面 ----------------
let ov = null, idx = 0, slides = [];
function ensure() {
    if (ov) return ov;
    ov = el(`<div id="nd-ov" class="nd-root"><div class="nd-sheet"><div class="nd-grab"></div>
        <div class="nd-head"><div class="nd-ttl"><span class="nd-logo">${IC.cal}</span><div><b>酒馆年度</b><small id="nd-sub">你和角色们的一年</small></div></div>
        <div class="nd-acts"><button type="button" class="nd-ib nd-mus" data-a="music" aria-label="音乐"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18V6l10-2v12"/><circle cx="7" cy="18" r="2"/><circle cx="17" cy="16" r="2"/></svg></button><button type="button" class="nd-ib" data-a="set" aria-label="设置">${IC.gear}</button><button type="button" class="nd-ib" data-a="close" aria-label="关闭">${IC.x}</button></div></div>
        <div class="nd-body"></div><div class="nd-dots"></div></div></div>`);
    D.body.appendChild(ov);
    ov.addEventListener('click', onClick);
    const body = ov.querySelector('.nd-body');
    let sx = 0, sy = 0;
    body.addEventListener('touchstart', e => { sx = e.touches[0].clientX; sy = e.touches[0].clientY; }, { passive: true });
    body.addEventListener('touchend', e => {
        if (!slides.length || ov.dataset.v !== 'r') return; const dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy;
        if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) go(idx + (dx < 0 ? 1 : -1));
    }, { passive: true });
    return ov;
}
function open() { ensure(); requestAnimationFrame(() => ov.classList.add('open')); if (R) showReport(); else showStart(); }
function close() { if (ov) ov.classList.remove('open'); bgm(false); }
function setBody(h, v) { const b = ov.querySelector('.nd-body'); b.innerHTML = h; ov.dataset.v = v; ov.querySelector('.nd-dots').innerHTML = ''; b.scrollTop = 0; }

function cacheKey(k) { return 'nd-cache-' + k; }
let START = { mode: 'all', only: '', per: 'year', y: new Date().getFullYear(), m: new Date().getMonth() + 1, from: '', to: '' };
async function showStart() {
    const y = new Date().getFullYear();
    let all = []; try { all = await post('/api/characters/all', {}); } catch (e) { all = []; }
    const st = START;
    const lastKey = localStorage.getItem('nd-last');
    setBody(`<div class="nd-start">
        <div class="nd-big">${st.per === 'year' ? st.y : st.per === 'month' ? st.m + '月' : '任意'}</div><div class="nd-st">${st.mode === 'one' ? '我和TA的' : '我的酒馆'}${st.per === 'year' ? '年度报告' : st.per === 'month' ? '月报' : '时光报告'}</div>
        <p class="nd-p">把这段时间和角色们的聊天翻一遍：聊了多少、和谁最多、最晚到几点。统计只在本机进行。</p>
        <div class="nd-seg"><button type="button" data-sm="all" class="${st.mode === 'all' ? 'on' : ''}">全部角色</button><button type="button" data-sm="one" class="${st.mode === 'one' ? 'on' : ''}">单个角色</button></div>
        ${st.mode === 'one' ? `<label class="nd-yr">角色 <select id="nd-only">${(all || []).filter(c => c && c.avatar).map(c => `<option value="${esc(c.avatar)}" ${c.avatar === st.only ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</select></label>` : ''}
        <div class="nd-seg" style="margin-top:10px"><button type="button" data-sp="year" class="${st.per === 'year' ? 'on' : ''}">年度</button><button type="button" data-sp="month" class="${st.per === 'month' ? 'on' : ''}">月报</button><button type="button" data-sp="range" class="${st.per === 'range' ? 'on' : ''}">自定义</button></div>
        ${st.per !== 'range' ? `<label class="nd-yr">年份 <select id="nd-year">${[y, y - 1, y - 2].map(v => `<option value="${v}" ${v === st.y ? 'selected' : ''}>${v}</option>`).join('')}</select></label>` : ''}
        ${st.per === 'month' ? `<label class="nd-yr">月份 <select id="nd-month">${Array.from({ length: 12 }, (_, i) => `<option value="${i + 1}" ${i + 1 === st.m ? 'selected' : ''}>${i + 1} 月</option>`).join('')}</select></label>` : ''}
        ${st.per === 'range' ? `<label class="nd-yr">从 <input type="date" id="nd-from" value="${st.from}"></label><label class="nd-yr">到 <input type="date" id="nd-to" value="${st.to}"></label>` : ''}
        <button type="button" class="nd-btn" data-a="run">开始统计</button>
        ${lastKey && localStorage.getItem(cacheKey(lastKey)) ? `<button type="button" class="nd-btn nd-ghost" data-a="cached">查看上次的报告</button>` : ''}
        <div class="nd-prog" hidden><div class="nd-bar"><i></i></div><small></small></div></div>`, 's');
    const rd = () => { const q = x => ov.querySelector(x); if (q('#nd-only')) st.only = q('#nd-only').value; if (q('#nd-year')) st.y = +q('#nd-year').value; if (q('#nd-month')) st.m = +q('#nd-month').value; if (q('#nd-from')) st.from = q('#nd-from').value; if (q('#nd-to')) st.to = q('#nd-to').value; };
    ov.querySelectorAll('#nd-only,#nd-year,#nd-month,#nd-from,#nd-to').forEach(x => x.addEventListener('change', () => { rd(); if (x.id !== 'nd-from' && x.id !== 'nd-to' && x.id !== 'nd-only') showStart(); }));
    if (st.mode === 'one' && !st.only && all[0]) st.only = all[0].avatar;
}
function startOpt() {
    const st = START; let t0, t1, title, year = st.y;
    if (st.per === 'year') { t0 = new Date(st.y, 0, 1).getTime(); t1 = new Date(st.y + 1, 0, 1).getTime(); title = `${st.y}`; }
    else if (st.per === 'month') { t0 = new Date(st.y, st.m - 1, 1).getTime(); t1 = new Date(st.y, st.m, 1).getTime(); title = `${st.y}.${st.m}`; }
    else {
        if (!st.from || !st.to) throw new Error('先选开始和结束日期');
        t0 = new Date(st.from.replace(/-/g, '/')).getTime(); t1 = new Date(st.to.replace(/-/g, '/')).getTime() + 864e5;
        if (!(t1 > t0)) throw new Error('结束日期要晚于开始日期');
        title = `${st.from.slice(5).replace('-', '.')}–${st.to.slice(5).replace('-', '.')}`; year = new Date(t0).getFullYear();
    }
    const only = st.mode === 'one' ? st.only : '';
    return { t0, t1, title, year, only, per: st.per, key: `${st.per}-${title}-${only || 'all'}` };
}
async function run() {
    if (busy) return;
    let opt; try { opt = startOpt(); } catch (e) { toast(e.message); return; }
    busy = true;
    const pg = ov.querySelector('.nd-prog'); pg.hidden = false; ov.querySelectorAll('.nd-btn').forEach(b => b.disabled = true);
    try {
        const r = await compute(opt, (i, n, name) => { pg.querySelector('i').style.width = Math.round(i / n * 100) + '%'; pg.querySelector('small').textContent = `正在翻 ${name} 的聊天（${i}/${n}）`; });
        r.per = opt.per;
        R = r; try { localStorage.setItem(cacheKey(r.key), JSON.stringify(r)); localStorage.setItem('nd-last', r.key); } catch (e) { /* ignore */ }
        idx = 0; showReport(); bgm(true);
    } catch (e) {
        console.error('[酒馆年度]', e); pg.querySelector('small').textContent = '统计失败：' + e.message; ov.querySelectorAll('.nd-btn').forEach(b => b.disabled = false);
    } finally { busy = false; }
}

const av = (a, cls) => `<i class="nd-av ${cls || ''}" style="background-image:url('${avUrl(a)}')"></i>`;
const say = t => S.privacy ? '<span class="nd-hide">（隐私模式已隐藏原文）</span>' : `「${esc(t)}」`;
const fmtD = t => { const d = new Date(t); return `${d.getMonth() + 1} 月 ${d.getDate()} 日`; };
const fmtT = t => { const d = new Date(t); return `${pad(d.getHours())}:${pad(d.getMinutes())}`; };

function buildSlides(r) {
    const s = [];
    const L = label(r);
    const K = r.key || String(r.year);
    const PW = r.per === 'month' ? '这个月' : r.per === 'range' ? '这段时间' : '这一年';
    const one = r.only ? r.list[0] : null;
    const selOpts = r.list.slice(0, 10).map(p => `<option value="${esc(p.avatar)}">${esc(p.name)}</option>`).join('');
    if (!r.msgs) { s.push(`<div class="nd-sl"><div class="nd-k">${esc(r.title || r.year)}</div><h3>${PW}还没有聊天记录</h3><p class="nd-p">换个时间段试试，或者先去和角色说说话。</p></div>`); return s; }
    // 封面
    s.push(`<div class="nd-sl nd-cover"><div class="nd-k">${esc(r.title)} · ${one ? '我和TA' : r.per === 'month' ? '月报' : r.per === 'range' ? '时光报告' : '年度报告'}</div>${one ? av(one.avatar, 'nd-av-xl') : ''}<div class="nd-huge ${String(r.title).length > 5 ? 'nd-hm' : ''}">${esc(r.title)}</div><p class="nd-p">${one ? `${PW}，你和 <b>${esc(one.name)}</b> 留下了很多句话。` : `${PW}，你在酒馆里留下了很多句话。`}<br>往左滑，一页一页看。</p></div>`);
    // 初遇
    if (r.first) s.push(`<div class="nd-sl"><div class="nd-k">初遇</div><h3>${fmtD(r.first.t)}</h3><p class="nd-p">${one ? `${PW}你们的第一句话，发生在这一天。` : `那天你第一次打开酒馆，<br>先找的是 <b>${esc(r.first.name)}</b>。`}</p>${av(r.first.avatar, 'nd-av-l')}<div class="nd-q">你说的第一句是<br>${say(r.first.text)}</div></div>`);
    // 总量
    const books = (r.words / 150000);
    s.push(`<div class="nd-sl"><div class="nd-k">${PW}</div><div class="nd-grid">
        <div><b>${fmtN(r.activeDays)}</b><small>天在聊天</small></div><div><b>${fmtN(r.msgs)}</b><small>条消息</small></div>
        <div><b>${fmtN(r.words)}</b><small>个字</small></div><div><b>${one ? fmtN(one.days) : fmtN(r.charCount)}</b><small>${one ? '天见面' : '位角色'}</small></div></div>
        <p class="nd-p">加起来差不多是 <b>${books >= 1 ? books.toFixed(1) + ' 本' : Math.max(1, Math.round(books * 10)) + '/10 本'}</b> 长篇小说。</p></div>`);
    // 年度角色 + 排行榜
    if (!one) {
        const top = r.list.slice(0, 5), mx = top[0] ? top[0].n : 1;
        s.push(`<div class="nd-sl"><div class="nd-k">${r.per === 'year' ? '年度角色' : '最常见的TA'}</div><h3>${esc(top[0].name)}</h3><p class="nd-p">陪了你 ${top[0].days} 天，一起说了 ${fmtN(top[0].n)} 句。</p>${av(top[0].avatar, 'nd-av-l')}</div>`);
        const t10 = r.list.slice(0, 10), m10 = t10[0] ? t10[0].n : 1;
        s.push(`<div class="nd-sl"><div class="nd-k">角色排行榜</div><h3>前 ${t10.length} 名</h3><div class="nd-rank">${t10.map((p, i) => `<div class="nd-rr"><em>${i + 1}</em>${av(p.avatar)}<span><b>${esc(p.name)}</b><i style="width:${Math.max(6, Math.round(p.n / m10 * 100))}%"></i></span><small>${fmtN(p.n)}</small></div>`).join('')}</div></div>`);
    }
    // 首尾句
    if (r.first && r.lastU) s.push(`<div class="nd-sl"><div class="nd-k">首尾句</div><p class="nd-s">${fmtD(r.first.t)} · 第一句${one ? '' : ' · 对 ' + esc(r.first.name)}</p><div class="nd-q">${say(r.first.text)}</div><p class="nd-s">${fmtD(r.lastU.t)} · 最后一句${one ? '' : ' · 对 ' + esc(r.lastU.name)}</p><div class="nd-q">${say(r.lastU.text)}</div><p class="nd-p">${PW}从这一句开始，到那一句为止。</p></div>`);
    // 最晚
    if (r.late) s.push(`<div class="nd-sl"><div class="nd-k">最晚的一次</div><div class="nd-huge nd-mono">${fmtT(r.late.t)}</div><p class="nd-p">${fmtD(r.late.t)}，夜已经很深了，<br>你还在和 <b>${esc(r.late.name)}</b> 说话。</p><div class="nd-q">${say(r.late.text)}</div></div>`);
    // 时段画像
    const hmx = Math.max(1, ...r.hours);
    const sum = (a, b) => { let x = 0; for (let i = a; i < b; i++) x += r.hours[i % 24]; return x; };
    const nightS = sum(22, 29), mornS = sum(5, 9), noonS = sum(11, 15);
    const who = nightS >= mornS && nightS >= noonS ? ['夜猫子', '别人睡了，你的故事才开始。'] : mornS >= noonS ? ['早起党', '天刚亮，你就来找TA了。'] : ['午休党', '午饭后的那段时间，是你们的。'];
    s.push(`<div class="nd-sl"><div class="nd-k">时段画像</div><div class="nd-badge">${who[0]}</div><p class="nd-p">${who[1]}你最常在「${r.topPart}」来。</p><div class="nd-hours">${r.hours.map((v, h) => `<i style="height:${Math.max(3, Math.round(v / hmx * 100))}%" class="${v === hmx ? 'mx' : ''}"></i>`).join('')}</div><div class="nd-hax"><span>0</span><span>6</span><span>12</span><span>18</span><span>23</span></div></div>`);
    // 最上头一天
    if (r.busiest) s.push(`<div class="nd-sl"><div class="nd-k">最上头的一天</div><h3>${fmtD(new Date(r.busiest[0].replace(/-/g, '/')).getTime())}</h3><p class="nd-p">这一天你们说了 <b>${fmtN(r.busiest[1])}</b> 条${one ? '' : `，<br>大多是和 <b>${esc(r.busyChar)}</b>`}。</p><p class="nd-s">那天发生了什么，你应该还记得。</p></div>`);
    // 热力图
    if (r.per !== 'month') s.push(`<div class="nd-sl"><div class="nd-k">${r.per === 'year' ? '一年的格子' : '每天的格子'}</div><p class="nd-p">每一格是一天，颜色越深，那天聊得越多。</p>${heat(r)}</div>`);
    // 月度回顾
    if (r.months && r.months.length > 1) r.months.forEach(mo => {
        const [yy, mm] = mo.k.split('-');
        s.push(`<div class="nd-sl nd-mon"><div class="nd-k">月度回顾 · ${yy}</div><div class="nd-huge">${+mm}<small>月</small></div><div class="nd-grid"><div><b>${fmtN(mo.n)}</b><small>条消息</small></div><div><b>${fmtN(mo.w)}</b><small>个字</small></div></div>${one ? '' : `<p class="nd-p">这个月的主角是 <b>${esc(mo.top)}</b>。</p>`}${mo.line ? `<div class="nd-q">${say(mo.line.text)}</div>` : ''}</div>`);
    });
    // 关键词 + 词云
    if (r.uw.length || r.cw.length) s.push(`<div class="nd-sl"><div class="nd-k">关键词</div>
        ${r.uw.length ? `<p class="nd-s">你最常说</p><div class="nd-tags">${r.uw.map(w => `<span>${esc(w[0])}</span>`).join('')}</div>` : ''}
        ${r.cw.length ? `<p class="nd-s">${one ? esc(one.name) + ' 最常说' : '角色们最常说'}</p><div class="nd-tags nd-tags2">${r.cw.map(w => `<span>${esc(w[0])}</span>`).join('')}</div>` : ''}</div>`);
    if (r.cloud && r.cloud.length > 4) { const cm = r.cloud[0][1]; const sh = r.cloud.slice().sort(() => Math.random() - 0.5); s.push(`<div class="nd-sl"><div class="nd-k">词云</div><div class="nd-cloud">${sh.map(([w, n]) => { const k = n / cm; return `<span style="font-size:${Math.round(13 + k * 30)}px;opacity:${(0.45 + k * 0.55).toFixed(2)};font-weight:${k > 0.5 ? 800 : k > 0.25 ? 650 : 450}">${esc(w)}</span>`; }).join('')}</div></div>`); }
    // 名场面
    const sc = S.scenes[K];
    s.push(`<div class="nd-sl"><div class="nd-k">名场面</div><h3>${PW}的五个瞬间</h3>${sc ? `<div class="nd-scs">${sc.map((x, i) => `<button type="button" class="nd-sc" data-a="jump" data-i="${i}"><em>${i + 1}</em><span><b>${esc(x.title)}</b><small>${esc(x.name)} · ${fmtD(x.t)}</small><p>${S.privacy ? '（隐私模式已隐藏原文）' : esc(String(x.text).slice(0, 70))}</p></span></button>`).join('')}</div><p class="nd-s">点一下，跳回聊天里那一楼。</p>` : `<p class="nd-p">让 AI 从聊天里挑出最有名的五个片段。</p>`}<button type="button" class="nd-btn nd-sm" data-a="scenes">${sc ? '重新挑' : '挑名场面'}</button></div>`);
    // 一句
    const ln = S.lines[K] || (!r.only && r.per === 'year' ? S.lines[r.year] : null);
    const top0 = r.list[0];
    s.push(`<div class="nd-sl"><div class="nd-k">${r.per === 'year' ? '年度一句' : '那一句'}</div>${ln ? `<div class="nd-q nd-q-l">${say(ln.text)}</div><p class="nd-s">—— ${esc(ln.name)}</p>` : `<p class="nd-p">让 AI 从和 ${esc(top0.name)} 的聊天里，挑一句最戳人的话。</p>`}<button type="button" class="nd-btn nd-sm" data-a="line">${ln ? '换一句' : '挑一句'}</button></div>`);
    // 单角色：关系变化
    if (one) { const rl = S.rels[K]; s.push(`<div class="nd-sl"><div class="nd-k">关系变化</div><h3>从那时到现在</h3>${rl ? `<div class="nd-letter"><div class="nd-lb">${esc(rl).replace(/\n/g, '<br>')}</div></div>` : `<p class="nd-p">对比一开始和最近的聊天，看看你们之间变了什么。</p>`}<button type="button" class="nd-btn nd-sm" data-a="rel">${rl ? '重新分析' : '看看变化'}</button></div>`); }
    // 模型
    if (r.models.length || r.swipes) s.push(`<div class="nd-sl"><div class="nd-k">${r.per === 'year' ? '年度模型' : '用过的模型'}</div>${r.models[0] ? `<h3 class="nd-h3s">${esc(r.models[0][0])}</h3><p class="nd-p">回了你 <b>${fmtN(r.models[0][1])}</b> 次。</p>` : ''}${r.models.length > 1 ? `<div class="nd-tags nd-tags2">${r.models.slice(1).map(m => `<span>${esc(m[0])} · ${fmtN(m[1])}</span>`).join('')}</div>` : ''}${r.apis[0] ? `<p class="nd-s">最常用的接口：${esc(r.apis[0][0])}</p>` : ''}<p class="nd-p">你一共点了 <b>${fmtN(r.swipes)}</b> 次重新生成。</p>${r.mostSwipe ? `<button type="button" class="nd-q nd-qb" data-a="jumpsw"><small>滚动最多的一楼 · ${esc(r.mostSwipe.name)} · ${r.mostSwipe.n} 次</small><br>${say(r.mostSwipe.text)}</button>` : ''}</div>`);
    // 对比
    if (r.prev) { const pv = r.prev; const dd = (a, b) => b ? `${a >= b ? '+' : ''}${Math.round((a - b) / b * 100)}%` : (a ? '新' : '—'); const pw = r.per === 'month' ? '上个月' : r.per === 'range' ? '前一段' : '去年';
        s.push(`<div class="nd-sl"><div class="nd-k">和${pw}比</div><div class="nd-cmp">${[['消息', r.msgs, pv.msgs], ['字数', r.words, pv.words], ['聊天天数', r.activeDays, pv.days], ['角色', one ? 1 : r.charCount, pv.chars]].map(([n, a, b]) => `<div><small>${n}</small><b>${fmtN(a)}</b><em class="${a >= b ? 'up' : 'dn'}">${dd(a, b)}</em><i>${pw} ${fmtN(b)}</i></div>`).join('')}</div>${!one && r.newChars ? `<p class="nd-p">${pw}没见过的新角色有 <b>${r.newChars}</b> 位${r.newNames.length ? '：' + r.newNames.map(n => esc(n)).join('、') : ''}。</p>` : ''}</div>`); }
    // 新老朋友
    if (!one) s.push(`<div class="nd-sl"><div class="nd-k">新朋友与老朋友</div><h3>认识了 ${r.newChars} 位</h3>${r.newNames.length ? `<p class="nd-p">${r.newNames.map(n => `<b>${esc(n)}</b>`).join('、')}${r.newChars > 3 ? ' 等' : ''}</p>` : ''}
        ${r.missed ? `<div class="nd-miss">${av(r.missed.avatar)}<div><b>${esc(r.missed.name)}</b><small>上次聊天是 ${fmtD(r.missed.last)}</small><p>好久不见，TA 可能还在等你。</p></div></div>` : ''}</div>`);
    // 称号
    s.push(`<div class="nd-sl nd-lab"><div class="nd-k">称号</div><div class="nd-badge">${esc(L[0])}</div><p class="nd-p">${esc(L[1])}</p></div>`);
    // 角色视角总结
    const sm = S.sums[K];
    s.push(`<div class="nd-sl"><div class="nd-k">TA眼里的${PW}</div>${sm ? `<div class="nd-letter"><div class="nd-lh">${av(sm.avatar)}<b>${esc(sm.name)} 的总结</b></div><div class="nd-lb">${esc(sm.text).replace(/\n/g, '<br>')}</div></div>` : `<p class="nd-p">让角色用自己的口吻，回顾和你的${PW}。</p>`}
        <div class="nd-row"><select id="nd-sc2">${selOpts}</select><button type="button" class="nd-btn nd-sm" data-a="sum">${sm ? '重写' : '让TA总结'}</button></div></div>`);
    // 年终信
    const lt = S.letters[K] || (!r.only && r.per === 'year' ? S.letters[r.year] : null);
    s.push(`<div class="nd-sl"><div class="nd-k">${r.per === 'year' ? '年终信' : '一封信'}</div>${lt ? `<div class="nd-letter"><div class="nd-lh">${av(lt.avatar)}<b>${esc(lt.name)} 写给你</b></div><div class="nd-lb">${esc(lt.text).replace(/\n/g, '<br>')}</div></div>` : `<p class="nd-p">让 ${esc(top0.name)} 回头看看${PW}，给你写一封信。</p>`}
        <div class="nd-row"><select id="nd-lc">${selOpts}</select><button type="button" class="nd-btn nd-sm" data-a="letter">${lt ? '重写' : '写信'}</button></div></div>`);
    // 胶囊
    const caps = (S.capsules || []).filter(c => c.year === r.year);
    s.push(`<div class="nd-sl"><div class="nd-k">时间胶囊</div><p class="nd-p">写一句话给角色，封起来，<br>明年的今天才能打开。</p>
        <div class="nd-row"><select id="nd-cc">${selOpts}</select></div>
        <textarea id="nd-ct" rows="3" placeholder="想对 TA 说……"></textarea><button type="button" class="nd-btn nd-sm" data-a="cap">封存</button>
        ${caps.length ? `<div class="nd-caps">${caps.map(c => `<div class="nd-cap">${av(c.avatar)}<span><b>给 ${esc(c.name)}</b><small>${Date.now() >= c.open ? esc(c.text) : '封存中 · ' + new Date(c.open).toLocaleDateString('zh-CN') + ' 打开'}</small></span></div>`).join('')}</div>` : ''}</div>`);
    // 结尾 + 分享模板
    const T = [['long', '长图'], ['ticket', '票根'], ['receipt', '收据'], ['cal', '日历'], ['polaroid', '拍立得']];
    s.push(`<div class="nd-sl nd-end"><div class="nd-k">${esc(r.title)} · 完</div><h3>谢谢你来</h3><p class="nd-p">${r.per === 'year' ? '明年也一起吧。' : '下次也一起吧。'}</p>
        <p class="nd-s">分享图样式</p><div class="nd-tpls">${T.map(([k, n]) => `<button type="button" data-tpl="${k}" class="${(S.tpl || 'long') === k ? 'on' : ''}">${n}</button>`).join('')}</div>
        <button type="button" class="nd-btn" data-a="img">${IC.down}<span>保存成图片</span></button><button type="button" class="nd-btn nd-ghost" data-a="again">重新统计</button></div>`);
    return s;
}
function heat(r) {
    const y = r.year, d0 = r.t0 ? new Date(r.t0) : new Date(y, 0, 1), days = Math.round(((r.t1 || new Date(y + 1, 0, 1).getTime()) - d0.getTime()) / 864e5);
    const vals = Object.values(r.days); const mx = Math.max(1, ...vals);
    let h = '<div class="nd-heat">'; for (let i = 0; i < d0.getDay(); i++) h += '<i class="nd-h0 nd-hx"></i>';
    for (let i = 0; i < days; i++) { const d = new Date(d0.getFullYear(), d0.getMonth(), d0.getDate() + i); const v = r.days[dayKey(d)] || 0; const lv = v ? Math.min(4, 1 + Math.floor(v / mx * 4)) : 0; h += `<i class="nd-h${lv}" title="${dayKey(d)} · ${v}"></i>`; }
    return h + '</div><div class="nd-hl"><span>少</span><i class="nd-h0"></i><i class="nd-h1"></i><i class="nd-h2"></i><i class="nd-h3"></i><i class="nd-h4"></i><span>多</span></div>';
}
function showReport() {
    if (!R) return showStart();
    slides = buildSlides(R); idx = Math.min(idx, slides.length - 1);
    setBody(`<div class="nd-track">${slides.map((h, i) => `<section class="nd-page" data-i="${i}">${h}</section>`).join('')}</div>
        <button type="button" class="nd-nav nd-prev" data-a="prev">${IC.back}</button><button type="button" class="nd-nav nd-next" data-a="next">${IC.back}</button>`, 'r');
    ov.querySelector('#nd-sub').textContent = `${R.title || R.year}${R.only && R.list[0] ? ' · ' + R.list[0].name : ''} · 往左滑翻页`;
    go(idx);
}
function go(i) {
    i = Math.max(0, Math.min(slides.length - 1, i)); if (i !== idx) sfx(); idx = i;
    const tr = ov.querySelector('.nd-track'); if (!tr) return; tr.style.transform = `translateX(${-i * 100}%)`;
    ov.querySelectorAll('.nd-page').forEach(p => { p.classList.toggle('on', +p.dataset.i === i); if (+p.dataset.i === i) p.scrollTop = 0; });
    ov.querySelector('.nd-dots').innerHTML = slides.map((_, k) => `<i class="${k === i ? 'on' : ''}"></i>`).join('');
    ov.querySelector('.nd-prev').hidden = i === 0; ov.querySelector('.nd-next').hidden = i === slides.length - 1;
}

function toast(t) { const x = el(`<div class="nd-toast">${esc(t)}</div>`); ov.appendChild(x); setTimeout(() => x.remove(), 2200); }

async function doLetter(btn) {
    const a = ov.querySelector('#nd-lc').value; const p = R.list.find(x => x.avatar === a); if (!p) return;
    btn.disabled = true; btn.textContent = '写信中…';
    try {
        const c = await charInfo(a); const lines = await sampleLines(a, p.name, R.year, 30);
        const user = ctx().name1 || '你';
        const PW = R.per === 'month' ? '这个月' : R.per === 'range' ? '这段时间' : '今年';
        const prompt = `你是${p.name}。${c ? '人设：' + stripText(c.description || c.data?.description || '').slice(0, 1200) : ''}\n${PW}你和${user}一共聊了${p.n}句，相处了${p.days}天，第一次是${fmtD(p.first)}。下面是你们${PW}最近的一些对话片段：\n${lines.join('\n')}\n\n请以${p.name}的口吻、用第一人称，写一封给${user}的信，回顾${PW}，200到350字，只输出信的正文，不要标题和解释。`;
        const text = await ai(prompt); if (!text) throw new Error('没有返回内容');
        S.letters[R.key || R.year] = { avatar: a, name: p.name, text: stripText(text.replace(/\n/g, '§')).replace(/§/g, '\n') }; save(); showReport();
    } catch (e) { toast('写信失败：' + e.message); btn.disabled = false; btn.textContent = '写信'; }
}
async function doLine(btn) {
    const p = R.list[0]; btn.disabled = true; btn.textContent = '挑选中…';
    try {
        const lines = await sampleLines(p.avatar, p.name, R.year, 60);
        const text = await ai(`下面是一段角色扮演聊天的片段。请从中挑出一句最打动人、最适合放进年度报告的话，原样输出这一句（可以是任一方说的），不要加引号、说明或说话人。\n\n${lines.join('\n')}`);
        if (!text) throw new Error('没有返回内容');
        S.lines[R.key || R.year] = { name: p.name, text: stripText(text).replace(/^[「“"]|[」”"]$/g, '').slice(0, 120) }; save(); showReport();
    } catch (e) { toast('失败：' + e.message); btn.disabled = false; btn.textContent = '挑一句'; }
}
function doCap() {
    const a = ov.querySelector('#nd-cc').value, t = ov.querySelector('#nd-ct').value.trim(); if (!t) { toast('先写一句话'); return; }
    const p = R.list.find(x => x.avatar === a); const d = new Date(); d.setFullYear(d.getFullYear() + 1);
    S.capsules.push({ year: R.year, avatar: a, name: p ? p.name : '', text: t, open: d.getTime(), at: Date.now() }); save(); showReport(); toast('已封存，明年今天见');
}

async function doSum(btn) {
    const a = ov.querySelector('#nd-sc2').value; const p = R.list.find(x => x.avatar === a); if (!p) return;
    btn.disabled = true; btn.textContent = '总结中…';
    try {
        const c = await charInfo(a); const lines = await sampleLines(a, p.name, R.year, 30); const user = ctx().name1 || '你';
        const PW = R.per === 'month' ? '这个月' : R.per === 'range' ? '这段时间' : '这一年';
        const text = await ai(`你是${p.name}。${c ? '人设：' + stripText(c.description || c.data?.description || '').slice(0, 1200) : ''}\n${PW}你和${user}聊了${p.n}句、${p.days}天。最近的对话片段：\n${lines.join('\n')}\n\n请用${p.name}自己的口吻和说话习惯，写一份「我眼里的${PW}」年终总结：分成 4 到 6 条，每条一个小标题加一两句话（比如「最让我意外的事」「你最常对我做的事」「我偷偷记下的一句话」「明年想和你一起」），要有${p.name}的个性，可以吐槽也可以撒娇。只输出正文，每条一行，格式「小标题：内容」。`);
        if (!text) throw new Error('没有返回内容');
        S.sums[R.key] = { avatar: a, name: p.name, text: stripText(text.replace(/\n/g, '§')).replace(/§/g, '\n') }; save(); showReport();
    } catch (e) { toast('失败：' + e.message); btn.disabled = false; btn.textContent = '让TA总结'; }
}
async function doRel(btn) {
    const p = R.list[0]; btn.disabled = true; btn.textContent = '分析中…';
    try {
        const early = await sampleLines(p.avatar, p.name, R.year, 25, 'early'); const late = await sampleLines(p.avatar, p.name, R.year, 25);
        const text = await ai(`下面是同一段角色扮演里，${ctx().name1 || '用户'}和${p.name}早期与最近的聊天片段。\n【早期】\n${early.join('\n')}\n\n【最近】\n${late.join('\n')}\n\n请用温柔、简洁的口吻写 3 到 5 句话，说明两人的关系从一开始到现在发生了什么变化（称呼、距离、语气、信任），最后一句点出现在的状态。只输出正文。`);
        if (!text) throw new Error('没有返回内容');
        S.rels[R.key] = stripText(text.replace(/\n/g, '§')).replace(/§/g, '\n'); save(); showReport();
    } catch (e) { toast('失败：' + e.message); btn.disabled = false; btn.textContent = '看看变化'; }
}
async function doScenes(btn) {
    const pool = R.scenePool || []; if (pool.length < 3) { toast('聊天太少，挑不出来'); return; }
    btn.disabled = true; btn.textContent = '挑选中…';
    try {
        const text = await ai(`下面是角色扮演聊天里的一些片段，每条前面有编号。请挑出最有名场面感的 5 条（情绪最强、最戳人、最好笑或最有转折），给每条起一个 4 到 10 个字的小标题。只输出 JSON 数组，格式 [{"i":编号,"title":"小标题"}]，不要别的文字。\n\n${pool.map((x, i) => `${i}. ${x.name}：${x.text}`).join('\n')}`);
        const m = text.match(/\[[\s\S]*\]/); if (!m) throw new Error('格式不对，再试一次');
        const arr = JSON.parse(m[0].replace(/,\s*]/g, ']')).filter(x => pool[+x.i]).slice(0, 5);
        if (!arr.length) throw new Error('没挑出来，再试一次');
        S.scenes[R.key] = arr.map(x => Object.assign({ title: String(x.title || '名场面').slice(0, 14) }, pool[+x.i])); save(); showReport();
    } catch (e) { toast('失败：' + e.message); btn.disabled = false; btn.textContent = '挑名场面'; }
}
async function jumpTo(x) {
    if (!x) return;
    const c = ctx();
    try {
        const i = (c.characters || []).findIndex(ch => ch.avatar === x.avatar);
        if (i < 0) throw new Error('找不到这个角色');
        if (String(c.characterId) !== String(i)) { await c.selectCharacterById(i); await new Promise(r => setTimeout(r, 600)); }
        if (c.openCharacterChat && ctx().getCurrentChatId && ctx().getCurrentChatId() !== x.file) { await ctx().openCharacterChat(x.file); await new Promise(r => setTimeout(r, 800)); }
        close(); bgm(false);
        let done = false;
        try { if (ctx().executeSlashCommandsWithOptions) { await ctx().executeSlashCommandsWithOptions(`/chat-jump ${x.idx}`); done = true; } } catch (e) { done = false; }
        setTimeout(() => { const el2 = D.querySelector(`#chat .mes[mesid="${x.idx}"]`); if (el2) { if (!done) el2.scrollIntoView({ behavior: 'smooth', block: 'center' }); el2.classList.add('nd-flash'); setTimeout(() => el2.classList.remove('nd-flash'), 2600); } else if (!done) { try { toastr.info(`在第 ${x.idx} 楼，聊天记录较长时请往上翻`); } catch (e) { /* */ } } }, 500);
    } catch (e) { toast('跳转失败：' + e.message); }
}
// 音效 / 背景音乐（不用文件，用 WebAudio 合成）
let AC = null, BG = null;
function ac() { try { AC = AC || new (window.AudioContext || window.webkitAudioContext)(); if (AC.state === 'suspended') AC.resume(); } catch (e) { AC = null; } return AC; }
function sfx() {
    if (!S.sfx) return; const a = ac(); if (!a) return;
    const t = a.currentTime, o = a.createOscillator(), g = a.createGain();
    o.type = 'sine'; o.frequency.setValueAtTime(880, t); o.frequency.exponentialRampToValueAtTime(1320, t + 0.08);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.06, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.25);
    o.connect(g).connect(a.destination); o.start(t); o.stop(t + 0.3);
}
function bgm(on) {
    if (!on || !S.bgm) { if (BG) { try { BG.g.gain.setTargetAtTime(0.0001, AC.currentTime, 0.4); const b = BG; setTimeout(() => { try { b.stop(); } catch (e) { /* */ } }, 1500); } catch (e) { /* */ } BG = null; } updMusic(); return; }
    if (BG) return; const a = ac(); if (!a) return;
    const g = a.createGain(); g.gain.value = 0.0001; g.connect(a.destination); g.gain.setTargetAtTime(0.035, a.currentTime, 1.5);
    const chords = [[261.6, 329.6, 392], [220, 261.6, 329.6], [174.6, 220, 261.6], [196, 246.9, 293.7]];
    let oscs = [], k = 0, timer = 0;
    const play = () => { oscs.forEach(o => { try { o.g.gain.setTargetAtTime(0.0001, a.currentTime, 0.8); o.o.stop(a.currentTime + 3); } catch (e) { /* */ } }); oscs = chords[k++ % 4].map(f => { const o = a.createOscillator(), og = a.createGain(); o.type = 'triangle'; o.frequency.value = f; og.gain.value = 0.0001; og.gain.setTargetAtTime(0.33, a.currentTime, 1); o.connect(og).connect(g); o.start(); return { o, g: og }; }); };
    play(); timer = setInterval(play, 4200);
    BG = { g, stop: () => { clearInterval(timer); oscs.forEach(o => { try { o.o.stop(); } catch (e) { /* */ } }); g.disconnect(); } };
    updMusic();
}
function updMusic() { const b = ov && ov.querySelector('[data-a="music"]'); if (b) b.classList.toggle('on', !!BG); }

// 长图导出
function loadImg(src) { return new Promise(res => { const i = new Image(); i.onload = () => res(i); i.onerror = () => res(null); i.src = src; }); }
async function doImg() {
    if ((S.tpl || 'long') !== 'long') return doTpl(S.tpl);
    const r = R, L = label(r), W = 1080, sc = 1;
    const top = r.list.slice(0, 5); const imgs = await Promise.all(top.map(p => loadImg(avUrl(p.avatar))));
    const H = 1900; const cv = D.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d');
    const F = '"PingFang SC","Noto Sans SC","Microsoft YaHei",sans-serif';
    g.fillStyle = '#f5f6f8'; g.fillRect(0, 0, W, H);
    const card = (x, y, w, h) => { g.fillStyle = '#fff'; g.beginPath(); g.roundRect ? g.roundRect(x, y, w, h, 36) : g.rect(x, y, w, h); g.fill(); };
    g.fillStyle = '#8a8f98'; g.font = `500 34px ${F}`; g.fillText('酒馆年度报告', 80, 130);
    g.fillStyle = '#1d1f23'; g.font = `800 ${String(r.title || r.year).length > 5 ? 110 : 180}px ${F}`; g.fillText(String(r.title || r.year), 72, 310);
    card(60, 370, W - 120, 330);
    const st = [[r.activeDays, '天在聊天'], [r.msgs, '条消息'], [r.words, '个字'], [r.charCount, '位角色']];
    st.forEach((s, i) => { const x = 110 + (i % 2) * 460, y = 470 + Math.floor(i / 2) * 150; g.fillStyle = '#1d1f23'; g.font = `750 64px ${F}`; g.fillText(fmtN(s[0]), x, y); g.fillStyle = '#8a8f98'; g.font = `400 30px ${F}`; g.fillText(s[1], x, y + 46); });
    card(60, 730, W - 120, 640);
    g.fillStyle = '#8a8f98'; g.font = `500 32px ${F}`; g.fillText('年度角色', 110, 810);
    const mx = top[0] ? top[0].n : 1;
    top.forEach((p, i) => {
        const y = 860 + i * 100; const im = imgs[i];
        g.save(); g.beginPath(); g.arc(150, y + 36, 36, 0, Math.PI * 2); g.clip(); if (im) g.drawImage(im, 114, y, 72, 72); else { g.fillStyle = '#e6e8ec'; g.fillRect(114, y, 72, 72); } g.restore();
        g.fillStyle = '#1d1f23'; g.font = `600 36px ${F}`; g.fillText(p.name.slice(0, 12), 210, y + 30);
        g.fillStyle = '#e6e8ec'; g.fillRect(210, y + 50, 600, 12); g.fillStyle = '#2b2d31'; g.fillRect(210, y + 50, Math.max(20, 600 * p.n / mx), 12);
        g.fillStyle = '#8a8f98'; g.font = `400 30px ${F}`; g.textAlign = 'right'; g.fillText(fmtN(p.n), W - 110, y + 62); g.textAlign = 'left';
    });
    card(60, 1400, W - 120, 330);
    g.fillStyle = '#8a8f98'; g.font = `500 32px ${F}`; g.fillText('年度称号', 110, 1480);
    g.fillStyle = '#1d1f23'; g.font = `800 84px ${F}`; g.fillText(L[0], 110, 1590);
    g.fillStyle = '#5b6068'; g.font = `400 32px ${F}`; g.fillText(L[1].slice(0, 28), 110, 1660);
    if (r.late) { g.fillStyle = '#8a8f98'; g.font = `400 30px ${F}`; g.fillText(`最晚 ${fmtT(r.late.t)} · 最常在${r.topPart}`, 110, 1700); }
    g.fillStyle = '#b4b8bf'; g.font = `400 26px ${F}`; g.fillText('酒馆年度 · SillyTavern', 80, H - 70);
    cv.toBlob(b => {
        const u = URL.createObjectURL(b); const a = D.createElement('a'); a.href = u; a.download = `酒馆年度-${r.title || r.year}.png`; D.body.appendChild(a); a.click(); a.remove();
        const pv = el(`<div class="nd-pv"><img src="${u}"><small>没自动下载的话，长按图片保存</small><button type="button" class="nd-btn nd-sm" data-a="pvx">关闭</button></div>`); ov.querySelector('.nd-sheet').appendChild(pv);
    }, 'image/png');
}

function showPv(cv, name) {
    cv.toBlob(b => {
        const u = URL.createObjectURL(b); const a = D.createElement('a'); a.href = u; a.download = name; D.body.appendChild(a); a.click(); a.remove();
        const pv = el(`<div class="nd-pv"><img src="${u}"><small>没自动下载的话，长按图片保存</small><button type="button" class="nd-btn nd-sm" data-a="pvx">关闭</button></div>`); ov.querySelector('.nd-sheet').appendChild(pv);
    }, 'image/png');
}
async function doTpl(k) {
    const r = R, L = label(r), top = r.list[0] || { name: '', n: 0, avatar: '' };
    const im = top.avatar ? await loadImg(avUrl(top.avatar)) : null;
    const F = '"PingFang SC","Noto Sans SC","Microsoft YaHei",sans-serif', MONO = '"Courier New",ui-monospace,monospace';
    const cv = D.createElement('canvas'), g = cv.getContext('2d');
    const T = String(r.title || r.year), user = ctx().name1 || '我';
    const circ = (x, y, rad) => { g.save(); g.beginPath(); g.arc(x, y, rad, 0, Math.PI * 2); g.clip(); if (im) { const m2 = Math.min(im.width, im.height); g.drawImage(im, (im.width - m2) / 2, Math.max(0, (im.height - m2) * 0.2), m2, m2, x - rad, y - rad, rad * 2, rad * 2); } else { g.fillStyle = '#ddd'; g.fillRect(x - rad, y - rad, rad * 2, rad * 2); } g.restore(); };
    if (k === 'ticket') {
        cv.width = 1200; cv.height = 560; g.fillStyle = '#efe9df'; g.fillRect(0, 0, 1200, 560);
        g.fillStyle = '#fff'; g.beginPath(); g.roundRect(40, 40, 1120, 480, 28); g.fill();
        g.fillStyle = '#efe9df'; [[860, 40], [860, 520]].forEach(([x, y]) => { g.beginPath(); g.arc(x, y, 26, 0, Math.PI * 2); g.fill(); });
        g.setLineDash([10, 10]); g.strokeStyle = '#c9c2b6'; g.lineWidth = 3; g.beginPath(); g.moveTo(860, 70); g.lineTo(860, 490); g.stroke(); g.setLineDash([]);
        g.fillStyle = '#8a7f70'; g.font = `600 26px ${F}`; g.fillText('ADMIT ONE · 酒馆入场券', 90, 110);
        g.fillStyle = '#1d1f23'; g.font = `800 96px ${F}`; g.fillText(T, 90, 220);
        g.font = `600 34px ${F}`; g.fillText(`${user} × ${top.name}`.slice(0, 20), 90, 290);
        g.fillStyle = '#5b6068'; g.font = `400 28px ${F}`; g.fillText(`${fmtN(r.activeDays)} 天 · ${fmtN(r.msgs)} 条 · ${fmtN(r.words)} 字`, 90, 350);
        g.fillText(`称号：${L[0]}${r.late ? ' · 最晚 ' + fmtT(r.late.t) : ''}`, 90, 400);
        g.fillStyle = '#b4aa9b'; g.font = `400 22px ${MONO}`; g.fillText('NO. ' + String(r.at).slice(-8), 90, 470);
        circ(1010, 230, 90); g.fillStyle = '#1d1f23'; g.font = `700 28px ${F}`; g.textAlign = 'center'; g.fillText(top.name.slice(0, 8), 1010, 370); g.fillStyle = '#8a7f70'; g.font = `400 22px ${F}`; g.fillText('SEAT · 年度角色', 1010, 410); g.textAlign = 'left';
    } else if (k === 'receipt') {
        const rows = r.list.slice(0, 8); cv.width = 760; cv.height = 900 + rows.length * 54; g.fillStyle = '#e9e9e9'; g.fillRect(0, 0, cv.width, cv.height);
        const W = 640, X = 60; g.fillStyle = '#fffdf8'; g.fillRect(X, 40, W, cv.height - 80);
        g.fillStyle = '#e9e9e9'; for (let x = X; x < X + W; x += 24) { g.beginPath(); g.moveTo(x, cv.height - 40); g.lineTo(x + 12, cv.height - 54); g.lineTo(x + 24, cv.height - 40); g.fill(); }
        g.fillStyle = '#222'; g.textAlign = 'center'; g.font = `700 40px ${MONO}`; g.fillText('TAVERN RECEIPT', 380, 120); g.font = `400 24px ${F}`; g.fillText(`酒馆小票 · ${T}`, 380, 160);
        g.textAlign = 'left'; g.font = `400 22px ${MONO}`; g.fillText('-'.repeat(40), X + 30, 200);
        let y = 250; g.font = `400 26px ${F}`;
        rows.forEach(p => { g.fillText(p.name.slice(0, 12), X + 30, y); g.textAlign = 'right'; g.fillText('x' + fmtN(p.n), X + W - 30, y); g.textAlign = 'left'; y += 54; });
        g.font = `400 22px ${MONO}`; g.fillText('-'.repeat(40), X + 30, y); y += 50;
        g.font = `700 30px ${F}`; [['总消息', fmtN(r.msgs)], ['总字数', fmtN(r.words)], ['聊天天数', fmtN(r.activeDays)], ['重新生成', fmtN(r.swipes || 0)]].forEach(([a, b]) => { g.fillText(a, X + 30, y); g.textAlign = 'right'; g.fillText(b, X + W - 30, y); g.textAlign = 'left'; y += 52; });
        g.font = `400 22px ${MONO}`; g.fillText('-'.repeat(40), X + 30, y); y += 50;
        g.textAlign = 'center'; g.font = `600 28px ${F}`; g.fillText(`称号：${L[0]}`, 380, y); y += 44; g.font = `400 22px ${F}`; g.fillStyle = '#777'; g.fillText('谢谢惠顾，欢迎下次光临', 380, y); y += 50;
        for (let i = 0; i < 40; i++) { g.fillStyle = i % 3 ? '#222' : '#fff'; g.fillRect(X + 120 + i * 10, y, i % 4 ? 4 : 7, 60); }
        g.textAlign = 'left';
    } else if (k === 'cal') {
        cv.width = 1080; cv.height = 1300; g.fillStyle = '#fff'; g.fillRect(0, 0, 1080, 1300);
        g.fillStyle = '#d9473f'; g.fillRect(0, 0, 1080, 260); g.fillStyle = '#fff'; g.font = `800 120px ${F}`; g.fillText(T, 70, 180); g.font = `500 32px ${F}`; g.fillText(`${user} 的酒馆日历`, 72, 230);
        let ms = (r.months && r.months.length ? r.months : [{ k: '', n: r.msgs, top: top.name }]).slice(-12);
        if (r.per === 'year') ms = Array.from({ length: 12 }, (_, i) => { const kk = `${r.year}-${pad(i + 1)}`; return (r.months || []).find(m => m.k === kk) || { k: kk, n: 0, top: '' }; }); const mx = Math.max(1, ...ms.map(m => m.n));
        ms.forEach((m, i) => { const col = i % 3, row = Math.floor(i / 3), x = 60 + col * 330, y = 310 + row * 230; g.fillStyle = '#f5f5f5'; g.beginPath(); g.roundRect(x, y, 300, 200, 20); g.fill(); g.fillStyle = '#d9473f'; g.font = `800 44px ${F}`; g.fillText((m.k ? +m.k.split('-')[1] : '') + '月', x + 24, y + 64); g.fillStyle = '#222'; g.font = `600 30px ${F}`; g.fillText(fmtN(m.n) + ' 条', x + 24, y + 116); g.fillStyle = '#888'; g.font = `400 24px ${F}`; g.fillText(String(m.top || '').slice(0, 9), x + 24, y + 160); g.fillStyle = '#d9473f'; g.fillRect(x + 24, y + 178, 252 * m.n / mx, 6); });
        g.fillStyle = '#888'; g.font = `400 26px ${F}`; g.fillText(`${fmtN(r.activeDays)} 天 · ${fmtN(r.msgs)} 条 · 称号 ${L[0]}`, 70, 1260);
    } else {
        cv.width = 900; cv.height = 1120; g.fillStyle = '#ecebe8'; g.fillRect(0, 0, 900, 1120);
        g.save(); g.translate(450, 560); g.rotate(-0.03); g.shadowColor = 'rgba(0,0,0,.18)'; g.shadowBlur = 30; g.fillStyle = '#fff'; g.fillRect(-360, -480, 720, 960); g.shadowBlur = 0;
        if (im) { const m2 = Math.min(im.width, im.height); g.drawImage(im, (im.width - m2) / 2, Math.max(0, (im.height - m2) * 0.2), m2, m2, -320, -440, 640, 640); } else { g.fillStyle = '#ddd'; g.fillRect(-320, -440, 640, 640); }
        g.fillStyle = '#333'; g.font = `600 46px "Segoe Print","Comic Sans MS",${F}`; g.fillText(`${top.name} & ${user}`.slice(0, 18), -310, 290);
        g.font = `400 32px ${F}`; g.fillStyle = '#666'; g.fillText(`${T} · ${fmtN(top.n)} 句 · ${top.days || 0} 天`, -310, 350);
        g.fillText(`「${L[0]}」`, -310, 405); g.restore();
    }
    showPv(cv, `酒馆年度-${T}-${k}.png`);
}

// 设置页
async function showSet() {
    let all = []; try { all = await post('/api/characters/all', {}); } catch (e) { all = []; }
    const a = S.api;
    setBody(`<div class="nd-set">
        <button type="button" class="nd-backb" data-a="back">${IC.back}<span>返回</span></button>
        <div class="nd-grp"><div class="nd-gt">显示</div>
            <label class="nd-sw"><span>悬浮球<small>屏幕边上的小圆球，点一下打开</small></span><input type="checkbox" data-s="fab" ${S.fab ? 'checked' : ''}><i></i></label>
            <label class="nd-sw"><span>隐私模式<small>报告里不显示聊天原文</small></span><input type="checkbox" data-s="privacy" ${S.privacy ? 'checked' : ''}><i></i></label>
            <label class="nd-sw"><span>翻页音效<small>翻页时轻轻响一下</small></span><input type="checkbox" data-s="sfx" ${S.sfx ? 'checked' : ''}><i></i></label>
            <label class="nd-sw"><span>背景音乐<small>看报告时放轻柔的背景音乐</small></span><input type="checkbox" data-s="bgm" ${S.bgm ? 'checked' : ''}><i></i></label></div>
        <div class="nd-grp"><div class="nd-gt">不统计这些角色</div><div class="nd-ex">${(all || []).map(c => `<label class="nd-exi"><input type="checkbox" data-ex="${esc(c.avatar)}" ${S.exclude.includes(c.avatar) ? 'checked' : ''}>${av(c.avatar)}<span>${esc(c.name)}</span></label>`).join('') || '<small>没有角色</small>'}</div></div>
        <div class="nd-grp"><div class="nd-gt">API（年终信、年度一句用）</div>
            <div class="nd-seg"><button type="button" data-api="main" class="${a.mode !== 'custom' ? 'on' : ''}">酒馆主 API</button><button type="button" data-api="custom" class="${a.mode === 'custom' ? 'on' : ''}">自定义</button></div>
            <div class="nd-cus" ${a.mode === 'custom' ? '' : 'hidden'}>
                <input id="nd-au" placeholder="地址，如 https://xxx/v1" value="${esc(a.url)}"><input id="nd-ak" type="password" placeholder="密钥" value="${esc(a.key)}">
                <div class="nd-row"><select id="nd-am">${a.model ? `<option>${esc(a.model)}</option>` : '<option value="">先拉取模型</option>'}</select><button type="button" class="nd-btn nd-sm" data-a="pull">拉取模型</button></div></div></div>
        <div class="nd-grp"><div class="nd-gt">数据</div><button type="button" class="nd-btn nd-ghost nd-sm" data-a="clear">清除缓存的报告和信</button></div>
        <p class="nd-ver">酒馆年度 v${VER} · 使用一切与作者无关，禁止二传二改、禁止转载</p></div>`, 'set');
    ov.querySelector('#nd-sub').textContent = '设置';
    const sv = () => { S.api.url = ov.querySelector('#nd-au')?.value.trim() || ''; S.api.key = ov.querySelector('#nd-ak')?.value.trim() || ''; S.api.model = ov.querySelector('#nd-am')?.value || ''; save(); };
    ov.querySelectorAll('#nd-au,#nd-ak,#nd-am').forEach(x => x.addEventListener('change', sv));
    ov.querySelectorAll('[data-s]').forEach(x => x.addEventListener('change', () => { S[x.dataset.s] = x.checked; save(); if (x.dataset.s === 'fab') fab(); if (x.dataset.s === 'bgm') bgm(x.checked && !!R); }));
    ov.querySelectorAll('[data-ex]').forEach(x => x.addEventListener('change', () => { const v = x.dataset.ex; S.exclude = S.exclude.filter(k => k !== v); if (x.checked) S.exclude.push(v); save(); }));
}

async function onClick(e) {
    const t = e.target;
    if (t === ov) { close(); return; }
    const ap = t.closest('[data-api]'); if (ap) { S.api.mode = ap.dataset.api; save(); ov.querySelectorAll('[data-api]').forEach(b => b.classList.toggle('on', b === ap)); ov.querySelector('.nd-cus').hidden = S.api.mode !== 'custom'; return; }
    const sm = t.closest('[data-sm]'); if (sm) { START.mode = sm.dataset.sm; showStart(); return; }
    const sp = t.closest('[data-sp]'); if (sp) { START.per = sp.dataset.sp; showStart(); return; }
    const tp = t.closest('[data-tpl]'); if (tp) { S.tpl = tp.dataset.tpl; save(); ov.querySelectorAll('[data-tpl]').forEach(x => x.classList.toggle('on', x === tp)); return; }
    const b = t.closest('[data-a]'); if (!b) return;
    const k = b.dataset.a;
    if (k === 'close') close();
    else if (k === 'set') showSet();
    else if (k === 'back') { ov.querySelector('#nd-sub').textContent = '你和角色们的一年'; R ? showReport() : showStart(); }
    else if (k === 'run') run();
    else if (k === 'cached') { try { R = JSON.parse(localStorage.getItem(cacheKey(localStorage.getItem('nd-last')))); } catch (er) { R = null; } idx = 0; showReport(); bgm(true); }
    else if (k === 'again') { R = null; idx = 0; bgm(false); showStart(); }
    else if (k === 'sum') doSum(b);
    else if (k === 'rel') doRel(b);
    else if (k === 'scenes') doScenes(b);
    else if (k === 'jump') jumpTo((S.scenes[R.key] || [])[+b.dataset.i]);
    else if (k === 'jumpsw') jumpTo(R.mostSwipe);
    else if (k === 'music') { S.bgm = !BG; save(); bgm(S.bgm); toast(S.bgm ? '背景音乐已开' : '背景音乐已关'); }
    else if (k === 'prev') go(idx - 1);
    else if (k === 'next') go(idx + 1);
    else if (k === 'letter') doLetter(b);
    else if (k === 'line') doLine(b);
    else if (k === 'cap') doCap();
    else if (k === 'img') doImg();
    else if (k === 'pvx') b.closest('.nd-pv').remove();
    else if (k === 'clear') { Object.keys(localStorage).filter(x => x.startsWith('nd-cache-')).forEach(x => localStorage.removeItem(x)); S.letters = {}; S.lines = {}; S.sums = {}; S.scenes = {}; S.rels = {}; save(); R = null; toast('已清除'); }
    else if (k === 'pull') {
        S.api.url = ov.querySelector('#nd-au').value.trim(); S.api.key = ov.querySelector('#nd-ak').value.trim(); save();
        b.disabled = true; b.textContent = '拉取中…';
        try { const ms = await pullModels(); const sel = ov.querySelector('#nd-am'); sel.innerHTML = ms.map(m => `<option ${m === S.api.model ? 'selected' : ''}>${esc(m)}</option>`).join(''); S.api.model = sel.value; save(); toast(`拉到 ${ms.length} 个模型`); }
        catch (er) { toast(er.message); }
        b.disabled = false; b.textContent = '拉取模型';
    }
}

// 悬浮球
function fab() {
    let f = D.getElementById('nd-fab');
    if (!S.fab) { if (f) f.remove(); return; }
    if (f) return;
    f = el(`<div id="nd-fab" class="nd-root" title="酒馆年度">${IC.cal}</div>`); D.body.appendChild(f);
    const place = () => { const x = S.fabX ?? (innerWidth - 58), y = S.fabY ?? (innerHeight * 0.55); f.style.left = Math.min(innerWidth - 48, Math.max(4, x)) + 'px'; f.style.top = Math.min(innerHeight - 48, Math.max(4, y)) + 'px'; };
    place(); addEventListener('resize', place);
    let sx, sy, ox, oy, moved = false;
    f.addEventListener('pointerdown', e => { sx = e.clientX; sy = e.clientY; ox = f.offsetLeft; oy = f.offsetTop; moved = false; f.setPointerCapture(e.pointerId); });
    f.addEventListener('pointermove', e => { if (sx === undefined) return; const dx = e.clientX - sx, dy = e.clientY - sy; if (Math.abs(dx) + Math.abs(dy) > 6) moved = true; if (moved) { f.style.left = (ox + dx) + 'px'; f.style.top = (oy + dy) + 'px'; } });
    f.addEventListener('pointerup', () => { if (moved) { const x = f.offsetLeft < innerWidth / 2 ? 6 : innerWidth - 50; S.fabX = x; S.fabY = f.offsetTop; save(); place(); } else open(); sx = undefined; });
}

function wand() {
    if (D.getElementById('nd-wand')) return true;
    const menu = D.getElementById('extensionsMenu'); if (!menu) return false;
    const it = el(`<div id="nd-wand" class="list-group-item flex-container flexGap5 interactable" tabindex="0" title="酒馆年度"><div class="fa-solid fa-calendar-check extensionsMenuExtensionButton"></div><span>酒馆年度</span></div>`);
    it.addEventListener('click', () => { open(); try { menu.style.display = 'none'; } catch (e) { /* ignore */ } });
    menu.appendChild(it); return true;
}
function settingsPanel() {
    if (D.getElementById('nd-settings')) return true;
    const host = D.getElementById('extensions_settings2') || D.getElementById('extensions_settings'); if (!host) return false;
    const p = el(`<div id="nd-settings" class="inline-drawer"><div class="inline-drawer-toggle inline-drawer-header"><b>酒馆年度</b><div class="inline-drawer-icon fa-solid fa-circle-chevron-down down"></div></div>
        <div class="inline-drawer-content"><div class="flex-container"><button type="button" class="menu_button" id="nd-open">打开年度报告</button></div>
        <label class="checkbox_label"><input type="checkbox" id="nd-fab-cb" ${S.fab ? 'checked' : ''}><span>显示悬浮球</span></label></div></div>`);
    host.appendChild(p);
    p.querySelector('#nd-open').addEventListener('click', open);
    p.querySelector('#nd-fab-cb').addEventListener('change', e => { S.fab = e.target.checked; save(); fab(); });
    return true;
}

let tries = 0;
const tm = setInterval(() => { const a = wand(), b = settingsPanel(); fab(); if ((a && b) || ++tries > 30) clearInterval(tm); }, 1000);
try { ctx().registerSlashCommand && ctx().registerSlashCommand('annual', () => { open(); return ''; }, [], '打开酒馆年度报告', true, true); } catch (e) { /* ignore */ }
