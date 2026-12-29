// 酒馆年度 v1.0.0

const VER = '1.0.0';
const KEY = 'nd-set';
const D = document;
const ctx = () => SillyTavern.getContext();
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const el = h => { const t = D.createElement('template'); t.innerHTML = h.trim(); return t.content.firstElementChild; };
const pad = n => String(n).padStart(2, '0');
const fmtN = n => Number(n || 0).toLocaleString('zh-CN');
const avUrl = a => `/thumbnail?type=avatar&file=${encodeURIComponent(a)}`;

const DEF = { fab: false, fabX: null, fabY: null, privacy: false, exclude: [], api: { mode: 'main', url: '', key: '', model: '' }, letters: {}, lines: {}, capsules: [] };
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

async function compute(year, onProg) {
    const all = await post('/api/characters/all', {});
    const chars = (Array.isArray(all) ? all : []).filter(c => c && c.avatar && !S.exclude.includes(c.avatar));
    const y0 = new Date(year, 0, 1).getTime(), y1 = new Date(year + 1, 0, 1).getTime();
    const per = {}; const days = {}; const hours = new Array(24).fill(0);
    const uw = {}, cw = {};
    let msgs = 0, words = 0, userMsgs = 0, first = null, late = null, everBefore = new Set();
    const dayChar = {};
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
            for (const m of data) {
                if (!m || m.chat_metadata || m.is_system || typeof m.mes !== 'string') continue;
                const t = tsOf(m); if (isNaN(t)) continue;
                if (t < y0) { everBefore.add(c.avatar); continue; }
                if (t >= y1) continue;
                const txt = stripText(m.mes); if (!txt) continue;
                const len = txt.replace(/\s/g, '').length;
                msgs++; words += len;
                const p = per[c.avatar] || (per[c.avatar] = { avatar: c.avatar, name: c.name, n: 0, w: 0, days: new Set(), first: Infinity, last: 0 });
                p.n++; p.w += len; const dk = dayKey(t); p.days.add(dk); p.first = Math.min(p.first, t); p.last = Math.max(p.last, t);
                days[dk] = (days[dk] || 0) + 1;
                const dc = dayChar[dk] || (dayChar[dk] = {}); dc[c.avatar] = (dc[c.avatar] || 0) + 1;
                const h = new Date(t).getHours(); hours[h]++;
                if (m.is_user) {
                    userMsgs++; countWords(txt, uw);
                    if (!first || t < first.t) first = { t, avatar: c.avatar, name: c.name, text: txt.slice(0, 80) };
                    // 最晚：0–5 点算前一天的深夜
                    const d = new Date(t); const score = (d.getHours() < 5 ? d.getHours() + 24 : d.getHours()) * 60 + d.getMinutes();
                    if (d.getHours() >= 21 || d.getHours() < 5) { if (!late || score > late.score) late = { t, score, avatar: c.avatar, name: c.name, text: txt.slice(0, 80) }; }
                } else countWords(txt, cw);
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
    const part = [['清晨', 5, 9], ['白天', 9, 18], ['傍晚', 18, 22], ['深夜', 22, 29]].map(([n, a, b]) => { let s = 0; for (let i = a; i < b; i++) s += hours[i % 24]; return [n, s]; }).sort((a, b) => b[1] - a[1]);
    return {
        year, msgs, words, userMsgs, activeDays: Object.keys(days).length, days, list, first, late, busiest, busyChar,
        newChars: newChars.length, newNames: newChars.slice(0, 3).map(p => p.name), missed, hours, night, topPart: part[0] ? part[0][0] : '',
        uw: topK(uw, 6), cw: topK(cw, 6), charCount: list.length, at: now,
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
    const g = ctx().generateRaw; if (!g) throw new Error('酒馆版本太旧');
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
async function sampleLines(avatar, name, year, n) {
    const out = [];
    try {
        const files = await post('/api/characters/chats', { avatar_url: avatar, simple: true });
        for (const f of (files || []).slice(-3)) {
            const id = f.file_id || String(f.file_name || '').replace(/\.jsonl$/, '');
            const data = await post('/api/chats/get', { ch_name: name, file_name: id, avatar_url: avatar });
            (data || []).forEach(m => { if (m && typeof m.mes === 'string' && !m.is_system && new Date(tsOf(m)).getFullYear() === year) out.push((m.is_user ? '我：' : name + '：') + stripText(m.mes).slice(0, 160)); });
        }
    } catch (e) { /* ignore */ }
    return out.slice(-n);
}

// ---------------- 界面 ----------------
let ov = null, idx = 0, slides = [];
function ensure() {
    if (ov) return ov;
    ov = el(`<div id="nd-ov" class="nd-root"><div class="nd-sheet"><div class="nd-grab"></div>
        <div class="nd-head"><div class="nd-ttl"><span class="nd-logo">${IC.cal}</span><div><b>酒馆年度</b><small id="nd-sub">你和角色们的一年</small></div></div>
        <div class="nd-acts"><button type="button" class="nd-ib" data-a="set" aria-label="设置">${IC.gear}</button><button type="button" class="nd-ib" data-a="close" aria-label="关闭">${IC.x}</button></div></div>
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
function close() { if (ov) ov.classList.remove('open'); }
function setBody(h, v) { const b = ov.querySelector('.nd-body'); b.innerHTML = h; ov.dataset.v = v; ov.querySelector('.nd-dots').innerHTML = ''; b.scrollTop = 0; }

function cacheKey(y) { return 'nd-cache-' + y; }
function showStart() {
    const y = new Date().getFullYear();
    let cached = null; try { cached = JSON.parse(localStorage.getItem(cacheKey(y)) || 'null'); } catch (e) { cached = null; }
    setBody(`<div class="nd-start">
        <div class="nd-big">${y}</div><div class="nd-st">我的酒馆年度报告</div>
        <p class="nd-p">把这一年和角色们的聊天翻一遍：聊了多少、和谁最多、最晚到几点。统计只在本机进行。</p>
        <label class="nd-yr">年份 <select id="nd-year">${[y, y - 1, y - 2].map(v => `<option value="${v}">${v}</option>`).join('')}</select></label>
        <button type="button" class="nd-btn" data-a="run">开始统计</button>
        ${cached ? `<button type="button" class="nd-btn nd-ghost" data-a="cached">查看上次的报告</button>` : ''}
        <div class="nd-prog" hidden><div class="nd-bar"><i></i></div><small></small></div></div>`, 's');
}
async function run(year) {
    if (busy) return; busy = true;
    const pg = ov.querySelector('.nd-prog'); pg.hidden = false; ov.querySelectorAll('.nd-btn').forEach(b => b.disabled = true);
    try {
        const r = await compute(year, (i, n, name) => { pg.querySelector('i').style.width = Math.round(i / n * 100) + '%'; pg.querySelector('small').textContent = `正在翻 ${name} 的聊天（${i}/${n}）`; });
        R = r; try { localStorage.setItem(cacheKey(year), JSON.stringify(r)); } catch (e) { /* ignore */ }
        idx = 0; showReport();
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
    if (!r.msgs) { s.push(`<div class="nd-sl"><div class="nd-k">${r.year}</div><h3>这一年还没有聊天记录</h3><p class="nd-p">换个年份试试，或者先去和角色说说话。</p></div>`); return s; }
    s.push(`<div class="nd-sl nd-cover"><div class="nd-k">${r.year} · 年度报告</div><div class="nd-huge">${r.year}</div><p class="nd-p">这一年，你在酒馆里留下了很多句话。<br>往左滑，一页一页看。</p></div>`);
    if (r.first) s.push(`<div class="nd-sl"><div class="nd-k">初遇</div><h3>${fmtD(r.first.t)}</h3><p class="nd-p">那天你第一次打开酒馆，<br>先找的是 <b>${esc(r.first.name)}</b>。</p>${av(r.first.avatar, 'nd-av-l')}<div class="nd-q">你说的第一句是<br>${say(r.first.text)}</div></div>`);
    const books = (r.words / 150000);
    s.push(`<div class="nd-sl"><div class="nd-k">这一年</div><div class="nd-grid">
        <div><b>${fmtN(r.activeDays)}</b><small>天在聊天</small></div><div><b>${fmtN(r.msgs)}</b><small>条消息</small></div>
        <div><b>${fmtN(r.words)}</b><small>个字</small></div><div><b>${fmtN(r.charCount)}</b><small>位角色</small></div></div>
        <p class="nd-p">加起来差不多是 <b>${books >= 1 ? books.toFixed(1) + ' 本' : Math.max(1, Math.round(books * 10)) + '/10 本'}</b> 长篇小说。</p></div>`);
    const top = r.list.slice(0, 5), mx = top[0] ? top[0].n : 1;
    s.push(`<div class="nd-sl"><div class="nd-k">年度角色</div><h3>${esc(top[0].name)}</h3><p class="nd-p">陪了你 ${top[0].days} 天，一起说了 ${fmtN(top[0].n)} 句。</p>
        <div class="nd-rank">${top.map((p, i) => `<div class="nd-rr"><em>${i + 1}</em>${av(p.avatar)}<span><b>${esc(p.name)}</b><i style="width:${Math.max(6, Math.round(p.n / mx * 100))}%"></i></span><small>${fmtN(p.n)}</small></div>`).join('')}</div></div>`);
    if (r.late) s.push(`<div class="nd-sl"><div class="nd-k">最晚的一次</div><div class="nd-huge nd-mono">${fmtT(r.late.t)}</div><p class="nd-p">${fmtD(r.late.t)}，夜已经很深了，<br>你还在和 <b>${esc(r.late.name)}</b> 说话。</p><div class="nd-q">${say(r.late.text)}</div><p class="nd-s">你最常在「${r.topPart}」来酒馆。</p></div>`);
    if (r.busiest) s.push(`<div class="nd-sl"><div class="nd-k">最上头的一天</div><h3>${fmtD(new Date(r.busiest[0].replace(/-/g, '/')).getTime())}</h3><p class="nd-p">这一天你们说了 <b>${fmtN(r.busiest[1])}</b> 条，<br>大多是和 <b>${esc(r.busyChar)}</b>。</p><p class="nd-s">那天发生了什么，你应该还记得。</p></div>`);
    s.push(`<div class="nd-sl"><div class="nd-k">一年的格子</div><p class="nd-p">每一格是一天，颜色越深，那天聊得越多。</p>${heat(r)}</div>`);
    if (r.uw.length || r.cw.length) s.push(`<div class="nd-sl"><div class="nd-k">年度关键词</div>
        ${r.uw.length ? `<p class="nd-s">你最常说</p><div class="nd-tags">${r.uw.map(w => `<span>${esc(w[0])}</span>`).join('')}</div>` : ''}
        ${r.cw.length ? `<p class="nd-s">角色们最常说</p><div class="nd-tags nd-tags2">${r.cw.map(w => `<span>${esc(w[0])}</span>`).join('')}</div>` : ''}</div>`);
    const ln = S.lines[r.year];
    s.push(`<div class="nd-sl"><div class="nd-k">年度一句</div>${ln ? `<div class="nd-q nd-q-l">${say(ln.text)}</div><p class="nd-s">—— ${esc(ln.name)}</p>` : `<p class="nd-p">让 AI 从和 ${esc(top[0].name)} 的聊天里，挑一句最戳人的话。</p>`}<button type="button" class="nd-btn nd-sm" data-a="line">${ln ? '换一句' : '挑一句'}</button></div>`);
    s.push(`<div class="nd-sl"><div class="nd-k">新朋友与老朋友</div><h3>今年认识了 ${r.newChars} 位</h3>${r.newNames.length ? `<p class="nd-p">${r.newNames.map(n => `<b>${esc(n)}</b>`).join('、')}${r.newChars > 3 ? ' 等' : ''}</p>` : ''}
        ${r.missed ? `<div class="nd-miss">${av(r.missed.avatar)}<div><b>${esc(r.missed.name)}</b><small>上次聊天是 ${fmtD(r.missed.last)}</small><p>好久不见，TA 可能还在等你。</p></div></div>` : ''}</div>`);
    s.push(`<div class="nd-sl nd-lab"><div class="nd-k">年度称号</div><div class="nd-badge">${esc(L[0])}</div><p class="nd-p">${esc(L[1])}</p></div>`);
    const lt = S.letters[r.year];
    s.push(`<div class="nd-sl"><div class="nd-k">年终信</div>${lt ? `<div class="nd-letter"><div class="nd-lh">${av(lt.avatar)}<b>${esc(lt.name)} 写给你</b></div><div class="nd-lb">${esc(lt.text).replace(/\n/g, '<br>')}</div></div>` : `<p class="nd-p">让 ${esc(top[0].name)} 回头看看这一年，给你写一封信。</p>`}
        <div class="nd-row"><select id="nd-lc">${top.map(p => `<option value="${esc(p.avatar)}">${esc(p.name)}</option>`).join('')}</select><button type="button" class="nd-btn nd-sm" data-a="letter">${lt ? '重写' : '写信'}</button></div></div>`);
    const caps = (S.capsules || []).filter(c => c.year === r.year);
    s.push(`<div class="nd-sl"><div class="nd-k">时间胶囊</div><p class="nd-p">写一句话给角色，封起来，<br>明年的今天才能打开。</p>
        <div class="nd-row"><select id="nd-cc">${top.map(p => `<option value="${esc(p.avatar)}">${esc(p.name)}</option>`).join('')}</select></div>
        <textarea id="nd-ct" rows="3" placeholder="想对 TA 说……"></textarea><button type="button" class="nd-btn nd-sm" data-a="cap">封存</button>
        ${caps.length ? `<div class="nd-caps">${caps.map(c => `<div class="nd-cap">${av(c.avatar)}<span><b>给 ${esc(c.name)}</b><small>${Date.now() >= c.open ? esc(c.text) : '封存中 · ' + new Date(c.open).toLocaleDateString('zh-CN') + ' 打开'}</small></span></div>`).join('')}</div>` : ''}</div>`);
    s.push(`<div class="nd-sl nd-end"><div class="nd-k">${r.year} · 完</div><h3>谢谢你来</h3><p class="nd-p">明年也一起吧。</p>
        <button type="button" class="nd-btn" data-a="img">${IC.down}<span>保存成图片</span></button><button type="button" class="nd-btn nd-ghost" data-a="again">重新统计</button></div>`);
    return s;
}
function heat(r) {
    const y = r.year, d0 = new Date(y, 0, 1), days = (new Date(y + 1, 0, 1) - d0) / 864e5;
    const vals = Object.values(r.days); const mx = Math.max(1, ...vals);
    let h = '<div class="nd-heat">'; for (let i = 0; i < d0.getDay(); i++) h += '<i class="nd-h0 nd-hx"></i>';
    for (let i = 0; i < days; i++) { const d = new Date(y, 0, 1 + i); const v = r.days[dayKey(d)] || 0; const lv = v ? Math.min(4, 1 + Math.floor(v / mx * 4)) : 0; h += `<i class="nd-h${lv}" title="${dayKey(d)} · ${v}"></i>`; }
    return h + '</div><div class="nd-hl"><span>少</span><i class="nd-h0"></i><i class="nd-h1"></i><i class="nd-h2"></i><i class="nd-h3"></i><i class="nd-h4"></i><span>多</span></div>';
}
function showReport() {
    if (!R) return showStart();
    slides = buildSlides(R); idx = Math.min(idx, slides.length - 1);
    setBody(`<div class="nd-track">${slides.map((h, i) => `<section class="nd-page" data-i="${i}">${h}</section>`).join('')}</div>
        <button type="button" class="nd-nav nd-prev" data-a="prev">${IC.back}</button><button type="button" class="nd-nav nd-next" data-a="next">${IC.back}</button>`, 'r');
    ov.querySelector('#nd-sub').textContent = `${R.year} · 往左滑翻页`;
    go(idx);
}
function go(i) {
    i = Math.max(0, Math.min(slides.length - 1, i)); idx = i;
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
        const prompt = `你是${p.name}。${c ? '人设：' + stripText(c.description || c.data?.description || '').slice(0, 1200) : ''}\n今年你和${user}一共聊了${p.n}句，相处了${p.days}天，第一次是${fmtD(p.first)}。下面是你们今年最近的一些对话片段：\n${lines.join('\n')}\n\n请以${p.name}的口吻、用第一人称，写一封给${user}的年终信，回顾这一年，200到350字，只输出信的正文，不要标题和解释。`;
        const text = await ai(prompt); if (!text) throw new Error('没有返回内容');
        S.letters[R.year] = { avatar: a, name: p.name, text: stripText(text.replace(/\n/g, '§')).replace(/§/g, '\n') }; save(); showReport();
    } catch (e) { toast('写信失败：' + e.message); btn.disabled = false; btn.textContent = '写信'; }
}
async function doLine(btn) {
    const p = R.list[0]; btn.disabled = true; btn.textContent = '挑选中…';
    try {
        const lines = await sampleLines(p.avatar, p.name, R.year, 60);
        const text = await ai(`下面是一段角色扮演聊天的片段。请从中挑出一句最打动人、最适合放进年度报告的话，原样输出这一句（可以是任一方说的），不要加引号、说明或说话人。\n\n${lines.join('\n')}`);
        if (!text) throw new Error('没有返回内容');
        S.lines[R.year] = { name: p.name, text: stripText(text).replace(/^[「“"]|[」”"]$/g, '').slice(0, 120) }; save(); showReport();
    } catch (e) { toast('失败：' + e.message); btn.disabled = false; btn.textContent = '挑一句'; }
}
function doCap() {
    const a = ov.querySelector('#nd-cc').value, t = ov.querySelector('#nd-ct').value.trim(); if (!t) { toast('先写一句话'); return; }
    const p = R.list.find(x => x.avatar === a); const d = new Date(); d.setFullYear(d.getFullYear() + 1);
    S.capsules.push({ year: R.year, avatar: a, name: p ? p.name : '', text: t, open: d.getTime(), at: Date.now() }); save(); showReport(); toast('已封存，明年今天见');
}

// 长图导出
function loadImg(src) { return new Promise(res => { const i = new Image(); i.onload = () => res(i); i.onerror = () => res(null); i.src = src; }); }
async function doImg() {
    const r = R, L = label(r), W = 1080, sc = 1;
    const top = r.list.slice(0, 5); const imgs = await Promise.all(top.map(p => loadImg(avUrl(p.avatar))));
    const H = 1900; const cv = D.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d');
    const F = '"PingFang SC","Noto Sans SC","Microsoft YaHei",sans-serif';
    g.fillStyle = '#f5f6f8'; g.fillRect(0, 0, W, H);
    const card = (x, y, w, h) => { g.fillStyle = '#fff'; g.beginPath(); g.roundRect ? g.roundRect(x, y, w, h, 36) : g.rect(x, y, w, h); g.fill(); };
    g.fillStyle = '#8a8f98'; g.font = `500 34px ${F}`; g.fillText('酒馆年度报告', 80, 130);
    g.fillStyle = '#1d1f23'; g.font = `800 180px ${F}`; g.fillText(String(r.year), 72, 310);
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
        const u = URL.createObjectURL(b); const a = D.createElement('a'); a.href = u; a.download = `酒馆年度-${r.year}.png`; D.body.appendChild(a); a.click(); a.remove();
        const pv = el(`<div class="nd-pv"><img src="${u}"><small>没自动下载的话，长按图片保存</small><button type="button" class="nd-btn nd-sm" data-a="pvx">关闭</button></div>`); ov.querySelector('.nd-sheet').appendChild(pv);
    }, 'image/png');
}

// 设置页
async function showSet() {
    let all = []; try { all = await post('/api/characters/all', {}); } catch (e) { all = []; }
    const a = S.api;
    setBody(`<div class="nd-set">
        <button type="button" class="nd-backb" data-a="back">${IC.back}<span>返回</span></button>
        <div class="nd-grp"><div class="nd-gt">显示</div>
            <label class="nd-sw"><span>悬浮球<small>屏幕边上的小圆球，点一下打开</small></span><input type="checkbox" data-s="fab" ${S.fab ? 'checked' : ''}><i></i></label>
            <label class="nd-sw"><span>隐私模式<small>报告里不显示聊天原文</small></span><input type="checkbox" data-s="privacy" ${S.privacy ? 'checked' : ''}><i></i></label></div>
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
    ov.querySelectorAll('[data-s]').forEach(x => x.addEventListener('change', () => { S[x.dataset.s] = x.checked; save(); if (x.dataset.s === 'fab') fab(); }));
    ov.querySelectorAll('[data-ex]').forEach(x => x.addEventListener('change', () => { const v = x.dataset.ex; S.exclude = S.exclude.filter(k => k !== v); if (x.checked) S.exclude.push(v); save(); }));
}

async function onClick(e) {
    const t = e.target;
    if (t === ov) { close(); return; }
    const ap = t.closest('[data-api]'); if (ap) { S.api.mode = ap.dataset.api; save(); ov.querySelectorAll('[data-api]').forEach(b => b.classList.toggle('on', b === ap)); ov.querySelector('.nd-cus').hidden = S.api.mode !== 'custom'; return; }
    const b = t.closest('[data-a]'); if (!b) return;
    const k = b.dataset.a;
    if (k === 'close') close();
    else if (k === 'set') showSet();
    else if (k === 'back') { ov.querySelector('#nd-sub').textContent = '你和角色们的一年'; R ? showReport() : showStart(); }
    else if (k === 'run') run(+ov.querySelector('#nd-year').value);
    else if (k === 'cached') { const y = +ov.querySelector('#nd-year').value; try { R = JSON.parse(localStorage.getItem(cacheKey(y)) || localStorage.getItem(cacheKey(new Date().getFullYear()))); } catch (er) { R = null; } idx = 0; showReport(); }
    else if (k === 'again') { R = null; idx = 0; showStart(); }
    else if (k === 'prev') go(idx - 1);
    else if (k === 'next') go(idx + 1);
    else if (k === 'letter') doLetter(b);
    else if (k === 'line') doLine(b);
    else if (k === 'cap') doCap();
    else if (k === 'img') doImg();
    else if (k === 'pvx') b.closest('.nd-pv').remove();
    else if (k === 'clear') { Object.keys(localStorage).filter(x => x.startsWith('nd-cache-')).forEach(x => localStorage.removeItem(x)); S.letters = {}; S.lines = {}; save(); R = null; toast('已清除'); }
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
