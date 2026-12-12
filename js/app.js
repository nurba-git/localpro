/* LocalPro — client app: hash router, filters, slot booking, SMS sign-in, bookings. No build step. */
{
const $ = s => document.querySelector(s);
const app = $('#app');

/* ---------- storage (may be unavailable: fall back to memory) ---------- */
const store = {
  get(k, d) { try { const v = localStorage.getItem('lp:' + k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem('lp:' + k, JSON.stringify(v)); } catch (e) {} }
};

const FILTERS0 = { q: '', cat: '', max: 30000, rating: 0, today: false, district: '', sort: 'rec' };
const st = {
  lang: store.get('lang', 'ru'),
  favs: store.get('favs', []),
  auth: store.get('auth', { phone: '', in: false, tries: 0, lock: 0 }),
  bookings: store.get('bookings', []),
  f: { ...FILTERS0 },
  draft: null,
  si: { stage: 'phone', phone: '', err: '' },
  tab: 'upcoming',
  route: '',
  me: store.get('me', '')
};
if (!I18N[st.lang]) st.lang = 'ru';
const save = () => { store.set('favs', st.favs); store.set('auth', st.auth); store.set('bookings', st.bookings); };

/* ---------- helpers ---------- */
const t = (k, ...a) => { const v = I18N[st.lang][k] ?? I18N.ru[k] ?? k; return typeof v === 'function' ? v(...a) : v; };
const L = o => o[st.lang] || o.ru;
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const ic = (n, cls = '') => `<svg aria-hidden="true"${cls ? ` class="${cls}"` : ''}><use href="#i-${n}"/></svg>`;
const money = n => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ' ') + ' ₸';
const pad = n => String(n).padStart(2, '0');
const dkey = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const day = i => { const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() + i); return d; };
const parseDay = k => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); };
const at = (dk, tm) => { const d = parseDay(dk); const [h, m] = tm.split(':').map(Number); d.setHours(h, m); return d; };
const dayLabel = dk => {
  const d = parseDay(dk), i = Math.round((d - day(0)) / 864e5);
  const base = `${t('days')[d.getDay()]}, ${d.getDate()} ${t('months')[d.getMonth()]}`;
  return i === 0 ? `${t('today')}, ${base}` : i === 1 ? `${t('tomorrow')}, ${base}` : base;
};
const spec = id => SPECS.find(s => s.id === id);
const minPrice = s => Math.min(...s.services.map(x => x.price));
const initials = s => L(s.name).split(' ').map(w => w[0]).join('').slice(0, 2);
const hash = s => { let h = 7; for (const c of s) h = (h * 31 + c.charCodeAt(0)) | 0; return Math.abs(h); };
const AV = [['#CCFBF1', '#115E59'], ['#FEF3C7', '#92400E'], ['#DBEAFE', '#1E40AF'], ['#FCE7F3', '#9D174D'], ['#EDE9FE', '#5B21B6'], ['#DCFCE7', '#166534']];
const avs = s => { const [bg, fg] = AV[hash(s.id) % AV.length]; return `style="background:${bg};color:${fg}"`; };
const CATC = ['#0F766E', '#B45309', '#1D4ED8', '#7C3AED', '#BE185D', '#15803D', '#0E7490', '#9A3412'];
const when = n => `${t(n.i ? 'tomorrowC' : 'todayC')}, ${n.tm}`;
const stars = n => `<span class="stars" aria-label="${n}/5">${Array.from({ length: n }, () => ic('star')).join('')}</span>`;

/* free slots: demo occupancy is deterministic; past times today and the client's own bookings are taken */
function slotFree(s, dk, tm) {
  if (hash(s.id + dk + tm) % 10 < 3) return false;
  if (at(dk, tm) - Date.now() < 60 * 60 * 1000) return false;
  return !st.bookings.some(b => b.spec === s.id && b.date === dk && b.time === tm && b.status !== 'cancelled');
}
function nextSlot(s, maxDay = 1) {
  for (let i = 0; i <= maxDay; i++) {
    const dk = dkey(day(i)), tm = s.hours.find(h => slotFree(s, dk, h));
    if (tm) return { i, dk, tm };
  }
  return null;
}

/* ---------- toast & dialogs ---------- */
let toastT;
function toast(msg) {
  const el = $('#toast'); el.textContent = msg; el.classList.add('on');
  clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('on'), 2600);
}
function confirmDlg(title, text, yes, no) {
  const d = $('#dlg');
  $('#dlg-title').textContent = title; $('#dlg-text').textContent = text;
  $('#dlg-yes').textContent = yes; $('#dlg-no').textContent = no;
  return new Promise(res => {
    d.onclose = () => res(d.returnValue === 'ok');
    d.returnValue = ''; d.showModal(); $('#dlg-no').focus();
  });
}
let sheetRender = null;
function openSheet(title, render) {
  sheetRender = render;
  $('#sheet-title').textContent = title;
  $('#sheet-x').setAttribute('aria-label', t('back'));
  $('#sheet-body').innerHTML = render();
  const s = $('#sheet'); if (!s.open) s.showModal();
}
const closeSheet = () => { const s = $('#sheet'); if (s.open) s.close(); sheetRender = null; };
$('#sheet').addEventListener('click', e => { if (e.target.id === 'sheet') closeSheet(); });

/* ---------- navigation chrome ---------- */
const NAV = [['home', 'home'], ['search', 'search'], ['bookings', 'list'], ['favorites', 'heart'], ['profile', 'user']];
function renderChrome(section) {
  const html = NAV.map(([id, icon]) => {
    const cur = id === section ? ' aria-current="page"' : '';
    const n = id === 'favorites' && st.favs.length ? `<span class="count" aria-hidden="true">${st.favs.length}</span>` : '';
    return `<a href="#${id}"${cur}><span class="ico">${ic(icon)}</span><span class="lbl">${t('nav/' + id)}</span>${n}</a>`;
  }).join('');
  $('#bottom-nav').innerHTML = html;
  $('#top-nav').innerHTML = html;
  $('#lang-label').textContent = t('language') + ':';
  $('#lang-cur').textContent = LANGS[st.lang];
  document.querySelectorAll('[data-lang]').forEach(b => b.setAttribute('aria-checked', String(b.dataset.lang === st.lang)));
  document.querySelector('[data-skip]').textContent = t('skip');
}

/* ---------- views ---------- */
function card(s) {
  const fav = st.favs.includes(s.id), n = nextSlot(s, 1);
  return `<article class="card sp">
    <button class="icon-btn fav" data-fav="${s.id}" aria-pressed="${fav}" aria-label="${esc(t(fav ? 'removeFav' : 'addFav'))}: ${esc(L(s.name))}">${ic('heart')}</button>
    <div class="sp-top">
      <div class="av" aria-hidden="true" ${avs(s)}>${esc(initials(s))}<span class="vf">${ic('shield')}</span></div>
      <div>
        <a class="sp-name" href="#pro-${s.id}">${esc(L(s.name))}</a>
        <div class="small muted">${t('cat/' + s.cat)} · ${esc(L(DISTRICTS[s.district]))}</div>
        <div class="rating">${ic('star')}${s.rating.toFixed(1)} <span class="n">(${t('reviews', s.reviews)})</span></div>
      </div>
    </div>
    <div class="meta">
      <span class="badge ok">${ic('shield')}${t('verified')}</span>
      <span>${ic('pin')}${s.km} ${t('km')}</span>
      <span>${ic('clock')}${t('replies', s.reply)}</span>
    </div>
    <div class="sp-foot">
      <div class="price"><small>${t('from')}</small>${money(minPrice(s))}</div>
      ${n ? `<span class="next" title="${esc(t('nextFree'))}">${ic('cal')}${when(n)}</span>` : ''}
    </div>
  </article>`;
}

function empty(icon, title, text, action = '') {
  return `<div class="empty"><div class="ei">${ic(icon)}</div><h2>${title}</h2><p>${text}</p>${action}</div>`;
}

function viewHome() {
  const top = [...SPECS].sort((a, b) => b.rating - a.rating || b.reviews - a.reviews).slice(0, 4);
  const lead = top[0], n = nextSlot(lead, 1);
  return {
    title: 'LocalPro',
    html: `
    <section class="hero">
      <div class="hero-in">
        <div class="stack">
          <h1 tabindex="-1">${t('heroTitle')}</h1>
          <p>${t('heroText')}</p>
          <form class="search" role="search" data-form="home-search">
            ${ic('search')}
            <label class="sr" for="hq">${t('searchBtn')}</label>
            <input id="hq" name="q" type="search" placeholder="${esc(t('searchPh'))}" autocomplete="off">
            <button class="btn" type="submit">${t('searchBtn')}</button>
          </form>
          <div class="pop"><span>${t('popular')}</span>${['plumbing', 'cleaning', 'electrical', 'beauty'].map(c => `<button type="button" data-cat="${c}">${t('cat/' + c)}</button>`).join('')}</div>
          <dl class="stats-hero">
            <div><dt>${SPECS.length}</dt><dd>${t('statPros')}</dd></div>
            <div><dt>${ic('star')}${(SPECS.reduce((a, s) => a + s.rating, 0) / SPECS.length).toFixed(1)}</dt><dd>${t('statRating')}</dd></div>
            <div><dt>${Math.round(SPECS.reduce((a, s) => a + s.reply, 0) / SPECS.length)} ${t('min')}</dt><dd>${t('statReply')}</dd></div>
          </dl>
        </div>
        <div class="hero-art" aria-hidden="true">
          <div class="card sp" style="max-width:420px;margin-left:auto;box-shadow:var(--sh-modal)">
            <div class="sp-top" style="padding-right:0">
              <div class="av l" ${avs(lead)}>${esc(initials(lead))}<span class="vf">${ic('shield')}</span></div>
              <div><div class="sp-name" style="font-size:18px">${esc(L(lead.name))}</div>
              <div class="small muted">${t('cat/' + lead.cat)} · ${esc(L(DISTRICTS[lead.district]))}</div>
              <div class="rating">${ic('star')}${lead.rating.toFixed(1)} <span class="n">(${t('reviews', lead.reviews)})</span></div></div>
            </div>
            ${lead.services.slice(0, 3).map(x => `<div class="svc"><span>${esc(L(x.name))}</span><b>${money(x.price)}</b></div>`).join('')}
            <div class="slots">${lead.hours.slice(0, 6).map((h, i) => `<span class="slot" style="display:grid;place-items:center;${i === 2 ? 'background:var(--teal);color:#fff;border-color:var(--teal)' : ''}">${h}</span>`).join('')}</div>
            ${n ? `<span class="next">${ic('cal')}${t('nextFree')}: ${when(n)}</span>` : ''}
          </div>
        </div>
      </div>
    </section>
    <div class="wrap">
      <section class="sec" aria-labelledby="h-cats">
        <div class="sec-h"><h2 id="h-cats">${t('categories')}</h2></div>
        <div class="cats">${CATS.map((c, i) => `<a class="cat" href="#search-${c.id}" style="--c:${CATC[i]}"><span class="ci">${ic(c.icon)}</span><span class="cn">${t('cat/' + c.id)}</span><span class="cc">${t('results', SPECS.filter(s => s.cat === c.id).length)}</span></a>`).join('')}</div>
      </section>
      <section class="sec" aria-labelledby="h-top">
        <div class="sec-h"><h2 id="h-top">${t('topRated')}</h2><a href="#search">${t('seeAll')}</a></div>
        <div class="scroller">${top.map(card).join('')}</div>
      </section>
      <section class="sec" aria-labelledby="h-how">
        <div class="sec-h"><h2 id="h-how">${t('how')}</h2></div>
        <div class="steps3">${[1, 2, 3].map(i => `<div class="card"><span class="num">${i}</span><div><h3 style="font-size:17px;line-height:24px">${t(`how${i}t`)}</h3><p class="muted small">${t('how' + i)}</p></div></div>`).join('')}</div>
      </section>
    </div>
    ${footer()}`
  };
}
const footer = () => `<footer class="foot"><div class="wrap">
  <div class="foot-brand"><span class="logo-mark">${ic('pin')}</span><div><b>LocalPro</b><p>${t('footCity')}</p></div></div>
  <nav class="foot-links" aria-label="LocalPro">${CATS.slice(0, 4).map(c => `<a href="#search-${c.id}">${t('cat/' + c.id)}</a>`).join('')}<a href="#master">${t('forPros')}</a></nav>
  <p class="foot-note">© 2026 LocalPro · ${t('footNote')}</p></div></footer>`;

/* search */
function results() {
  const f = st.f, q = f.q.trim().toLowerCase();
  const hay = s => [s.name.ru, s.name.kk, s.name.en, ...['ru', 'kk', 'en'].map(l => I18N[l]['cat/' + s.cat]), ...s.services.flatMap(x => [x.name.ru, x.name.kk, x.name.en])].join(' ').toLowerCase();
  const r = SPECS.filter(s => (!f.cat || s.cat === f.cat) && minPrice(s) <= f.max && s.rating >= f.rating &&
    (!f.district || s.district === f.district) && (!f.today || nextSlot(s, 0)) && (!q || hay(s).includes(q)));
  const by = { rating: (a, b) => b.rating - a.rating, price: (a, b) => minPrice(a) - minPrice(b), near: (a, b) => a.km - b.km,
    rec: (a, b) => (b.rating * 20 - b.km * 2 + Math.log(b.reviews)) - (a.rating * 20 - a.km * 2 + Math.log(a.reviews)) };
  return r.sort(by[f.sort]);
}
function filtersHTML(p) {
  const f = st.f;
  return `<div class="filters">
    <fieldset><legend>${t('maxPrice')}: <output id="${p}-maxo">${money(f.max)}</output></legend>
      <label class="sr" for="${p}-max">${t('maxPrice')}</label>
      <input id="${p}-max" type="range" min="3000" max="30000" step="500" value="${f.max}" data-f="max" style="accent-color:var(--teal);min-height:44px">
    </fieldset>
    <fieldset><legend>${t('rating')}</legend>
      <div class="chips wrapr" role="radiogroup" aria-label="${t('rating')}">
        ${[[0, t('any')], [4.5, '4.5+'], [4.8, '4.8+']].map(([v, l]) => `<button type="button" class="chip" role="radio" aria-checked="${f.rating === v}" data-f="rating" data-v="${v}">${v ? ic('star') : ''}${l}</button>`).join('')}
      </div>
    </fieldset>
    <fieldset><legend><label for="${p}-dist">${t('district')}</label></legend>
      <div class="input"><select id="${p}-dist" data-f="district"><option value="">${t('all')}</option>
        ${Object.keys(DISTRICTS).map(k => `<option value="${k}"${f.district === k ? ' selected' : ''}>${esc(L(DISTRICTS[k]))}</option>`).join('')}
      </select></div>
    </fieldset>
    <label class="switch"><span>${t('todayOnly')}</span><input type="checkbox" role="switch" data-f="today"${f.today ? ' checked' : ''}></label>
    <button type="button" class="btn sec" data-act="reset">${t('reset')}</button>
  </div>`;
}
function viewSearch(cat) {
  if (cat !== undefined) st.f.cat = cat;
  const f = st.f, title = f.cat ? t('cat/' + f.cat) : t('nav/search');
  return {
    title,
    html: `<div class="wrap">
      <div class="ph"><h1 tabindex="-1">${title}</h1></div>
      <form class="search" role="search" data-form="search">
        ${ic('search')}
        <label class="sr" for="sq">${t('searchBtn')}</label>
        <input id="sq" type="search" value="${esc(f.q)}" placeholder="${esc(t('searchPh'))}" data-f="q" autocomplete="off">
      </form>
      <div class="chips" style="margin-top:12px" role="group" aria-label="${t('category')}">
        <button type="button" class="chip" aria-pressed="${!f.cat}" data-f="cat" data-v="">${t('all')}</button>
        ${CATS.map(c => `<button type="button" class="chip" aria-pressed="${f.cat === c.id}" data-f="cat" data-v="${c.id}">${ic(c.icon)}${t('cat/' + c.id)}</button>`).join('')}
      </div>
      <div class="res-bar">
        <p id="count" role="status" style="font-weight:600"></p>
        <div style="display:flex;gap:8px;align-items:center">
          <button type="button" class="tool filter-btn" data-act="filters">${ic('filter')}${t('filters')}<span class="tool-n" id="fcount" hidden></span></button>
          <div class="sort tool"><span aria-hidden="true">${t('sort')}</span>
            <select data-f="sort" aria-label="${t('sort')}">${['rec', 'rating', 'price', 'near'].map(k => `<option value="${k}"${f.sort === k ? ' selected' : ''}>${t('sort/' + k)}</option>`).join('')}</select>
          </div>
        </div>
      </div>
      <div class="layout">
        <aside class="side" aria-label="${t('filters')}"><div class="card"><h2 style="font-size:18px;margin-bottom:16px">${t('filters')}</h2>${filtersHTML('d')}</div></aside>
        <div id="res" class="grid two"></div>
      </div>
    </div>`,
    after: renderResults
  };
}
function renderResults() {
  const res = $('#res'); if (!res) return;
  const list = results();
  res.innerHTML = list.length ? list.map(card).join('') : `<div style="grid-column:1/-1">${empty('search', t('emptyT'), t('emptyP'), `<button class="btn sec" data-act="reset">${t('reset')}</button>`)}</div>`;
  $('#count').textContent = t('results', list.length);
  const fc = $('#fcount'), nf = [st.f.max < FILTERS0.max, st.f.rating > 0, !!st.f.district, st.f.today].filter(Boolean).length;
  if (fc) { fc.hidden = !nf; fc.textContent = nf; }
  const sb = $('#sheet-show'); if (sb) sb.textContent = t('show', list.length);
}
function syncFilterControls() {
  document.querySelectorAll('[data-f="rating"]').forEach(b => b.setAttribute('aria-checked', String(Number(b.dataset.v) === st.f.rating)));
  document.querySelectorAll('[data-f="cat"]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.v === st.f.cat)));
  document.querySelectorAll('output[id$="-maxo"]').forEach(o => { o.textContent = money(st.f.max); });
  document.querySelectorAll('input[data-f="max"]').forEach(i => { i.value = st.f.max; });
  document.querySelectorAll('select[data-f="district"]').forEach(s => { s.value = st.f.district; ddSync(s); });
  document.querySelectorAll('input[data-f="today"]').forEach(i => { i.checked = st.f.today; });
}

/* profile */
function viewPro(id) {
  const s = spec(id); if (!s) return viewMissing();
  const fav = st.favs.includes(s.id), n = nextSlot(s, 6);
  const revs = [0, 1, 2].map(i => REVIEWS[(hash(s.id) + i) % REVIEWS.length]);
  const bookBtn = `<a class="btn" href="#book-${s.id}">${t('book')}</a>`;
  return {
    title: L(s.name),
    html: `<div class="wrap">
      <nav class="crumbs" aria-label="breadcrumbs"><a href="#search-${s.cat}">${t('cat/' + s.cat)}</a> / <span aria-current="page">${esc(L(s.name))}</span></nav>
      <div class="pf">
        <div>
          <div class="pf-head card">
            <div class="av l" aria-hidden="true" ${avs(s)}>${esc(initials(s))}<span class="vf">${ic('shield')}</span></div>
            <div style="flex:1">
              <h1 tabindex="-1">${esc(L(s.name))}</h1>
              <div class="muted">${t('cat/' + s.cat)} · ${esc(L(DISTRICTS[s.district]))} · ${s.km} ${t('km')}</div>
              <div class="meta" style="margin-top:6px">
                <span class="rating">${ic('star')}${s.rating.toFixed(1)} <span class="n">(${t('reviews', s.reviews)})</span></span>
                <span class="badge ok">${ic('shield')}${t('verified')}</span>
                <span>${ic('clock')}${t('replies', s.reply)}</span>
              </div>
            </div>
            <button class="icon-btn pf-fav" data-fav="${s.id}" aria-pressed="${fav}" aria-label="${esc(t(fav ? 'removeFav' : 'addFav'))}" style="${fav ? 'color:var(--red)' : ''}">${ic('heart')}</button>
          </div>
          <div class="stats"><div><b>${s.years}</b><span>${t('years')}</span></div><div><b>${s.jobs}</b><span>${t('jobs')}</span></div><div><b>${s.onTime}%</b><span>${t('onTime')}</span></div></div>
          <section class="sec" aria-labelledby="h-svc"><h2 id="h-svc" style="font-size:20px;margin-bottom:8px">${t('services')}</h2>
            <div class="card" style="padding:0 16px">
              ${s.services.map(x => `<div class="svc"><span>${esc(L(x.name))}</span><b>${money(x.price)}</b></div>`).join('')}
              <div class="svc"><span class="muted">${t('callout')}</span><span class="muted">${s.callout ? money(s.callout) : t('free')}</span></div>
            </div>
          </section>
          <section aria-labelledby="h-about"><h2 id="h-about" style="font-size:20px;margin-bottom:8px">${t('about')}</h2><p>${esc(L(s.about))}</p></section>
          <section class="sec" aria-labelledby="h-rev"><h2 id="h-rev" style="font-size:20px;margin-bottom:8px">${t('reviewsT')} · ${s.rating.toFixed(1)}</h2>
            <div class="grid">${revs.map(r => `<article class="card rv"><div class="rv-h"><span class="av" aria-hidden="true">${esc(L(r.a)[0])}</span><div><b>${esc(L(r.a))}</b><div>${stars(r.s)}</div></div></div><p>${esc(L(r.t))}</p></article>`).join('')}</div>
          </section>
          <div class="bar"><div><div class="cap muted">${t('from')}</div><div class="price">${money(minPrice(s))}</div></div>${bookBtn}</div>
        </div>
        <aside class="card book-panel" aria-label="${t('book')}">
          <div><span class="muted small">${t('from')}</span><div class="price" style="font-size:28px;line-height:36px">${money(minPrice(s))}</div></div>
          ${n ? `<span class="next" style="align-self:flex-start">${ic('cal')}${t('nextFree')}: ${dayLabel(n.dk)}, ${n.tm}</span>` : ''}
          <a class="btn block" href="#book-${s.id}">${t('book')}</a>
          <div class="alert info">${ic('info')}<span>${t('cancelRule')}</span></div>
          <p class="small muted">${t('payNote')}</p>
        </aside>
      </div>
    </div>`
  };
}

/* booking */
const STEPS = ['service', 'time', 'address', 'confirm'];
function viewBook(id) {
  const s = spec(id); if (!s) return viewMissing();
  if (!st.draft || st.draft.spec !== id) {
    const n = nextSlot(s, 6);
    st.draft = { spec: id, step: 1, svc: s.services[0].id, date: n ? n.dk : dkey(day(0)), time: '', addr: '', note: '', err: '', auth: false, resched: null };
  }
  const d = st.draft;
  if (d.auth) return viewSignIn('book');
  const stepper = `<ol class="stepper">${STEPS.map((k, i) => {
    const c = i + 1 < d.step ? 'done' : i + 1 === d.step ? 'cur' : '';
    return `<li class="${c}"${c === 'cur' ? ' aria-current="step"' : ''}><span class="dot">${c === 'done' ? ic('check') : i + 1}</span>${t('step/' + k)}</li>`;
  }).join('')}</ol>`;
  const svc = s.services.find(x => x.id === d.svc);
  let body = '', action = '';
  if (d.step === 1) {
    body = `<fieldset style="border:0;padding:0;margin:0"><legend class="sr">${t('pickService')}</legend><h2 style="font-size:20px;margin-bottom:12px" aria-hidden="true">${t('pickService')}</h2>
      <div class="grid" style="gap:8px">${s.services.map(x => `<label class="radio-card"><input type="radio" name="svc" value="${x.id}" data-d="svc"${x.id === d.svc ? ' checked' : ''}><span class="nm">${esc(L(x.name))}</span><b>${money(x.price)}</b></label>`).join('')}</div></fieldset>`;
    action = `<button class="btn block" data-act="step" data-v="2">${t('next')}</button>`;
  } else if (d.step === 2) {
    const days = Array.from({ length: 7 }, (_, i) => dkey(day(i)));
    const free = s.hours.filter(h => slotFree(s, d.date, h));
    body = `<h2 style="font-size:20px;margin-bottom:12px">${t('pickDate')}</h2>
      <div class="chips" role="radiogroup" aria-label="${t('pickDate')}">${days.map(k => { const dd = parseDay(k); return `<button type="button" class="chip" role="radio" aria-checked="${k === d.date}" data-d="date" data-v="${k}">${t('days')[dd.getDay()]} ${dd.getDate()}</button>`; }).join('')}</div>
      <h2 style="font-size:20px;margin:24px 0 4px">${t('pickTime')}</h2>
      <p class="small muted" style="margin-bottom:12px">${dayLabel(d.date)} · ${t('onlyFree')}</p>
      ${free.length ? `<div class="slots" role="radiogroup" aria-label="${t('pickTime')}">${s.hours.map(h => {
        const ok = slotFree(s, d.date, h);
        return `<button type="button" class="slot" role="radio" aria-checked="${d.time === h}" data-d="time" data-v="${h}"${ok ? '' : ' disabled aria-disabled="true"'}>${h}</button>`;
      }).join('')}</div>` : `<div class="alert warn">${ic('warn')}<span>${t('noSlots')}</span></div>`}
      ${d.err ? `<p class="errmsg" id="slot-err" role="alert" tabindex="-1" style="margin-top:12px">${ic('err')}${d.err}</p>` : ''}`;
    action = `<button class="btn sec" data-act="step" data-v="1">${t('back')}</button><button class="btn" style="flex:1" data-act="step" data-v="3">${t('next')}</button>`;
  } else if (d.step === 3) {
    body = `<div class="stack">
      <div class="field${d.err ? ' err' : ''}"><label for="addr">${t('address')} *</label>
        <div class="input">${ic('pin')}<input id="addr" data-d="addr" value="${esc(d.addr)}" placeholder="${esc(t('addressPh'))}" autocomplete="street-address" required aria-required="true" aria-invalid="${!!d.err}" aria-describedby="addr-h${d.err ? ' addr-e' : ''}"></div>
        ${d.err ? `<p class="errmsg" id="addr-e">${ic('err')}${d.err}</p>` : ''}
        <p class="help" id="addr-h">${t('addrHelp')}</p></div>
      <div class="field"><label for="note">${t('comment')}</label>
        <div class="input"><textarea id="note" data-d="note" placeholder="${esc(t('commentPh'))}" aria-describedby="note-h" maxlength="300">${esc(d.note)}</textarea></div>
        <p class="help" id="note-h">${t('commentHelp')}</p></div></div>`;
    action = `<button class="btn sec" data-act="step" data-v="2">${t('back')}</button><button class="btn" style="flex:1" data-act="step" data-v="4">${t('next')}</button>`;
  } else {
    const total = svc.price + s.callout;
    const row = (icon, k, v, step) => `<div class="kv">${ic(icon)}<div><div class="k">${t(k)}</div><div>${v}</div></div><button class="link-btn edit" data-act="step" data-v="${step}" aria-label="${t('edit')}: ${t(k)}">${t('edit')}</button></div>`;
    body = `<div class="card" style="padding:0 16px">
        <div class="kv"><div class="av sm" aria-hidden="true" ${avs(s)}>${esc(initials(s))}</div><div><b>${esc(L(s.name))}</b><div class="small muted">${t('cat/' + s.cat)} · <span class="rating">${ic('star')}${s.rating.toFixed(1)}</span></div></div></div>
        ${row('handyman', 'service', esc(L(svc.name)), 1)}
        ${row('cal', 'when', `${dayLabel(d.date)}, ${d.time}`, 2)}
        ${row('pin', 'where', esc(d.addr) + (d.note ? `<div class="small muted">${esc(d.note)}</div>` : ''), 3)}
      </div>
      <div class="sum" style="margin-top:16px">
        <div class="ln"><span>${esc(L(svc.name))}</span><span>${money(svc.price)}</span></div>
        <div class="ln"><span>${t('callout')}</span><span>${s.callout ? money(s.callout) : t('free')}</span></div>
        <div class="ln tot"><span>${t('total')}</span><span>${money(total)}</span></div>
      </div>
      <div class="stack" style="margin-top:16px">
        <div class="alert info">${ic('info')}<span>${t('payNote')}</span></div>
        <div class="alert ok">${ic('ok')}<span>${t('cancelRule')}</span></div>
      </div>`;
    action = `<button class="btn sec" data-act="step" data-v="3">${t('back')}</button><button class="btn" style="flex:1" data-act="submit">${t('confirm')}</button>`;
  }
  return {
    title: `${t('book')} · ${L(s.name)}`,
    html: `<div class="wrap narrow">
      <div class="ph"><a class="icon-btn" href="#pro-${s.id}" aria-label="${t('back')}">${ic('left')}</a><h1 tabindex="-1">${esc(L(s.name))}</h1></div>
      ${stepper}
      <div>${body}</div>
      <div class="bar" style="justify-content:stretch">${action}</div>
    </div>`
  };
}

/* sign-in (SMS code, 5 attempts then 15-minute lock) */
function viewSignIn(ctx) {
  const si = st.si, lockLeft = Math.ceil((st.auth.lock - Date.now()) / 60000);
  const locked = lockLeft > 0;
  const back = ctx === 'book' ? `<button class="icon-btn" data-act="si-back" aria-label="${t('back')}">${ic('left')}</button>` : '';
  let body;
  if (si.stage === 'phone') {
    body = `<form class="stack" data-form="phone" novalidate>
      <p class="muted">${t('signInP')}</p>
      <div class="field${si.err ? ' err' : ''}"><label for="ph">${t('phone')}</label>
        <div class="input">${ic('phone')}<span style="font-weight:500">+7</span><input id="ph" type="tel" inputmode="numeric" autocomplete="tel-national" placeholder="701 234 56 78" value="${esc(si.phone)}" maxlength="13" aria-invalid="${!!si.err}"${si.err ? ' aria-describedby="ph-e"' : ''}></div>
        ${si.err ? `<p class="errmsg" id="ph-e" role="alert">${ic('err')}${si.err}</p>` : ''}</div>
      <button class="btn block" type="submit">${t('getCode')}</button></form>`;
  } else {
    body = `<form class="stack" data-form="code" novalidate>
      <p class="muted">${t('codeP', ('+7 ' + si.phone).replace(/ /g, '\u00A0'))}</p>
      <fieldset style="border:0;padding:0;margin:0"><legend class="lbl" style="font-weight:500;font-size:14px;margin-bottom:6px">${t('codeLbl')}</legend>
        <div class="code${si.err ? ' err' : ''}">${[1, 2, 3, 4].map(i => `<input inputmode="numeric" maxlength="1" autocomplete="${i === 1 ? 'one-time-code' : 'off'}" aria-label="${t('digit', i)}" data-code="${i}"${locked ? ' disabled' : ''}>`).join('')}</div></fieldset>
      ${locked ? `<div class="alert err" role="alert">${ic('err')}<span>${t('locked', lockLeft)}</span></div>` : si.err ? `<p class="errmsg" role="alert">${ic('err')}${si.err}</p>` : ''}
      <button class="btn block" type="submit"${locked ? ' disabled' : ''}>${t('verify')}</button>
      <div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap"><button type="button" class="link-btn" data-act="si-phone">${t('changeNum')}</button><button type="button" class="link-btn" data-act="si-resend"${locked ? ' disabled' : ''}>${t('resend')}</button></div>
      </form>`;
  }
  return {
    title: t('signInT'),
    html: `<div class="wrap narrow"><div class="ph">${back}<h1 tabindex="-1">${si.stage === 'phone' ? t('signInT') : t('codeT')}</h1></div><div class="card pad">${body}</div></div>`,
    after: () => { const f = document.querySelector(si.stage === 'phone' ? '#ph' : '[data-code="1"]'); if (f && st.focusField) f.focus(); st.focusField = false; }
  };
}

function viewSent() {
  const b = st.bookings.find(x => x.id === st.lastId);
  if (!b) return viewHome();
  const s = spec(b.spec), svc = s.services.find(x => x.id === b.svc);
  return {
    title: t('sentT'),
    html: `<div class="wrap narrow" style="text-align:center">
      <div class="done-ic">${ic('check')}</div>
      <h1 tabindex="-1">${t('sentT')}</h1>
      <p class="muted" style="margin:8px auto 24px;max-width:40ch">${t('sentP')}</p>
      <div class="card pad" style="text-align:left">
        <div class="bk-top"><b>${esc(L(s.name))}</b><span class="badge warn">${ic('clock')}${t('st/pending')}</span></div>
        <p>${esc(L(svc.name))}</p><p class="muted small">${dayLabel(b.date)}, ${b.time} · ${esc(b.addr)}</p>
        <p style="margin-top:8px"><b>${money(b.total)}</b></p>
      </div>
      <div class="stack" style="margin-top:24px"><a class="btn block" href="#bookings">${t('toBookings')}</a><a class="btn ghost block" href="#home">${t('toHome')}</a></div>
    </div>`
  };
}

function bookingCard(b) {
  const s = spec(b.spec), svc = s.services.find(x => x.id === b.svc);
  const when = at(b.date, b.time), left = when - Date.now();
  const stc = { pending: 'warn', confirmed: 'ok', cancelled: 'err', declined: 'err', done: 'neu' }[b.status];
  const sti = { pending: 'clock', confirmed: 'ok', cancelled: 'err', declined: 'err', done: 'check' }[b.status];
  let act = '';
  if (b.status === 'pending' || b.status === 'confirmed') {
    act = left > 2 * 3600e3
      ? `<div class="bk-act"><button class="btn sec" data-act="chat" data-v="${b.id}">${t('chat')}</button><button class="btn sec" data-act="resched" data-v="${b.id}">${t('reschedule')}</button><button class="btn ghost" style="color:var(--red)" data-act="cancel" data-v="${b.id}">${t('cancel')}</button></div>`
      : `<div class="alert warn">${ic('warn')}<span>${t('tooLate')}</span></div><div class="bk-act"><button class="btn sec" data-act="chat" data-v="${b.id}">${t('chat')}</button></div>`;
  } else if (b.status === 'done') {
    act = b.review ? `<div class="meta"><span class="badge ok">${ic('check')}${t('reviewed')}</span>${stars(b.review.s)}</div>`
      : `<div class="bk-act"><button class="btn" data-act="review" data-v="${b.id}">${ic('star')}${t('review')}</button></div>`;
  }
  return `<article class="card bk">
    <div class="bk-top"><a href="#pro-${s.id}" style="font-weight:600;color:var(--ink)">${esc(L(s.name))}</a><span class="badge ${stc}">${ic(sti)}${t('st/' + b.status)}</span></div>
    <div><div>${esc(L(svc.name))}</div><div class="meta" style="margin-top:4px"><span>${ic('cal')}${dayLabel(b.date)}, ${b.time}</span><span>${ic('pin')}${esc(b.addr)}</span></div></div>
    <div><b>${money(b.total)}</b></div>
    ${act}
  </article>`;
}

function viewBookings() {
  if (!st.auth.in) return { title: t('nav/bookings'), html: `<div class="wrap"><div class="ph"><h1 tabindex="-1">${t('nav/bookings')}</h1></div>${empty('list', t('guest'), t('guestP'), `<a class="btn" href="#profile">${t('signIn')}</a>`)}</div>` };
  const now = Date.now();
  const up = st.bookings.filter(b => (b.status === 'pending' || b.status === 'confirmed') && at(b.date, b.time) > now).sort((a, b) => at(a.date, a.time) - at(b.date, b.time));
  const past = st.bookings.filter(b => !up.includes(b)).sort((a, b) => at(b.date, b.time) - at(a.date, a.time));
  const list = st.tab === 'upcoming' ? up : past;
  return {
    title: t('nav/bookings'),
    html: `<div class="wrap narrow">
      <div class="ph"><h1 tabindex="-1">${t('nav/bookings')}</h1></div>
      <div class="tabs" role="tablist">${['upcoming', 'past'].map(k => `<button role="tab" id="tab-${k}" aria-selected="${st.tab === k}" aria-controls="bk-list" data-act="tab" data-v="${k}">${t(k)} (${(k === 'upcoming' ? up : past).length})</button>`).join('')}</div>
      <div id="bk-list" role="tabpanel" aria-labelledby="tab-${st.tab}" class="grid" style="margin-top:16px">
        ${list.length ? list.map(bookingCard).join('') : empty('cal', t('noBookT'), t('noBookP'), `<a class="btn" href="#search">${t('find')}</a>`)}
      </div></div>`
  };
}

function viewFavorites() {
  const list = st.favs.map(spec).filter(Boolean);
  return {
    title: t('nav/favorites'),
    html: `<div class="wrap"><div class="ph"><h1 tabindex="-1">${t('nav/favorites')}</h1></div>
      ${list.length ? `<div class="grid two">${list.map(card).join('')}</div>` : empty('heart', t('noFavT'), t('noFavP'), `<a class="btn" href="#search">${t('find')}</a>`)}</div>`
  };
}

let installEvt = null;
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); installEvt = e; if (st.route === 'profile') render(); });
function viewProfile() {
  if (!st.auth.in) return viewSignIn('profile');
  return {
    title: t('profileT'),
    html: `<div class="wrap narrow"><div class="ph"><h1 tabindex="-1">${t('profileT')}</h1></div>
      <div class="stack">
        <div class="card pad" style="display:flex;gap:16px;align-items:center"><div class="av l" aria-hidden="true">${ic('user')}</div><div style="flex:1"><div class="muted small">${t('signedAs')}</div><b>+7 ${esc(st.auth.phone)}</b></div></div>
        <a class="card pad" href="#bookings" style="display:flex;gap:12px;align-items:center;color:var(--ink);text-decoration:none;min-height:56px">${ic('list')}<span style="flex:1">${t('nav/bookings')}</span>${ic('right')}</a>
        <a class="card pad" href="#favorites" style="display:flex;gap:12px;align-items:center;color:var(--ink);text-decoration:none;min-height:56px">${ic('heart')}<span style="flex:1">${t('nav/favorites')} (${st.favs.length})</span>${ic('right')}</a>
        <a class="card pad" href="#master" style="display:flex;gap:12px;align-items:center;color:var(--ink);text-decoration:none;min-height:56px">${ic('shield')}<span style="flex:1"><b style="display:block">${t('masterEntry')}</b><span class="muted small">${t('masterEntryP')}</span></span>${ic('right')}</a>
        ${installEvt ? `<div class="card pad stack"><h2 style="font-size:18px">${t('installT')}</h2><p class="muted">${t('installP')}</p><button class="btn" data-act="install">${t('install')}</button></div>` : ''}
        <button class="btn sec block" data-act="signout">${ic('out')}${t('signOut')}</button>
      </div></div>`
  };
}
/* specialist dashboard (demo): requests made as a client in this browser arrive here */
const byTime = (a, b) => at(a.date, a.time) - at(b.date, b.time);
function jobCard(b) {
  const s = spec(b.spec), svc = s.services.find(x => x.id === b.svc);
  const stc = { pending: 'warn', confirmed: 'ok' }[b.status];
  const act = b.status === 'pending'
    ? `<div class="bk-act"><button class="btn" data-act="m-accept" data-v="${b.id}">${ic('check')}${t('accept')}</button><button class="btn sec" style="color:var(--red)" data-act="m-decline" data-v="${b.id}">${t('decline')}</button></div>`
    : `<div class="bk-act"><button class="btn sec" data-act="m-done" data-v="${b.id}">${ic('check')}${t('markDone')}</button></div>`;
  return `<article class="card bk">
    <div class="bk-top"><b>${esc(L(svc.name))}</b><span class="badge ${stc}">${ic(b.status === 'pending' ? 'clock' : 'ok')}${t('st/' + b.status)}</span></div>
    <div class="meta"><span>${ic('cal')}${dayLabel(b.date)}, ${b.time}</span><span>${ic('pin')}${esc(b.addr)}</span></div>
    ${b.note ? `<p class="muted small">«${esc(b.note)}»</p>` : ''}
    <div><b>${money(b.total)}</b></div>
    ${act}
  </article>`;
}
function viewMaster() {
  if (!spec(st.me)) st.me = (st.bookings.filter(b => b.status === 'pending').slice(-1)[0] || {}).spec || 'aidar';
  const me = spec(st.me), mine = st.bookings.filter(b => b.spec === me.id);
  const pend = mine.filter(b => b.status === 'pending').sort(byTime), conf = mine.filter(b => b.status === 'confirmed').sort(byTime);
  const done = mine.filter(b => b.status === 'done'), earned = done.reduce((a, b) => a + b.total, 0), fee = Math.round(earned * 0.1);
  return {
    title: t('masterT'),
    html: `<div class="wrap narrow"><div class="ph"><h1 tabindex="-1">${t('masterT')}</h1></div>
      <div class="stack">
        <div class="alert info">${ic('info')}<span>${t('masterDemo')}</span></div>
        <div class="card pad m-me">
          <div class="av" aria-hidden="true" ${avs(me)}>${esc(initials(me))}</div>
          <div class="field" style="flex:1;min-width:0"><label for="me-sel">${t('iAm')}</label>
            <div class="input"><select id="me-sel" data-m="me">${SPECS.map(s => `<option value="${s.id}"${s.id === me.id ? ' selected' : ''}>${esc(L(s.name))} · ${t('cat/' + s.cat)}</option>`).join('')}</select></div></div>
        </div>
        <section class="stack" aria-labelledby="m-new"><h2 id="m-new" class="m-h">${t('newReq')} <span class="tool-n">${pend.length}</span></h2>
          ${pend.length ? pend.map(jobCard).join('') : `<div class="card pad"><b>${t('noReqT')}</b><p class="muted small" style="margin:4px 0 12px">${t('noReqP')}</p><a class="btn sec" href="#pro-${me.id}">${esc(L(me.name))}</a></div>`}
        </section>
        <section class="stack" aria-labelledby="m-up"><h2 id="m-up" class="m-h">${t('upJobs')}</h2>
          ${conf.length ? conf.map(jobCard).join('') : `<p class="muted">${t('noJobs')}</p>`}
        </section>
        <section class="card pad stack" aria-labelledby="m-fin"><h2 id="m-fin" class="m-h">${t('finance')}</h2>
          <dl class="fin"><div><dt>${t('jobsDone')}</dt><dd>${done.length}</dd></div><div><dt>${t('earned')}</dt><dd>${money(earned)}</dd></div><div><dt>${t('feeM')}</dt><dd>${money(fee)}</dd></div></dl>
          <p class="muted small">${t('feeP')}</p>
        </section>
        <a class="btn ghost block" href="#profile">${t('toClient')}</a>
      </div></div>`
  };
}
function viewMissing() {
  return { title: t('notFound'), html: `<div class="wrap">${empty('search', t('notFound'), '', `<a class="btn" href="#home">${t('toHome')}</a>`)}</div>` };
}

/* ---------- router ---------- */
function render(focus = false) {
  const h = (location.hash.slice(1) || 'home');
  st.route = h;
  const [head, ...rest] = h.split('-'), arg = rest.join('-');
  let v, section = head;
  if (head === 'home') v = viewHome();
  else if (head === 'search') v = viewSearch(arg && CATS.some(c => c.id === arg) ? arg : (focus ? (arg || '') : undefined));
  else if (head === 'pro') { v = viewPro(arg); section = 'search'; }
  else if (head === 'book') { v = viewBook(arg); section = 'search'; }
  else if (head === 'sent') { v = viewSent(); section = 'bookings'; }
  else if (head === 'bookings') v = viewBookings();
  else if (head === 'favorites') v = viewFavorites();
  else if (head === 'profile') v = viewProfile();
  else if (head === 'master') { v = viewMaster(); section = 'profile'; }
  else v = viewMissing();
  document.documentElement.lang = st.lang;
  document.title = v.title === 'LocalPro' ? 'LocalPro' : `${v.title} · LocalPro`;
  renderChrome(section);
  app.innerHTML = v.html;
  if (v.after) v.after();
  if (focus) { window.scrollTo(0, 0); const h1 = app.querySelector('h1'); if (h1) h1.focus({ preventScroll: true }); }
}
window.addEventListener('hashchange', () => { closeSheet(); render(true); });

/* ---------- actions ---------- */
function toggleFav(id) {
  const on = st.favs.includes(id);
  st.favs = on ? st.favs.filter(x => x !== id) : [...st.favs, id];
  save(); toast(t(on ? 'favRemoved' : 'favAdded'));
  document.querySelectorAll(`[data-fav="${id}"]`).forEach(b => {
    b.setAttribute('aria-pressed', String(!on));
    b.setAttribute('aria-label', `${t(on ? 'addFav' : 'removeFav')}: ${L(spec(id).name)}`);
    if (!b.classList.contains('fav')) b.style.color = on ? '' : 'var(--red)';
  });
  renderChrome(document.querySelector('.bottom-nav [aria-current]')?.getAttribute('href').slice(1));
  if (st.route === 'favorites') render();
}

function seedBookings() {
  if (st.bookings.length) return;
  const soon = new Date(Date.now() + 80 * 60000); soon.setMinutes(Math.floor(soon.getMinutes() / 10) * 10);
  const past = day(-5);
  st.bookings = [
    { id: 'b1', spec: 'aidar', svc: 'leak', date: dkey(past), time: '12:00', addr: 'Абая 150, кв. 12', note: '', total: 8000, status: 'done', review: null },
    { id: 'b2', spec: 'dana', svc: 'regular', date: dkey(soon), time: `${pad(soon.getHours())}:${pad(soon.getMinutes())}`, addr: 'Абая 150, кв. 12', note: '', total: 12000, status: 'confirmed' }
  ];
}

function goStep(n) {
  const d = st.draft, s = spec(d.spec);
  d.err = '';
  if (n > d.step) {
    if (d.step <= 2 && n >= 3 && !(d.time && slotFree(s, d.date, d.time))) { d.step = 2; d.err = t('errSlot'); render(); $('#slot-err')?.focus(); return; }
    if (d.step <= 3 && n >= 4 && !(d.addr.trim().length >= 5 && /\d/.test(d.addr))) {
      if (d.step < 3) d.step = 3; else d.err = t('errAddress');
      render(); $('#addr')?.focus(); return;
    }
  }
  d.step = n; render(true);
}

function submitBooking() {
  const d = st.draft, s = spec(d.spec), svc = s.services.find(x => x.id === d.svc);
  if (!st.auth.in) { d.auth = true; st.si = { stage: 'phone', phone: st.si.phone, err: '' }; st.focusField = true; render(true); return; }
  if (!slotFree(s, d.date, d.time)) { d.step = 2; d.err = t('errSlot'); render(true); return; }
  if (d.resched) {
    const b = st.bookings.find(x => x.id === d.resched);
    Object.assign(b, { date: d.date, time: d.time, addr: d.addr, note: d.note, svc: d.svc, total: svc.price + s.callout, status: 'pending' });
    st.lastId = b.id;
  } else {
    const b = { id: 'b' + Date.now(), spec: s.id, svc: d.svc, date: d.date, time: d.time, addr: d.addr.trim(), note: d.note.trim(), total: svc.price + s.callout, status: 'pending', review: null };
    st.bookings.push(b); st.lastId = b.id;
  }
  save(); st.draft = null; location.hash = 'sent';
}

function signInDone() {
  st.auth = { phone: st.si.phone, in: true, tries: 0, lock: 0 };
  seedBookings(); save();
  st.si = { stage: 'phone', phone: st.si.phone, err: '' };
  toast(t('signedIn'));
  if (st.draft && st.draft.auth) { st.draft.auth = false; st.draft.step = 4; }
  render(true);
}

function reviewSheet(id) {
  let score = 5;
  const draw = () => `<form class="stack" data-form="review" data-v="${id}">
    <fieldset style="border:0;padding:0;margin:0"><legend class="lbl" style="font-weight:500;margin-bottom:8px">${t('rating')}</legend>
      <div class="chips wrapr" role="radiogroup" aria-label="${t('rating')}">${[1, 2, 3, 4, 5].map(n => `<button type="button" class="chip" role="radio" aria-checked="${n === score}" data-score="${n}">${ic('star')}${n}</button>`).join('')}</div></fieldset>
    <div class="field"><label for="rv-t">${t('reviewsT')}</label><div class="input"><textarea id="rv-t" maxlength="500" required></textarea></div></div>
    <div class="sheet-foot"><button class="btn" type="submit">${t('review')}</button></div></form>`;
  openSheet(t('review'), draw);
  $('#sheet-body').onclick = e => {
    const b = e.target.closest('[data-score]'); if (!b) return;
    score = Number(b.dataset.score);
    $('#sheet-body').querySelectorAll('[data-score]').forEach(x => x.setAttribute('aria-checked', String(Number(x.dataset.score) === score)));
  };
  $('#sheet-body').onsubmit = e => {
    e.preventDefault();
    const bk = st.bookings.find(x => x.id === id); if (!bk || bk.review) return;
    bk.review = { s: score, t: $('#rv-t').value.trim() };
    save(); closeSheet(); toast(t('thanks')); render();
  };
}

function chatSheet(id) {
  const b = st.bookings.find(x => x.id === id), s = spec(b.spec);
  b.chat = b.chat || [{ me: false, t: { ru: 'Здравствуйте! Заявку получил, подтвержу в ближайшее время.', kk: 'Сәлеметсіз бе! Өтінімді алдым, жақын арада растаймын.', en: 'Hello! I got your request and will confirm shortly.' } }];
  const draw = () => `<div class="stack" aria-live="polite">${b.chat.map(m => `<p style="max-width:80%;padding:10px 14px;border-radius:14px;${m.me ? 'margin-left:auto;background:var(--teal);color:#fff' : 'background:var(--subtle)'}">${esc(typeof m.t === 'string' ? m.t : L(m.t))}</p>`).join('')}</div>
    <form class="sheet-foot" data-form="chat"><label class="sr" for="msg">${t('chat')}</label><div class="input" style="flex:1"><input id="msg" autocomplete="off" required></div><button class="btn" type="submit" aria-label="${t('chat')}">${ic('right')}</button></form>`;
  openSheet(`${t('chat')} · ${L(s.name)}`, draw);
  $('#sheet-body').onclick = null;
  $('#sheet-body').onsubmit = e => {
    e.preventDefault();
    const v = $('#msg').value.trim(); if (!v) return;
    b.chat.push({ me: true, t: v }); save();
    $('#sheet-body').innerHTML = draw(); $('#msg').focus();
  };
}

document.addEventListener('click', async e => {
  const el = e.target.closest('[data-fav],[data-act],[data-f],[data-d],[data-cat]');
  if (!el || el.disabled) return;
  if (el.dataset.fav) { e.preventDefault(); toggleFav(el.dataset.fav); return; }
  if (el.dataset.cat) { st.f = { ...FILTERS0 }; location.hash = 'search-' + el.dataset.cat; return; }
  if (el.dataset.f && el.dataset.v !== undefined && el.tagName === 'BUTTON') {
    st.f[el.dataset.f] = el.dataset.f === 'rating' ? Number(el.dataset.v) : el.dataset.v;
    syncFilterControls(); renderResults();
    if (el.dataset.f === 'cat') { const h1 = app.querySelector('h1'); if (h1) h1.textContent = st.f.cat ? t('cat/' + st.f.cat) : t('nav/search'); }
    return;
  }
  if (el.dataset.d && el.tagName === 'BUTTON') {
    const d = st.draft; d[el.dataset.d] = el.dataset.v; d.err = '';
    if (el.dataset.d === 'date') d.time = '';
    const key = el.dataset.d, val = el.dataset.v;
    render();
    app.querySelector(`[data-d="${key}"][data-v="${val}"]`)?.focus();
    return;
  }
  const a = el.dataset.act, v = el.dataset.v;
  if (a === 'filters') {
    openSheet(t('filters'), () => filtersHTML('m') + `<div class="sheet-foot"><button class="btn" id="sheet-show" data-act="sheet-close">${t('show', results().length)}</button></div>`);
  } else if (a === 'sheet-close') closeSheet();
  else if (a === 'reset') { st.f = { ...FILTERS0, cat: st.f.cat }; syncFilterControls(); const q = $('#sq'); if (q) q.value = ''; renderResults(); }
  else if (a === 'step') goStep(Number(v));
  else if (a === 'submit') submitBooking();
  else if (a === 'si-back') { st.draft.auth = false; render(true); }
  else if (a === 'si-phone') { st.si = { stage: 'phone', phone: st.si.phone, err: '' }; st.focusField = true; render(); }
  else if (a === 'si-resend') { st.si.err = ''; toast(t('codeP', '+7 ' + st.si.phone)); render(); }
  else if (a === 'tab') { st.tab = v; render(); $('#tab-' + v)?.focus(); }
  else if (a === 'cancel') {
    const b = st.bookings.find(x => x.id === v);
    if (at(b.date, b.time) - Date.now() <= 2 * 3600e3) { toast(t('tooLate')); return; }
    if (await confirmDlg(t('cancelT'), t('cancelP'), t('yesCancel'), t('keep'))) { b.status = 'cancelled'; save(); toast(t('cancelled')); render(); }
  } else if (a === 'resched') {
    const b = st.bookings.find(x => x.id === v);
    st.draft = { spec: b.spec, step: 2, svc: b.svc, date: b.date, time: '', addr: b.addr, note: b.note, err: '', auth: false, resched: b.id };
    location.hash = 'book-' + b.spec;
  } else if (a === 'review') reviewSheet(v);
  else if (a === 'chat') chatSheet(v);
  else if (a === 'signout') { st.auth = { ...st.auth, in: false }; save(); render(true); }
  else if (a === 'm-accept' || a === 'm-done') {
    const b = st.bookings.find(x => x.id === v); b.status = a === 'm-accept' ? 'confirmed' : 'done'; save();
    toast(t(a === 'm-accept' ? 'accepted' : 'doneT')); render();
  } else if (a === 'm-decline') {
    if (await confirmDlg(t('declineT'), t('declineP'), t('decline'), t('keepReq'))) { st.bookings.find(x => x.id === v).status = 'declined'; save(); toast(t('declined')); render(); }
  }
  else if (a === 'install' && installEvt) { installEvt.prompt(); installEvt = null; }
});

document.addEventListener('input', e => {
  const el = e.target;
  if (el.dataset.f === 'max') { st.f.max = Number(el.value); syncFilterControls(); renderResults(); }
  else if (el.dataset.f === 'q') { st.f.q = el.value; renderResults(); }
  else if (el.dataset.d === 'addr' || el.dataset.d === 'note') { st.draft[el.dataset.d] = el.value; }
  else if (el.id === 'ph') { el.value = el.value.replace(/[^\d ]/g, ''); }
  else if (el.dataset.code) {
    const v = el.value.replace(/\D/g, '');
    if (v.length > 1) { // pasted whole code
      const boxes = [...document.querySelectorAll('[data-code]')];
      v.slice(0, 4).split('').forEach((c, i) => { boxes[i].value = c; });
      boxes[Math.min(v.length, 4) - 1].focus(); return;
    }
    el.value = v;
    if (v) document.querySelector(`[data-code="${Number(el.dataset.code) + 1}"]`)?.focus();
  }
});
document.addEventListener('keydown', e => {
  const el = e.target;
  if (el.dataset && el.dataset.code && e.key === 'Backspace' && !el.value) document.querySelector(`[data-code="${Number(el.dataset.code) - 1}"]`)?.focus();
  /* arrow keys move between radio-like buttons (chips, slots) */
  if (['ArrowRight', 'ArrowLeft', 'ArrowDown', 'ArrowUp'].includes(e.key) && el.getAttribute && el.getAttribute('role') === 'radio' && el.tagName === 'BUTTON') {
    const items = [...el.closest('[role="radiogroup"]').querySelectorAll('[role="radio"]:not([disabled])')];
    const i = items.indexOf(el) + (e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : -1);
    const nx = items[(i + items.length) % items.length]; if (nx) { e.preventDefault(); nx.focus(); nx.click(); }
  }
});
document.addEventListener('change', e => {
  const el = e.target;
  if (el.dataset.f === 'sort' || el.dataset.f === 'district') { st.f[el.dataset.f] = el.value; syncFilterControls(); renderResults(); }
  else if (el.dataset.f === 'today') { st.f.today = el.checked; syncFilterControls(); renderResults(); }
  else if (el.dataset.d === 'svc') { st.draft.svc = el.value; }
  else if (el.dataset.m === 'me') { st.me = el.value; store.set('me', st.me); render(); $('#me-sel-btn')?.focus(); }
});
document.addEventListener('submit', e => {
  const f = e.target.dataset.form; if (!f) return;
  e.preventDefault();
  if (f === 'home-search') {
    const q = $('#hq').value.trim().toLowerCase();
    const cat = CATS.find(c => ['ru', 'kk', 'en'].some(l => I18N[l]['cat/' + c.id].toLowerCase() === q));
    st.f = { ...FILTERS0, q: cat ? '' : q };
    location.hash = cat ? 'search-' + cat.id : 'search';
    if (!cat && location.hash === '#search') render(true);
  } else if (f === 'phone') {
    const digits = $('#ph').value.replace(/\D/g, '');
    if (digits.length !== 10) { st.si.err = t('errPhone'); st.si.phone = $('#ph').value; st.focusField = true; render(); return; }
    st.si = { stage: 'code', phone: `${digits.slice(0, 3)} ${digits.slice(3, 6)} ${digits.slice(6, 8)} ${digits.slice(8)}`, err: '' };
    st.focusField = true; render(true);
  } else if (f === 'code') {
    if (st.auth.lock > Date.now()) return;
    const code = [...document.querySelectorAll('[data-code]')].map(i => i.value).join('');
    if (code === '1234') { signInDone(); return; }
    st.auth.tries = (st.auth.tries || 0) + 1;
    if (st.auth.tries >= 5) { st.auth.lock = Date.now() + 15 * 60000; st.auth.tries = 0; st.si.err = ''; }
    else st.si.err = t('errCode', 5 - st.auth.tries);
    save(); st.focusField = true; render();
  }
});

/* language menu: button + menu of radio items; Esc, arrows, Home/End, click outside */
const LANGS = { kk: 'Қазақша', ru: 'Русский', en: 'English' };
const langBtn = $('#lang-btn'), langMenu = $('#lang-menu');
const langItems = () => [...langMenu.querySelectorAll('[data-lang]')];
function langOpen(open, focusBtn = false) {
  langMenu.hidden = !open;
  langBtn.setAttribute('aria-expanded', String(open));
  if (open) (langItems().find(b => b.dataset.lang === st.lang) || langItems()[0]).focus();
  else if (focusBtn) langBtn.focus();
}
langBtn.addEventListener('click', () => langOpen(langMenu.hidden));
langBtn.addEventListener('keydown', e => { if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); langOpen(true); } });
langMenu.addEventListener('click', e => {
  const b = e.target.closest('[data-lang]'); if (!b) return;
  st.lang = b.dataset.lang; store.set('lang', st.lang);
  langOpen(false, true);
  if (sheetRender) $('#sheet-body').innerHTML = sheetRender();
  render();
});
langMenu.addEventListener('keydown', e => {
  const items = langItems(), i = items.indexOf(document.activeElement);
  const go = j => { e.preventDefault(); items[(j + items.length) % items.length].focus(); };
  if (e.key === 'ArrowDown') go(i + 1);
  else if (e.key === 'ArrowUp') go(i - 1);
  else if (e.key === 'Home') go(0);
  else if (e.key === 'End') go(items.length - 1);
  else if (e.key === 'Escape') { e.preventDefault(); langOpen(false, true); }
  else if (e.key === 'Tab') langOpen(false);
});
document.addEventListener('pointerdown', e => { if (!langMenu.hidden && !e.target.closest('#lang')) langOpen(false); });

/* PWA: service worker (skipped where the host forbids it) */
if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}

render(false);

/* ---------- custom dropdowns: replace the native select list with a styled menu ----------
   The <select> stays in the DOM (hidden) as the source of value; picking an option sets it
   and fires a normal "change" event, so existing handlers keep working. */
let ddOpen = null;
function ddSync(sel) {
  const dd = sel.closest('.dd'); if (!dd) return;
  const o = sel.options[sel.selectedIndex];
  dd.querySelector('.dd-val').textContent = o ? o.textContent : '';
  dd.querySelectorAll('[role="option"]').forEach(b => b.setAttribute('aria-selected', String(b.dataset.v === sel.value)));
}
function ddClose(focusBtn = false) {
  if (!ddOpen) return;
  const { dd, menu } = ddOpen; ddOpen = null;
  menu.hidden = true; const btn = dd.querySelector('.dd-btn');
  btn.setAttribute('aria-expanded', 'false'); if (focusBtn) btn.focus();
}
function ddPlace(dd, menu) {
  const r = dd.querySelector('.dd-btn').getBoundingClientRect();
  const vh = window.innerHeight, h = Math.min(menu.scrollHeight, 320);
  const below = vh - r.bottom - 12, up = below < h && r.top - 12 > below;
  menu.style.minWidth = Math.max(r.width, 200) + 'px';
  menu.style.maxHeight = Math.max(160, Math.min(320, (up ? r.top : vh - r.bottom) - 16)) + 'px';
  const w = menu.offsetWidth, left = Math.min(Math.max(8, dd.classList.contains('end') ? r.right - w : r.left), window.innerWidth - w - 8);
  menu.style.left = left + 'px';
  menu.style.top = up ? '' : (r.bottom + 6) + 'px';
  menu.style.bottom = up ? (vh - r.top + 6) + 'px' : '';
}
function ddOpenMenu(dd) {
  const menu = dd.querySelector('.dd-menu'), sel = dd.querySelector('select');
  ddClose(); ddSync(sel); menu.hidden = false; ddOpen = { dd, menu };
  dd.querySelector('.dd-btn').setAttribute('aria-expanded', 'true');
  ddPlace(dd, menu);
  (menu.querySelector('[aria-selected="true"]') || menu.querySelector('[role="option"]')).focus();
}
function ddEnhance(sel) {
  if (sel.dataset.enh) return; sel.dataset.enh = '1';
  const dd = document.createElement('div');
  dd.className = 'dd' + (sel.closest('.tool') ? ' compact end' : '');
  sel.parentNode.insertBefore(dd, sel); dd.appendChild(sel);
  sel.hidden = true; sel.tabIndex = -1;
  const lbl = sel.id && document.querySelector(`label[for="${sel.id}"]`);
  const btn = document.createElement('button');
  btn.type = 'button'; btn.className = 'dd-btn';
  btn.setAttribute('aria-haspopup', 'listbox'); btn.setAttribute('aria-expanded', 'false');
  if (lbl) { lbl.id = lbl.id || sel.id + '-lbl'; btn.id = sel.id + '-btn'; lbl.htmlFor = btn.id; btn.setAttribute('aria-labelledby', lbl.id + ' ' + btn.id); }
  else if (sel.getAttribute('aria-label')) btn.setAttribute('aria-label', sel.getAttribute('aria-label') + ': ' + (sel.options[sel.selectedIndex]?.textContent || ''));
  btn.innerHTML = `<span class="dd-val"></span><svg aria-hidden="true" class="chev"><use href="#i-down"/></svg>`;
  const menu = document.createElement('div');
  menu.className = 'dd-menu'; menu.setAttribute('role', 'listbox'); menu.hidden = true;
  if (lbl) menu.setAttribute('aria-labelledby', lbl.id); else menu.setAttribute('aria-label', sel.getAttribute('aria-label') || '');
  menu.innerHTML = [...sel.options].map(o => `<button type="button" role="option" tabindex="-1" data-v="${esc(o.value)}" aria-selected="false"><span>${esc(o.textContent)}</span><svg aria-hidden="true" class="tick"><use href="#i-check"/></svg></button>`).join('');
  dd.append(btn, menu); ddSync(sel);
  btn.addEventListener('click', () => (ddOpen && ddOpen.dd === dd ? ddClose() : ddOpenMenu(dd)));
  btn.addEventListener('keydown', e => { if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); ddOpenMenu(dd); } });
  menu.addEventListener('click', e => {
    const o = e.target.closest('[role="option"]'); if (!o) return;
    const changed = sel.value !== o.dataset.v;
    sel.value = o.dataset.v; ddSync(sel);
    if (!lbl && sel.getAttribute('aria-label')) btn.setAttribute('aria-label', sel.getAttribute('aria-label') + ': ' + sel.options[sel.selectedIndex].textContent);
    ddClose(true);
    if (changed) sel.dispatchEvent(new Event('change', { bubbles: true }));
  });
  menu.addEventListener('keydown', e => {
    const items = [...menu.querySelectorAll('[role="option"]')], i = items.indexOf(document.activeElement);
    const go = j => { e.preventDefault(); items[(j + items.length) % items.length].focus(); };
    if (e.key === 'ArrowDown') go(i + 1); else if (e.key === 'ArrowUp') go(i - 1);
    else if (e.key === 'Home') go(0); else if (e.key === 'End') go(items.length - 1);
    else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); ddClose(true); }
    else if (e.key === 'Tab') ddClose();
  });
}
const ddScan = root => root.querySelectorAll && root.querySelectorAll('select:not([data-enh])').forEach(ddEnhance);
ddScan(document);
new MutationObserver(ms => ms.forEach(m => m.addedNodes.forEach(n => { if (n.nodeType === 1) { if (n.tagName === 'SELECT') ddEnhance(n); else ddScan(n); } })))
  .observe(document.body, { childList: true, subtree: true });
document.addEventListener('pointerdown', e => { if (ddOpen && !e.target.closest('.dd')) ddClose(); });
window.addEventListener('resize', () => ddClose());
document.addEventListener('scroll', e => { if (ddOpen && !ddOpen.menu.contains(e.target)) ddClose(); }, true);
}
