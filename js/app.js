/* Морской бюджет — учёт финансов моряка-контрактника. Данные хранятся только на этом устройстве. */
(function () {
  'use strict';

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = Charts.esc;
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  const num = (v) => {
    const n = parseFloat(String(v ?? '').replace(/[\s ]/g, '').replace(',', '.'));
    return isFinite(n) ? n : 0;
  };
  const sum = (arr, f = (x) => x) => arr.reduce((a, x) => a + (f(x) || 0), 0);

  /* ================= Справочники ================= */
  const APP_VERSION = '1.6';
  const STORAGE_KEY = 'seafin-data-v1';
  const CURRENCIES = {
    USD: { symbol: '$', name: 'Доллар США' },
    UAH: { symbol: '₴', name: 'Гривна' },
    MDL: { symbol: 'L', name: 'Молдавский лей' },
  };
  const S = (n) => `var(--series-${n})`;

  const INCOME_CATS = [
    { key: 'salary', name: 'Зарплата по контракту', short: 'Зарплата', color: S(1) },
    { key: 'passive', name: 'Проценты, дивиденды, аренда', short: 'Проценты и аренда', color: S(3) },
    { key: 'other', name: 'Прочие доходы', short: 'Прочие доходы', color: S(4) },
  ];

  const ASSET_TYPES = {
    real: ['Квартира', 'Дом', 'Земельный участок', 'Гараж / паркинг', 'Коммерческая недвижимость', 'Другое'],
    movable: ['Автомобиль', 'Мотоцикл / лодка', 'Техника и электроника', 'Ювелирные изделия', 'Другое'],
  };

  const INV_TYPES = {
    crypto: { name: 'Криптовалюта', short: 'Крипта', color: S(3) },
    deposit: { name: 'Банковские депозиты', short: 'Депозиты', color: S(4) },
    stocks: { name: 'Акции и фонды', short: 'Акции', color: S(5) },
    cash: { name: 'Наличные и сбережения', short: 'Наличные', color: S(6) },
    other: { name: 'Другие инвестиции', short: 'Другое', color: S(7) },
  };

  const COINS = {
    BTC: 'bitcoin', ETH: 'ethereum', USDT: 'tether', USDC: 'usd-coin', BNB: 'binancecoin', SOL: 'solana',
    XRP: 'ripple', TON: 'the-open-network', ADA: 'cardano', DOGE: 'dogecoin', TRX: 'tron', LTC: 'litecoin', DOT: 'polkadot',
  };

  const MONTHS_SHORT = ['янв', 'фев', 'мар', 'апр', 'май', 'июн', 'июл', 'авг', 'сен', 'окт', 'ноя', 'дек'];
  const MONTHS_FULL = ['Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь', 'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь'];

  const ICONS = {
    home: '<path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
    calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
    anchor: '<circle cx="12" cy="5" r="2"/><path d="M12 7v14M8 11h8M5 14a7 7 0 0 0 14 0"/>',
    building: '<path d="M3 21h18M5 21V9l7-5 7 5v12M9 21v-5h6v5"/>',
    chart: '<path d="M3 3v18h18"/><path d="M7 15l4-4 3 3 5-6"/>',
    sliders: '<path d="M4 6h9M17 6h3M4 12h3M11 12h9M4 18h11M19 18h1"/><circle cx="15" cy="6" r="2"/><circle cx="9" cy="12" r="2"/><circle cx="17" cy="18" r="2"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5L19 19M5 19l1.5-1.5M17.5 6.5L19 5"/>',
    moon: '<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    ship: '<path d="M3 17l2 4h14l2-4-9-3z"/><path d="M6 15V9h12v6M12 4v5M9 6h6"/>',
    refresh: '<path d="M20 11a8 8 0 1 0-2.3 5.7M20 4v7h-7"/>',
    close: '<path d="M6 6l12 12M18 6L6 18"/>',
    compass: '<circle cx="12" cy="12" r="9"/><path d="M15.8 8.2l-2.3 5.3-5.3 2.3 2.3-5.3z"/>',
    plan: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4M12 13v5M9.5 15.5h5"/>',
    prev: '<path d="M15 5l-7 7 7 7"/>',
    next: '<path d="M9 5l7 7-7 7"/>',
  };
  const icon = (name, cls = '') => `<svg class="ico ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name]}</svg>`;

  const TABS = [
    { id: 'dashboard', title: 'Обзор', short: 'Обзор', icon: 'compass' },
    { id: 'months', title: 'Доходы и расходы', short: 'Месяцы', icon: 'calendar' },
    { id: 'contracts', title: 'Контракты', short: 'Рейсы', icon: 'anchor' },
    { id: 'assets', title: 'Имущество', short: 'Имущество', icon: 'building' },
    { id: 'invest', title: 'Инвестиции', short: 'Инвест.', icon: 'chart' },
    { id: 'settings', title: 'Настройки', short: 'Ещё', icon: 'sliders' },
  ];

  /* ================= Состояние ================= */
  // Важные даты для планировщика: праздники по умолчанию, остальное человек добавляет сам
  const DEFAULT_DATES = () => [
    { id: 'ny', name: 'Новый год', date: '2027-01-01', yearly: true },
    { id: 'xmas7', name: 'Рождество', date: '2027-01-07', yearly: true },
    { id: 'easter', name: 'Пасха', easter: true },
    { id: 'xmas25', name: 'Рождество', date: '2027-12-25', yearly: true },
  ];
  const DEFAULT_STATE = () => ({
    version: 1,
    settings: { currency: 'USD', rates: { USD: 1, UAH: 41.8, MDL: 17.1 }, ratesUpdated: null, autoRates: true, cryptoUpdated: null, theme: 'auto' },
    months: [], contracts: [], assets: [], debts: [], investments: [], snapshots: {}, dates: DEFAULT_DATES(),
  });

  function normalize(raw) {
    const d = DEFAULT_STATE();
    const s = Object.assign(d, raw || {});
    s.settings = Object.assign(DEFAULT_STATE().settings, raw && raw.settings);
    s.settings.rates = Object.assign({ USD: 1, UAH: 41.8, MDL: 17.1 }, s.settings.rates);
    s.settings.rates.USD = 1;
    ['months', 'contracts', 'assets', 'debts', 'investments', 'dates'].forEach((k) => { if (!Array.isArray(s[k])) s[k] = []; });
    if (!s.snapshots || typeof s.snapshots !== 'object') s.snapshots = {};
    // Переход со старого формата: бонусы входят в зарплату, расходы по категориям — в одну общую сумму
    s.months.forEach((m) => {
      m.income = m.income || {};
      m.expense = m.expense || {};
      if ('bonus' in m.income) {
        const total = num(m.income.salary) + num(m.income.bonus);
        delete m.income.bonus;
        if (total) m.income.salary = total;
      }
      const old = Object.keys(m.expense).filter((k) => k !== 'total');
      if (old.length) {
        const total = num(m.expense.total) + sum(old, (k) => num(m.expense[k]));
        m.expense = total ? { total } : {};
      }
    });
    if (!CURRENCIES[s.settings.currency]) s.settings.currency = 'USD';
    return s;
  }

  function load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return normalize(raw ? JSON.parse(raw) : null);
    } catch (e) {
      return normalize(null);
    }
  }

  let state = load();
  const ui = { tab: 'dashboard', period: '12m' };
  let planner = false; // открыт ли планировщик внутри вкладки «Контракты»
  let allYears = false; // показать ли в хронологии все годы
  try {
    const savedUi = JSON.parse(localStorage.getItem(STORAGE_KEY + '-ui') || '{}');
    if (TABS.some((t) => t.id === savedUi.tab)) ui.tab = savedUi.tab;
    if (savedUi.period) ui.period = savedUi.period;
  } catch (e) { /* без сохранённых настроек интерфейса */ }
  const hashTab = location.hash.slice(1);
  if (TABS.some((t) => t.id === hashTab)) ui.tab = hashTab;

  function persistUi() {
    try { localStorage.setItem(STORAGE_KEY + '-ui', JSON.stringify(ui)); } catch (e) { /* ignore */ }
  }

  function save() {
    updateSnapshot();
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) {
      toast('Не удалось сохранить данные в браузере. Сделайте резервную копию в «Настройках».', 'error');
    }
  }

  /* ================= Валюта и форматирование ================= */
  const cur = () => state.settings.currency;
  const rate = (c) => num(state.settings.rates[c]) || 1;
  const conv = (amount, from, to = cur()) => (num(amount) / rate(from || 'USD')) * rate(to);
  const toUSD = (amount, from) => conv(amount, from, 'USD');

  const nf0 = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 0 });
  const nf2 = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 2 });
  const nfC = new Intl.NumberFormat('ru-RU', { notation: 'compact', maximumFractionDigits: 1 });
  const minus = (s) => s.replace(/^-/, '−');

  function fmt(v, c = cur()) {
    const a = Math.abs(v);
    return minus((a < 100 ? nf2 : nf0).format(v)) + ' ' + CURRENCIES[c].symbol;
  }
  const fmtSigned = (v, c) => (v > 0 ? '+' : '') + fmt(v, c);
  const fmtCompact = (v, c = cur()) => minus(nfC.format(v)) + ' ' + CURRENCIES[c].symbol;
  const fmtAxis = (v) => minus(nfC.format(v));
  const fmtNum = (v) => minus(nf2.format(v));
  const fmtPct = (v) => (v == null || !isFinite(v) ? '—' : minus(nf0.format(v * 100)) + '%');
  const fmtSignedPct = (v) => (v == null || !isFinite(v) ? '—' : (v > 0 ? '+' : '') + minus(new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 1 }).format(v * 100)) + '%');
  const tone = (v) => (v > 0.005 ? 'pos' : v < -0.005 ? 'neg' : '');

  /* ================= Даты ================= */
  const pad2 = (n) => String(n).padStart(2, '0');
  const monthKey = (d = new Date()) => d.getFullYear() + '-' + pad2(d.getMonth() + 1);
  function monthLabel(k, full) {
    const [y, m] = k.split('-').map(Number);
    return full ? `${MONTHS_FULL[m - 1]} ${y}` : `${MONTHS_SHORT[m - 1]} ${String(y).slice(2)}`;
  }
  function addMonths(k, n) {
    let [y, m] = k.split('-').map(Number);
    m += n;
    y += Math.floor((m - 1) / 12);
    m = (((m - 1) % 12) + 12) % 12 + 1;
    return y + '-' + pad2(m);
  }
  function monthRange(a, b) {
    const out = [];
    for (let k = a; k <= b && out.length < 600; k = addMonths(k, 1)) out.push(k);
    return out;
  }
  const parseDate = (s) => {
    if (!s) return null;
    const [y, m, d] = String(s).split('-').map(Number);
    return y ? new Date(y, (m || 1) - 1, d || 1) : null;
  };
  const today = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d; };
  const DAY = 86400000;
  const daysBetween = (a, b) => Math.round((b - a) / DAY);
  const fmtDate = (s) => { const d = parseDate(s); return d ? `${pad2(d.getDate())}.${pad2(d.getMonth() + 1)}.${d.getFullYear()}` : '—'; };
  const isoDate = (d) => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
  function addMonthsDate(d, n) {
    const r = new Date(d.getFullYear(), d.getMonth() + n, 1);
    r.setDate(Math.min(d.getDate(), new Date(r.getFullYear(), r.getMonth() + 1, 0).getDate())); // 31 августа + 6 мес. = 28 февраля
    return r;
  }
  function fmtDuration(days) {
    if (days < 31) return `${days} дн.`;
    const months = Math.floor(days / 30.4375);
    const y = Math.floor(months / 12), m = months % 12;
    if (y) return `${y} ${plural(y, 'год', 'года', 'лет')}${m ? ` ${m} мес.` : ''}`;
    const d = Math.round(days - months * 30.4375);
    return `${m} мес.${d ? ` ${d} дн.` : ''}`;
  }
  function plural(n, one, few, many) {
    const a = Math.abs(n) % 100, b = a % 10;
    if (a > 10 && a < 20) return many;
    if (b > 1 && b < 5) return few;
    if (b === 1) return one;
    return many;
  }

  /* ================= Расчёты ================= */
  function monthTotals(m) {
    const inc = {};
    let income = 0;
    INCOME_CATS.forEach((c) => { const v = conv(m.income && m.income[c.key], m.incomeCur); inc[c.key] = v; income += v; });
    const expense = conv(m.expense && m.expense.total, m.expenseCur);
    return { inc, income, expense, balance: income - expense };
  }
  const monthsMap = () => Object.fromEntries(state.months.map((m) => [m.id, m]));
  const sortedMonths = () => [...state.months].sort((a, b) => (a.id < b.id ? 1 : -1));

  function periodKeys(p) {
    const ks = state.months.map((m) => m.id).sort();
    const now = monthKey();
    const last = ks.length && ks[ks.length - 1] > now ? ks[ks.length - 1] : now;
    if (/^\d{4}$/.test(p)) return monthRange(p + '-01', p + '-12');
    if (p === 'all' && ks.length) return monthRange(ks[0] < addMonths(last, -11) ? ks[0] : addMonths(last, -11), last);
    return monthRange(addMonths(last, -11), last);
  }
  function periodLabel(p) {
    if (p === 'all') return 'за всё время';
    if (/^\d{4}$/.test(p)) return `за ${p} год`;
    return 'за 12 месяцев';
  }

  function depositCalc(i, at = today()) {
    const principal = num(i.principal);
    const start = parseDate(i.start);
    const term = num(i.term);
    const r = num(i.rate) / 100;
    if (!start || !principal) return { value: principal, atEnd: principal, end: null };
    const end = term ? addMonthsDate(start, term) : null;
    const growth = (months) => (i.capitalization ? principal * Math.pow(1 + r / 12, months) : principal * (1 + (r * months) / 12));
    let elapsed = Math.max(0, (at - start) / DAY / 30.4375);
    if (term) elapsed = Math.min(elapsed, term);
    return { value: growth(elapsed), atEnd: term ? growth(term) : null, end };
  }

  function invCalc(i) {
    if (i.type === 'crypto') return { value: num(i.qty) * num(i.price), invested: num(i.invested) };
    if (i.type === 'deposit') { const d = depositCalc(i); return { value: d.value, invested: num(i.principal), dep: d }; }
    const value = num(i.value);
    return { value, invested: String(i.invested ?? '').trim() === '' ? value : num(i.invested) };
  }
  const invValue = (i, to = cur()) => conv(invCalc(i).value, i.currency, to);
  const invInvested = (i, to = cur()) => conv(invCalc(i).invested, i.currency, to);

  const totalAssets = (to = cur(), kind) => sum(state.assets.filter((a) => !kind || a.kind === kind), (a) => conv(a.value, a.currency, to));
  const totalInvest = (to = cur()) => sum(state.investments, (i) => invValue(i, to));
  const isOwed = (d) => d.direction === 'owed'; // мне должны
  const myDebts = () => state.debts.filter((d) => !isOwed(d));
  const owedToMe = () => state.debts.filter(isOwed);
  const totalDebts = (to = cur()) => sum(myDebts(), (d) => conv(d.amount, d.currency, to));
  const totalOwed = (to = cur()) => sum(owedToMe(), (d) => conv(d.amount, d.currency, to));
  const netWorth = (to = cur()) => totalAssets(to) + totalInvest(to) + totalOwed(to) - totalDebts(to);
  const snapWorth = (s) => s.a + s.i + (s.r || 0) - s.d;

  function avgMonthlyExpense() {
    const last = sortedMonths().slice(0, 12);
    if (!last.length) return 0;
    return sum(last, (m) => monthTotals(m).expense) / last.length;
  }

  function updateSnapshot() {
    const hasAny = state.assets.length || state.investments.length || state.debts.length;
    const k = monthKey();
    if (!hasAny && !state.snapshots[k]) return;
    state.snapshots[k] = { a: Math.round(totalAssets('USD')), i: Math.round(totalInvest('USD')), r: Math.round(totalOwed('USD')), d: Math.round(totalDebts('USD')) };
  }

  function contractDates(c) {
    return { s: parseDate(c.start), e: parseDate(c.end) };
  }
  const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
  // Плановые рейсы (planned) не входят в стаж и заработок, пока их не подтвердили
  function seaStatus() {
    const t = today();
    const list = state.contracts.map((c) => ({ c, ...contractDates(c) })).filter((x) => x.s);
    const real = list.filter((x) => !x.c.planned);
    const covers = (x) => x.s <= t && (!x.e || x.e >= t);
    const current = real.find(covers);
    if (current) {
      const total = current.e ? daysBetween(current.s, current.e) : null;
      const passed = daysBetween(current.s, t);
      const left = current.e ? daysBetween(t, current.e) : null;
      return { sea: true, c: current.c, total, passed, left };
    }
    const past = real.filter((x) => x.e && x.e < t).sort((a, b) => b.e - a.e)[0];
    const next = list.filter((x) => x.s > t).sort((a, b) => a.s - b.s)[0];
    return { sea: false, past, next, unconfirmed: list.find((x) => x.c.planned && covers(x)), ashore: past ? daysBetween(past.e, t) : null };
  }
  function seaDaysTotal() {
    const t = today();
    return sum(state.contracts.filter((c) => !c.planned), (c) => {
      const { s, e } = contractDates(c);
      if (!s || s > t) return 0;
      const end = e && e < t ? e : t;
      return Math.max(0, daysBetween(s, end) + 1);
    });
  }
  function contractEarnings(c, to = cur()) {
    const { s, e } = contractDates(c);
    if (!s || !e) return 0;
    return conv((num(c.salary) * Math.max(0, daysBetween(s, e) + 1)) / 30.4375, c.currency, to);
  }
  function monthIsAtSea(k) {
    const [y, m] = k.split('-').map(Number);
    const ms = new Date(y, m - 1, 1), me = new Date(y, m, 0);
    return state.contracts.some((c) => {
      const { s, e } = contractDates(c);
      return s && s <= me && (!e || e >= ms);
    });
  }

  /* ================= Общие элементы интерфейса ================= */
  function toast(msg, type = '', ms = 3200) {
    const t = $('#toast');
    t.textContent = msg;
    t.className = 'toast show ' + type;
    clearTimeout(toast._t);
    toast._t = setTimeout(() => (t.className = 'toast'), ms);
  }

  const kpi = (label, value, sub = '', cls = '') =>
    `<div class="kpi ${cls}"><div class="kpi-label">${label}</div><div class="kpi-value" title="${esc(String(value).replace(/<[^>]+>/g, ''))}">${value}</div>${sub ? `<div class="kpi-sub">${sub}</div>` : ''}</div>`;

  const card = (title, sub, body, extra = '', cls = '') =>
    `<section class="card ${cls}"><div class="card-head"><div><h3>${title}</h3>${sub ? `<p class="card-sub">${sub}</p>` : ''}</div>${extra}</div>${body}</section>`;

  const chartBox = (id) => `<div class="chart" id="${id}"></div>`;

  function periodPicker() {
    const years = [...new Set(state.months.map((m) => m.id.slice(0, 4)))].sort().reverse();
    const opts = [['12m', '12 месяцев'], ...years.map((y) => [y, y]), ['all', 'Всё время']];
    return `<div class="seg period" role="group" aria-label="Период">${opts
      .map(([v, l]) => `<button type="button" class="${ui.period === v ? 'on' : ''}" data-action="period" data-v="${v}">${l}</button>`)
      .join('')}</div>`;
  }

  function currencySwitch(action = 'currency', value = cur()) {
    return `<div class="seg" role="group" aria-label="Валюта">${Object.keys(CURRENCIES)
      .map((c) => `<button type="button" class="${value === c ? 'on' : ''}" data-action="${action}" data-v="${c}" title="${CURRENCIES[c].name}" aria-label="${CURRENCIES[c].name}">${CURRENCIES[c].symbol}<span class="c-code">${c}</span></button>`)
      .join('')}</div>`;
  }

  const curOptions = (sel) => Object.keys(CURRENCIES).map((c) => `<option value="${c}" ${sel === c ? 'selected' : ''}>${c} ${CURRENCIES[c].symbol}</option>`).join('');

  /* ================= Отрисовка ================= */
  const chartJobs = [];
  const later = (fn) => chartJobs.push(fn);

  function render() {
    const tab = TABS.find((t) => t.id === ui.tab) || TABS[0];
    $('#nav').innerHTML = TABS.map((t) => `<button type="button" class="nav-btn ${t.id === tab.id ? 'active' : ''}" data-action="tab" data-v="${t.id}">${icon(t.icon)}<span>${t.title}</span></button>`).join('');
    $('#tabbar').innerHTML = TABS.map((t) => `<button type="button" class="tab-btn ${t.id === tab.id ? 'active' : ''}" data-action="tab" data-v="${t.id}" aria-label="${t.title}">${icon(t.icon)}<span>${t.short}</span></button>`).join('');
    const title = tab.id === 'contracts' && planner ? 'Планировщик' : tab.title;
    $('#pageTitle').textContent = title;
    $('#topCurrency').innerHTML = currencySwitch();
    $('#themeBtn').innerHTML = icon(isDark() ? 'sun' : 'moon');
    $('#themeBtn').title = isDark() ? 'Светлая тема' : 'Тёмная тема';
    document.title = `${title} · Морской бюджет`;

    chartJobs.length = 0;
    const views = { dashboard: viewDashboard, months: viewMonths, contracts: planner ? viewPlanner : viewContracts, assets: viewAssets, invest: viewInvest, settings: viewSettings };
    $('#view').innerHTML = views[tab.id]();
    drawCharts();
  }
  function drawCharts() {
    Charts.hideTip();
    chartJobs.forEach((fn) => fn());
  }

  /* ---------- Обзор ---------- */
  // Шкала контракта: одно деление — один месяц, как рамка на морской карте
  function voyageScale(c) {
    const { s, e } = contractDates(c);
    const t = today();
    const parts = [];
    for (let k = 0; k < 36; k++) {
      const a = addMonthsDate(s, k), b = addMonthsDate(s, k + 1);
      if (a >= e) break;
      const end = b < e ? b : e;
      const len = Math.max(1, daysBetween(a, end));
      const fill = Math.max(0, Math.min(1, daysBetween(a, t) / len));
      parts.push(`<span style="flex-grow:${len}"><i style="width:${(fill * 100).toFixed(0)}%"></i></span>`);
    }
    return `<div class="scale" role="img" aria-label="Пройденная часть контракта">${parts.join('')}</div>
      <div class="scale-ends"><span>${fmtDate(c.start)}</span><span>${fmtDate(c.end)}</span></div>`;
  }

  function voyagePanel() {
    const st = seaStatus();
    const days = (n) => `${nf0.format(n)} ${plural(n, 'день', 'дня', 'дней')}`;
    if (st.sea) {
      const c = st.c;
      const left = st.left != null ? conv((num(c.salary) * st.left) / 30.4375, c.currency) : 0;
      return `<div class="voyage"><div class="voyage-kind">${icon('ship')} В рейсе</div>
        <div class="voyage-big">${st.left == null ? `${days(st.passed)} в море` : st.left ? `${days(st.left)} до дома` : 'Сегодня домой'}</div>
        <div class="voyage-sub">${esc(c.vessel || 'Судно не указано')}${left ? `, ещё заработаете ≈ ${fmt(left)}` : ''}</div>
        ${c.end ? voyageScale(c) : ''}</div>`;
    }
    let big = 'Рейсов пока нет', sub = 'Добавьте контракт — увидите, сколько осталось до дома.';
    let btn = '<button type="button" class="btn on-deep" data-action="tab" data-v="contracts">Добавить контракт</button>';
    if (st.unconfirmed) {
      big = 'По плану вы в рейсе';
      sub = `Начало было ${fmtDate(st.unconfirmed.c.start)}. Подтвердите рейс, чтобы он вошёл в стаж и заработок.`;
      btn = `<button type="button" class="btn on-deep" data-action="edit-contract" data-id="${st.unconfirmed.c.id}">Подтвердить</button>`;
    } else if (st.next) {
      big = `${days(daysBetween(today(), st.next.s))} до рейса`;
      sub = `${esc(st.next.c.vessel || 'Плановый рейс')}, начало ${fmtDate(st.next.c.start)}${st.ashore != null ? `. Дома уже ${days(st.ashore)}` : ''}`;
      btn = '';
    } else if (st.past) {
      big = `${days(st.ashore)} дома`;
      sub = `Последний контракт закончился ${fmtDate(st.past.c.end)}`;
      btn = '<button type="button" class="btn on-deep" data-action="planner">Запланировать рейс</button>';
    }
    return `<div class="voyage"><div class="voyage-kind">${icon('home')} На берегу</div><div class="voyage-big">${big}</div><div class="voyage-sub">${sub}</div>${btn}</div>`;
  }

  function welcome() {
    return `<section class="card welcome">
      <div class="welcome-icon">${icon('anchor')}</div>
      <h2>Добро пожаловать в «Морской бюджет»</h2>
      <p>Простой учёт денег для моряка на контрактах. Не нужно записывать каждую покупку — <b>достаточно раз в месяц</b> внести итоговые доходы и расходы.</p>
      <ol class="steps">
        <li><b>Раз в месяц</b> внесите доходы и общую сумму расходов за месяц.</li>
        <li>Добавьте <b>контракты</b>, <b>имущество</b> и <b>инвестиции</b> — крипту, депозиты, сбережения.</li>
        <li>Смотрите диаграммы и капитал в долларах, гривнах или леях.</li>
      </ol>
      <div class="welcome-actions">
        <button class="btn primary" data-action="add-month">${icon('plus')} Внести первый месяц</button>
        <button class="btn" data-action="demo">Посмотреть на примере</button>
      </div>
      <p class="hint">Все данные хранятся только на этом устройстве. Не забывайте делать резервную копию в «Настройках».</p>
    </section>`;
  }

  function viewDashboard() {
    const empty = !state.months.length && !state.assets.length && !state.investments.length && !state.contracts.length;
    if (empty) return welcome();

    const keys = periodKeys(ui.period);
    const map = monthsMap();
    const rows = keys.map((k) => ({ k, t: map[k] ? monthTotals(map[k]) : null }));
    const income = sum(rows, (r) => r.t && r.t.income);
    const expense = sum(rows, (r) => r.t && r.t.expense);
    const saved = income - expense;
    const savingsRate = income ? saved / income : null;
    const nw = netWorth();
    const liquid = totalInvest();
    const avgExp = avgMonthlyExpense();
    const runway = avgExp ? liquid / avgExp : null;
    const filled = rows.filter((r) => r.t).length;

    const snapKeys = Object.keys(state.snapshots).sort();
    const prevSnap = snapKeys.length > 1 ? state.snapshots[snapKeys[snapKeys.length - 2]] : null;
    const prevNw = prevSnap ? conv(snapWorth(prevSnap), 'USD') : null;

    later(() => {
      Charts.net($('#c-ie'), {
        labels: keys.map((k) => monthLabel(k)),
        titles: keys.map((k) => monthLabel(k, true) + (map[k] ? (map[k].status === 'sea' ? ', в рейсе' : ', дома') : '')),
        values: rows.map((r) => (r.t ? r.t.balance : null)),
        fmtAxis,
        detail: (i) => {
          const m = rows[i].t;
          if (!m) return '<div class="tt-row"><span class="n">Месяц не внесён</span></div>';
          return `<div class="tt-row"><span class="n">Доход</span><b>${fmt(m.income)}</b></div><div class="tt-row"><span class="n">Расход</span><b>${fmt(m.expense)}</b></div><div class="tt-sep"></div><div class="tt-row"><span class="n">Итог</span><b class="${tone(m.balance)}">${fmtSigned(m.balance)}</b></div>`;
        },
        label: 'Итог каждого месяца: доход минус расход',
        empty: 'Внесите итоги хотя бы одного месяца',
      });
      Charts.donut($('#c-src'), {
        items: INCOME_CATS.map((c) => ({ name: c.short, color: c.color, value: sum(rows, (r) => r.t && r.t.inc[c.key]) })),
        fmt: (v) => fmt(v), fmtCenter: (v) => fmtCompact(v), centerLabel: 'доходы',
        empty: 'Нет доходов за период',
      });
      Charts.line($('#c-nw'), {
        labels: snapKeys.map((k) => monthLabel(k)),
        titles: snapKeys.map((k) => monthLabel(k, true)),
        series: [{ name: 'Чистый капитал', color: S(1), values: snapKeys.map((k) => { const s = state.snapshots[k]; return conv(snapWorth(s), 'USD'); }) }],
        area: true, fmt: (v) => fmt(v), fmtAxis, zero: false,
        extra: (i) => { const s = state.snapshots[snapKeys[i]]; return '<div class="tt-sep"></div>' + `<div class="tt-row"><span class="n">Имущество</span><b>${fmt(conv(s.a, 'USD'))}</b></div><div class="tt-row"><span class="n">Инвестиции</span><b>${fmt(conv(s.i, 'USD'))}</b></div>${s.r ? `<div class="tt-row"><span class="n">Мне должны</span><b>${fmt(conv(s.r, 'USD'))}</b></div>` : ''}<div class="tt-row"><span class="n">Я должен</span><b>${fmt(-conv(s.d, 'USD'))}</b></div>`; },
        empty: 'История появится после добавления имущества или инвестиций',
      });
      const inv = (t) => sum(state.investments.filter((i) => i.type === t), (i) => invValue(i));
      Charts.donut($('#c-alloc'), {
        items: [
          { name: 'Недвижимость', value: totalAssets(cur(), 'real'), color: S(1) },
          { name: 'Движимое имущество', value: totalAssets(cur(), 'movable'), color: S(2) },
          { name: 'Криптовалюта', value: inv('crypto'), color: INV_TYPES.crypto.color },
          { name: 'Депозиты', value: inv('deposit'), color: INV_TYPES.deposit.color },
          { name: 'Акции и фонды', value: inv('stocks'), color: INV_TYPES.stocks.color },
          { name: 'Сбережения и прочее', value: inv('cash') + inv('other'), color: INV_TYPES.cash.color },
          { name: 'Мне должны', value: totalOwed(), color: S(7) },
        ],
        fmt: (v) => fmt(v), fmtCenter: (v) => fmtCompact(v), centerLabel: 'активы',
        empty: 'Добавьте имущество или инвестиции',
      });
    });

    const nwDelta = prevNw != null ? nw - prevNw : null;
    const prevKey = snapKeys[snapKeys.length - 2];
    const since = prevKey === addMonths(monthKey(), -1) ? 'за месяц' : prevKey ? `с ${monthLabel(prevKey)}` : '';
    return `
      <section class="hero">
        <div class="hero-main"><div class="hero-label">Чистый капитал</div>
          <div class="hero-value">${fmt(nw)}</div>
          <div class="hero-delta">${nwDelta != null ? `<b>${fmtSigned(nwDelta)}</b> ${since}` : 'Имущество и инвестиции с учётом долгов'}</div></div>
        ${voyagePanel()}
      </section>
      <div class="section-head"><h2>Деньги ${periodLabel(ui.period)}</h2>${periodPicker()}</div>
      <div class="kpis">
        ${kpi('Доходы', fmt(income), filled ? `внесено месяцев: ${filled}` : 'нет данных')}
        ${kpi('Расходы', fmt(expense), filled ? `в среднем ${fmt(expense / filled)} в месяц` : 'нет данных')}
        ${kpi('В распоряжении', `<span class="${tone(saved)}">${fmtSigned(saved)}</span>`, savingsRate != null ? `это ${fmtPct(savingsRate)} от доходов` : '')}
        ${kpi('Финансовая подушка', runway != null ? `${nf0.format(Math.floor(runway))} мес.` : '—', runway != null ? 'проживёте на берегу на сбережения' : 'нужны расходы и сбережения')}
      </div>
      <div class="grid-2">
        ${card('Итог по месяцам', `доход минус расход, ${CURRENCIES[cur()].symbol}. Нажмите на месяц, чтобы увидеть суммы`, chartBox('c-ie'), '', 'span-2')}
        ${card('Откуда деньги', `источники дохода ${periodLabel(ui.period)}`, chartBox('c-src'))}
        ${card('Распределение активов', 'где лежат ваши деньги сейчас', chartBox('c-alloc'))}
        ${card('Чистый капитал во времени', 'обновляется сам, раз в месяц', chartBox('c-nw'), '', 'span-2')}
      </div>`;
  }

  /* ---------- Месяцы ---------- */
  function viewMonths() {
    const keys = periodKeys(ui.period);
    const map = monthsMap();
    const rows = keys.map((k) => ({ k, t: map[k] ? monthTotals(map[k]) : null }));
    later(() => {
      const filled = rows.filter((r) => r.t);
      const avgExp = filled.length ? sum(filled, (r) => r.t.expense) / filled.length : 0;
      Charts.bars($('#c-spend'), {
        labels: keys.map((k) => monthLabel(k)),
        titles: keys.map((k) => monthLabel(k, true) + (map[k] ? (map[k].status === 'sea' ? ' · в рейсе' : ' · на берегу') : ' · нет данных')),
        series: [{ name: 'Расходы', color: S(2), values: rows.map((r) => (r.t ? r.t.expense : 0)) }],
        fmt: (v) => fmt(v), fmtAxis, height: 260,
        extra: (ix) => {
          if (!rows[ix].t || !avgExp) return '';
          const d = rows[ix].t.expense - avgExp;
          return `<div class="tt-sep"></div><div class="tt-row"><span class="n">Среднее</span><b>${fmt(avgExp)}</b></div><div class="tt-row"><span class="n">Разница</span><b>${fmtSigned(d)}</b></div>`;
        },
        label: 'Расходы по месяцам',
        empty: 'Нет расходов за выбранный период',
      });
      let acc = 0;
      Charts.line($('#c-cum'), {
        labels: keys.map((k) => monthLabel(k)),
        titles: keys.map((k) => monthLabel(k, true)),
        series: [{ name: 'Накоплено', color: S(3), values: rows.map((r) => (acc += r.t ? r.t.balance : 0)) }],
        area: true, fmt: (v) => fmtSigned(v), fmtAxis,
        extra: (i) => (rows[i].t ? `<div class="tt-row"><span class="n">За месяц</span><b class="${tone(rows[i].t.balance)}">${fmtSigned(rows[i].t.balance)}</b></div>` : '<div class="tt-row"><span class="n">Месяц не внесён</span></div>'),
        empty: 'Нет данных за выбранный период',
      });
      const sea = rows.filter((r) => r.t && map[r.k].status === 'sea');
      const shore = rows.filter((r) => r.t && map[r.k].status !== 'sea');
      const avg = (arr, f) => (arr.length ? sum(arr, f) / arr.length : 0);
      Charts.bars($('#c-seashore'), {
        labels: ['В рейсе', 'На берегу'],
        titles: [`В рейсе · ${sea.length} мес.`, `На берегу · ${shore.length} мес.`],
        series: [
          { name: 'Средний доход', color: S(1), values: [avg(sea, (r) => r.t.income), avg(shore, (r) => r.t.income)] },
          { name: 'Средний расход', color: S(2), values: [avg(sea, (r) => r.t.expense), avg(shore, (r) => r.t.expense)] },
        ],
        fmt: (v) => fmt(v), fmtAxis, height: 240,
        empty: 'Нет данных за выбранный период',
      });
    });

    const list = sortedMonths();
    const table = list.length
      ? `<div class="table-wrap"><table class="table">
          <thead><tr><th>Месяц</th><th class="hide-sm">Где</th><th class="num">Доходы</th><th class="num">Расходы</th><th class="num">Остаток</th><th class="num hide-sm">Отложено</th></tr></thead>
          <tbody>${list.map((m) => {
            const t = monthTotals(m);
            return `<tr data-action="edit-month" data-id="${m.id}" tabindex="0">
              <td><b>${monthLabel(m.id, true)}</b><div class="cell-note only-sm">${m.status === 'sea' ? 'в рейсе' : 'на берегу'}</div>${m.note ? `<div class="cell-note">${esc(m.note)}</div>` : ''}</td>
              <td class="hide-sm">${m.status === 'sea' ? '<span class="badge sea">В рейсе</span>' : '<span class="badge shore">На берегу</span>'}</td>
              <td class="num">${fmt(t.income)}</td>
              <td class="num">${fmt(t.expense)}</td>
              <td class="num ${tone(t.balance)}"><b>${fmtSigned(t.balance)}</b></td>
              <td class="num hide-sm">${t.income && t.balance >= 0 ? fmtPct(t.balance / t.income) : '—'}</td></tr>`;
          }).join('')}</tbody></table></div>`
      : `<div class="empty-block">Пока нет ни одного месяца. Нажмите «Внести месяц» — это займёт пару минут.</div>`;

    return `
      <div class="section-head">
        <p class="lead">Раз в месяц внесите итоговые суммы — по чекам считать не нужно, достаточно примерных цифр.</p>
        <button class="btn primary" data-action="add-month">${icon('plus')} Внести месяц</button>
      </div>
      <div class="section-head"><h2>Диаграммы</h2>${periodPicker()}</div>
      <div class="grid-2">
        ${card('Расходы по месяцам', `${periodLabel(ui.period)}, в ${cur()} · нажмите на месяц, чтобы сравнить со средним`, chartBox('c-spend'), '', 'span-2')}
        ${card('Накопленные сбережения', `сумма остатков ${periodLabel(ui.period)}`, chartBox('c-cum'))}
        ${card('Рейс или берег', 'средний месяц в море и дома', chartBox('c-seashore'))}
      </div>
      ${card('Все месяцы', 'нажмите на строку, чтобы изменить', table)}`;
  }

  function defaultNewMonth() {
    const have = new Set(state.months.map((m) => m.id));
    const now = monthKey();
    const prev = addMonths(now, -1);
    if (!have.has(prev)) return prev;
    if (!have.has(now)) return now;
    return addMonths(sortedMonths()[0].id, 1);
  }

  function openMonthForm(id) {
    const existing = id ? state.months.find((m) => m.id === id) : null;
    const initKey = existing ? existing.id : defaultNewMonth();
    const prev = sortedMonths().find((m) => m.id < initKey);
    let m = existing ? JSON.parse(JSON.stringify(existing)) : {
      id: initKey,
      status: monthIsAtSea(initKey) ? 'sea' : 'shore',
      incomeCur: prev ? prev.incomeCur : 'USD',
      expenseCur: prev ? prev.expenseCur : cur(),
      income: {}, expense: {}, note: '',
    };

    const inputs = (cats, group) => cats.map((c) => `<label class="field"><span>${c.name}</span><input name="${group}_${c.key}" inputmode="decimal" autocomplete="off" placeholder="0" value="${esc(m[group][c.key] ?? '')}"></label>`).join('');
    const body = `
      <div class="form-grid">
        <label class="field"><span>Месяц</span><input type="month" name="id" required value="${m.id}"></label>
        <div class="field"><span>Где вы были в этом месяце</span>
          <div class="seg wide" data-seg="status">
            <button type="button" data-v="sea" class="${m.status === 'sea' ? 'on' : ''}">${icon('ship')} В рейсе</button>
            <button type="button" data-v="shore" class="${m.status !== 'sea' ? 'on' : ''}">${icon('home')} На берегу</button>
          </div></div>
      </div>
      ${!existing && prev ? `<button type="button" class="btn small ghost copy-prev" data-copy>${icon('refresh')} Заполнить как в ${monthLabel(prev.id, true).toLowerCase()}</button>` : ''}
      <div class="group">
        <div class="group-head"><h4>Доходы</h4><label class="inline">Валюта <select name="incomeCur">${curOptions(m.incomeCur)}</select></label></div>
        <div class="form-grid">${inputs(INCOME_CATS, 'income')}</div>
      </div>
      <div class="group">
        <div class="group-head"><h4>Расходы</h4><label class="inline">Валюта <select name="expenseCur">${curOptions(m.expenseCur)}</select></label></div>
        <div class="form-grid"><label class="field full"><span>Все расходы за месяц</span><input name="expense_total" inputmode="decimal" autocomplete="off" placeholder="0" value="${esc(m.expense.total ?? '')}"><small class="hint">Одна общая сумма: сколько всего потрачено за месяц</small></label></div>
      </div>
      <label class="field full mt"><span>Заметка (необязательно)</span><textarea name="note" rows="2" placeholder="Например: ремонт машины, отпуск, продление документов">${esc(m.note || '')}</textarea></label>
      <div class="form-summary" id="msum"></div>`;

    openModal({
      title: existing ? `Итоги: ${monthLabel(existing.id, true)}` : 'Внести итоги месяца',
      body, wide: true, canDelete: !!existing,
      onMount(form) {
        const read = () => {
          const fd = new FormData(form);
          const r = { id: fd.get('id'), status: m.status, incomeCur: fd.get('incomeCur'), expenseCur: fd.get('expenseCur'), income: {}, expense: {}, note: String(fd.get('note') || '').trim() };
          INCOME_CATS.forEach((c) => { const v = String(fd.get('income_' + c.key) || '').trim(); if (v) r.income[c.key] = num(v); });
          const exp = String(fd.get('expense_total') || '').trim();
          if (exp) r.expense.total = num(exp);
          return r;
        };
        const summary = () => {
          const t = monthTotals(read());
          $('#msum').innerHTML = `<div><span>Доходы</span><b>${fmt(t.income)}</b></div><div><span>Расходы</span><b>${fmt(t.expense)}</b></div><div><span>Остаток</span><b class="${tone(t.balance)}">${fmtSigned(t.balance)}</b></div>`;
        };
        summary();
        form.addEventListener('input', summary);
        form.addEventListener('change', (e) => {
          if (e.target.name === 'id' && !existing && e.target.value) {
            m.status = monthIsAtSea(e.target.value) ? 'sea' : 'shore';
            $$('[data-seg="status"] button', form).forEach((b) => b.classList.toggle('on', b.dataset.v === m.status));
          }
          summary();
        });
        $$('[data-seg="status"] button', form).forEach((b) => b.addEventListener('click', () => {
          m.status = b.dataset.v;
          $$('[data-seg="status"] button', form).forEach((x) => x.classList.toggle('on', x === b));
        }));
        const copyBtn = $('[data-copy]', form);
        if (copyBtn) copyBtn.addEventListener('click', () => {
          INCOME_CATS.forEach((c) => { form.elements[`income_${c.key}`].value = prev.income[c.key] ?? ''; });
          form.elements.expense_total.value = prev.expense.total ?? '';
          form.elements.incomeCur.value = prev.incomeCur;
          form.elements.expenseCur.value = prev.expenseCur;
          summary();
          toast('Суммы скопированы — поправьте то, что изменилось');
        });
        return {
          submit() {
            const r = read();
            if (!/^\d{4}-\d{2}$/.test(r.id || '')) { toast('Выберите месяц', 'error'); return false; }
            const clash = state.months.find((x) => x.id === r.id && (!existing || x.id !== existing.id));
            if (clash && !confirm(`${monthLabel(r.id, true)} уже внесён. Заменить его новыми данными?`)) return false;
            state.months = state.months.filter((x) => x.id !== r.id && (!existing || x.id !== existing.id));
            state.months.push(r);
            save();
            toast(`${monthLabel(r.id, true)} сохранён`);
            return true;
          },
          remove() {
            state.months = state.months.filter((x) => x.id !== existing.id);
            save();
            toast('Месяц удалён');
          },
        };
      },
    });
  }

  /* ---------- Контракты ---------- */
  const MONTHS_GEN = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'];
  const dayMonth = (d) => `${d.getDate()} ${MONTHS_GEN[d.getMonth()]}`;
  const dimOf = (y, m) => new Date(y, m + 1, 0).getDate();
  const monthsText = (days) => {
    const m = Math.round((days / 30.4375) * 2) / 2;
    return m ? `${nf2.format(m)} мес.` : `${days} дн.`;
  };
  const voyageName = (c) => c.vessel || (c.planned ? 'Плановый рейс' : 'Судно не указано');
  // Все рейсы с обеими датами, по порядку
  const voyages = () => state.contracts.map((c) => ({ c, ...contractDates(c) })).filter((x) => x.s && x.e && x.e >= x.s).sort((a, b) => a.s - b.s);
  const overlapDays = (x, a, b) => Math.max(0, daysBetween(x.s > a ? x.s : a, x.e < b ? x.e : b) + 1);

  const calendarLegend = (extra = '') => `<div class="legend cal-legend">
    <span class="legend-item"><i class="key sea"></i>Рейс</span><span class="legend-item"><i class="key sea planned"></i>Рейс по плану</span><span class="legend-item"><i class="key home"></i>Дома</span>${extra}</div>`;

  // Хронология: каждый год — отдельная строка во всю ширину экрана
  function chronicle() {
    const list = voyages();
    if (!list.length) return '<div class="chart-empty">Добавьте контракт с датами начала и окончания — здесь появится календарь рейсов</div>';
    const t = today(), curY = t.getFullYear();
    const first = list[0].s, last = new Date(Math.max(...list.map((x) => +x.e)));
    const from = Math.min(first.getFullYear(), curY), to = Math.max(last.getFullYear(), curY);
    const start = allYears ? from : Math.max(from, curY - 2);
    const pos = (d, end) => ((d.getMonth() + (d.getDate() - (end ? 0 : 1)) / dimOf(d.getFullYear(), d.getMonth())) / 12) * 100;
    const homeTo = last > t ? last : t;
    let out = '';
    for (let y = start; y <= to; y++) {
      const a = new Date(y, 0, 1), b = new Date(y, 11, 31);
      const bar = (s, e, cls, inner, attrs = '', tag = 'i') => {
        const l = pos(s < a ? a : s), w = pos(e > b ? b : e, true) - l;
        return `<${tag} class="${cls}${s < a ? ' from-prev' : ''}${e > b ? ' to-next' : ''}" style="left:${l.toFixed(2)}%;width:${w.toFixed(2)}%" ${attrs}>${w > 14 ? inner : ''}</${tag}>`;
      };
      const inYear = list.filter((x) => x.s <= b && x.e >= a);
      const home = first <= b && homeTo >= a ? bar(first, homeTo, 'yr-home', '') : '';
      const days = sum(inYear, (x) => overlapDays(x, a, b));
      out += `<div class="yr"><div class="yr-head"><b>${y}</b><span>${days ? `в рейсе ${monthsText(Math.min(days, 366))}` : 'без рейсов'}</span></div>
        <div class="yr-track">${home}${inYear.map((x) => bar(x.s, x.e, `yr-bar${x.c.planned ? ' planned' : ''}`, `<span>${esc(voyageName(x.c))}</span>`,
          `type="button" data-action="edit-contract" data-id="${x.c.id}" aria-label="${esc(voyageName(x.c))}: ${fmtDate(x.c.start)} — ${fmtDate(x.c.end)}" title="${esc(voyageName(x.c))}: ${fmtDate(x.c.start)} — ${fmtDate(x.c.end)}"`, 'button')).join('')}
          ${y === curY ? `<i class="yr-today" style="left:${pos(t).toFixed(2)}%"></i>` : ''}</div>
        <div class="yr-months" aria-hidden="true">${MONTHS_SHORT.map((m, i) => `<span class="${y === curY && i === t.getMonth() ? 'now' : ''}">${m}</span>`).join('')}</div></div>`;
    }
    const hidden = Math.max(from, curY - 2) - from;
    return `${calendarLegend('<span class="legend-item"><i class="key today"></i>Сегодня</span>')}<div class="years">${out}</div>
      ${hidden > 0 ? `<button type="button" class="btn small ghost" data-action="all-years">${allYears ? 'Скрыть ранние годы' : `Показать ещё ${hidden} ${plural(hidden, 'год', 'года', 'лет')}`}</button>` : ''}`;
  }

  function contractRow(c) {
    const { s, e } = contractDates(c);
    const t = today();
    const days = s && e ? daysBetween(s, e) + 1 : null;
    const badge = c.planned ? (s <= t ? '<span class="badge warn">План, подтвердите</span>' : '<span class="badge plan">План</span>')
      : s > t ? '<span class="badge">Впереди</span>' : e && e < t ? '' : '<span class="badge sea">Сейчас</span>';
    return `<button type="button" class="item" data-action="edit-contract" data-id="${c.id}">
      <div class="item-main"><div class="item-title">${esc(voyageName(c))} ${badge}</div>
      <div class="item-sub">${fmtDate(c.start)} — ${fmtDate(c.end)}${days ? `, <span class="nowrap">${fmtDuration(days)}</span>` : ''}</div>
      <div class="item-sub">${[c.position, c.company].filter(Boolean).map(esc).join(', ')}</div></div>
      <div class="item-side">${num(c.salary) ? `<div class="item-value">${fmt(contractEarnings(c))}</div>
      <div class="item-sub">${fmt(num(c.salary), c.currency)} в месяц</div>` : ''}</div>
    </button>`;
  }

  function viewContracts() {
    const list = [...state.contracts].sort((a, b) => (a.start < b.start ? 1 : -1));
    const st = seaStatus();
    const seaDays = seaDaysTotal();
    const t = today();
    const done = state.contracts.filter((c) => { const d = contractDates(c); return !c.planned && d.s && d.s <= t; });
    const earned = sum(done, (c) => {
      const { s, e } = contractDates(c);
      const end = e && e < t ? e : t;
      return conv((num(c.salary) * (daysBetween(s, end) + 1)) / 30.4375, c.currency);
    });
    const avgSalary = done.length ? sum(done, (c) => conv(c.salary, c.currency)) / done.length : 0;

    return `
      <div class="actions">
        <button class="btn primary" data-action="planner">${icon('plan')} Планировщик рейсов</button>
        <button class="btn" data-action="add-contract">${icon('plus')} Добавить контракт</button></div>
      <div class="kpis">
        ${kpi('Сейчас', st.sea ? 'В рейсе' : 'Дома', st.sea ? (st.left != null ? `до дома ${st.left} дн.` : '') : st.ashore != null ? `${st.ashore} дн. после рейса` : '', 'hero')}
        ${kpi('Морской стаж', seaDays ? fmtDuration(seaDays) : '—', `${nf0.format(seaDays)} ${plural(seaDays, 'день', 'дня', 'дней')} в море`)}
        ${kpi('Заработано', fmt(earned), 'по ставкам контрактов')}
        ${kpi('Средняя зарплата', avgSalary ? fmt(avgSalary) : '—', 'в месяц')}
      </div>
      ${card('Хронология рейсов', 'нажмите на рейс, чтобы открыть его', chronicle())}
      ${card('Все контракты', '', list.length ? `<div class="list">${list.map(contractRow).join('')}</div>` : '<div class="empty-block">Здесь будет история ваших рейсов: судно, компания, должность, сроки и зарплата.</div>')}`;
  }

  function openContractForm(id, preset) {
    const c = id ? state.contracts.find((x) => x.id === id) : null;
    const last = [...state.contracts].sort((a, b) => (a.start < b.start ? 1 : -1))[0];
    const base = c || { currency: last ? last.currency : 'USD', company: last ? last.company : '', position: last ? last.position : '', ...preset };
    openForm({
      title: c ? (c.planned ? 'Плановый рейс' : 'Контракт') : preset ? 'Новый рейс в план' : 'Новый контракт',
      data: { ...base, planned: base.planned ? 'yes' : 'no' },
      fields: (v) => [
        { key: 'planned', label: 'Статус', type: 'select', rerender: true, full: true, options: [
          { value: 'no', label: 'Контракт подтверждён' }, { value: 'yes', label: 'Пока только план' }],
          hint: v.planned === 'yes' ? 'План не входит в стаж и заработок, пока вы его не подтвердите' : '' },
        { key: 'start', label: 'Начало рейса', type: 'date', required: true },
        { key: 'end', label: 'Окончание (план или факт)', type: 'date', required: true },
        { key: 'vessel', label: v.planned === 'yes' ? 'Судно, если известно' : 'Судно', placeholder: 'Например: MV Ocean Star', required: v.planned !== 'yes' },
        { key: 'position', label: 'Должность', placeholder: 'Например: Второй помощник' },
        { key: 'company', label: 'Компания / крюинг', full: true },
        { key: 'salary', label: 'Зарплата в месяц', type: 'money', curKey: 'currency', full: true },
        { key: 'note', label: 'Заметка', type: 'textarea', full: true },
      ],
      validate: (v) => (v.start && v.end && v.end < v.start ? 'Окончание не может быть раньше начала' : ''),
      onSave(v) {
        v.planned = v.planned === 'yes';
        let rec = c;
        if (c) Object.assign(c, v); else { rec = { id: uid(), ...v }; state.contracts.push(rec); }
        save();
        const me = contractDates(rec);
        const clash = voyages().find((x) => x.c !== rec && x.s <= me.e && x.e >= me.s);
        if (clash) toast(`Сохранено, но даты пересекаются с рейсом «${voyageName(clash.c)}» (${fmtDate(clash.c.start)} — ${fmtDate(clash.c.end)})`, 'error', 7000);
        else toast(v.planned ? 'Рейс добавлен в план' : 'Контракт сохранён');
      },
      onDelete: c ? () => { state.contracts = state.contracts.filter((x) => x !== c); save(); toast('Рейс удалён'); } : null,
    });
  }

  /* ---------- Планировщик рейсов ---------- */
  const PLAN_YEARS = 3;

  // Православная Пасха по григорианскому календарю (верно для 1900–2099)
  function easter(y) {
    const d = (19 * (y % 19) + 15) % 30, e = (2 * (y % 4) + 4 * (y % 7) - d + 34) % 7;
    const m = Math.floor((d + e + 114) / 31), day = ((d + e + 114) % 31) + 1;
    return new Date(y, m - 1, day + 13);
  }
  function occurrence(d, y) {
    if (d.easter) return easter(y);
    const x = parseDate(d.date);
    if (!x) return null;
    if (d.yearly) return new Date(y, x.getMonth(), Math.min(x.getDate(), dimOf(y, x.getMonth())));
    return x.getFullYear() === y ? x : null;
  }

  // Что в этот день: рейс, дом между рейсами или ещё не занятое время после последнего рейса
  function dayKind(d, list) {
    const x = list.find((v) => v.s <= d && v.e >= d);
    if (x) return { kind: 'sea', x };
    return { kind: list.some((v) => v.s > d) ? 'home' : 'free' };
  }
  function monthRuns(y, m, list) {
    const runs = [];
    for (let day = 1; day <= dimOf(y, m); day++) {
      const k = dayKind(new Date(y, m, day), list);
      const prev = runs[runs.length - 1];
      if (prev && prev.kind === k.kind && prev.x === k.x) prev.to = day;
      else runs.push({ ...k, from: day, to: day });
    }
    return runs;
  }
  function monthText(runs) {
    const sea = runs.filter((r) => r.kind === 'sea');
    if (!sea.length) return runs[0].kind === 'home' ? 'Дома' : '';
    if (sea.length === runs.length) return 'Рейс';
    const shore = runs.filter((r) => r.kind !== 'sea');
    if (runs[0].kind === 'sea') {
      const h = shore[0];
      if (h.kind === 'free') return `Рейс до ${runs[0].to}`;
      return runs[runs.length - 1].kind === 'sea' ? `Дома ${h.from}–${h.to}` : `Дома с ${h.from}`;
    }
    return runs[runs.length - 1].kind === 'sea' && sea.length === 1 ? `Рейс с ${sea[0].from}` : `Рейс ${sea[0].from}–${sea[0].to}`;
  }

  // Обычная длина рейса и отпуска — по прошлым контрактам
  function habits() {
    const real = voyages().filter((x) => !x.c.planned && x.e < today());
    const avg = (arr, def, max) => (arr.length ? Math.min(max, Math.max(1, Math.round(sum(arr) / arr.length / 30.4375))) : def);
    const gaps = real.slice(1).map((x, i) => daysBetween(real[i].e, x.s)).filter((n) => n > 0);
    return { sea: avg(real.map((x) => daysBetween(x.s, x.e) + 1), 6, 12), home: avg(gaps, 3, 10) };
  }
  function planDefaults(startAt) {
    const h = habits(), list = voyages(), t = today();
    const last = list.length ? list.reduce((a, x) => (x.e > a ? x.e : a), list[0].e) : null;
    let s = startAt || (last && last > addMonthsDate(t, -h.home) ? addDays(addMonthsDate(last, h.home), 1) : addMonthsDate(t, 1));
    if (s < t) s = t;
    const ref = [...list].reverse().find((x) => num(x.c.salary));
    return { planned: true, start: isoDate(s), end: isoDate(addDays(addMonthsDate(s, h.sea), -1)), company: '', salary: ref ? ref.c.salary : '', currency: ref ? ref.c.currency : 'USD' };
  }
  function planMonth(key) {
    const [y, m] = key.split('-').map(Number);
    const runs = monthRuns(y, m - 1, voyages());
    const sea = runs.filter((r) => r.kind === 'sea');
    if (sea.length) openContractForm(sea[sea.length - 1].x.c.id);
    else openContractForm(null, planDefaults(new Date(y, m - 1, 1)));
  }

  // Сдвигает рейс и все плановые рейсы после него: длина отпусков между ними сохраняется
  function shiftPlan(id, days) {
    const list = voyages();
    const me = list.find((x) => x.c.id === id);
    if (!me) return;
    const moving = list.filter((x) => x.c.planned && x.s >= me.s);
    const fixed = list.filter((x) => !moving.includes(x));
    const clash = moving.some((x) => fixed.some((f) => addDays(x.s, days) <= f.e && addDays(x.e, days) >= f.s));
    if (clash) { toast('Дальше сдвинуть нельзя: рейс наложится на соседний', 'error'); return; }
    if (days < 0 && addDays(me.s, days) < today()) { toast('Рейс нельзя сдвинуть в прошлое', 'error'); return; }
    moving.forEach((x) => { x.c.start = isoDate(addDays(x.s, days)); x.c.end = isoDate(addDays(x.e, days)); });
    save(); render();
  }

  function openPlanGenerator() {
    const list = voyages(), t = today(), h = habits();
    const fixed = list.filter((x) => !x.c.planned);
    const lastFixed = fixed.length ? fixed.reduce((a, x) => (x.e > a ? x.e : a), fixed[0].e) : null;
    const hasPlan = list.some((x) => x.c.planned && x.e >= t);
    const ref = [...list].reverse().find((x) => num(x.c.salary));
    let s0 = lastFixed && lastFixed > addMonthsDate(t, -h.home) ? addDays(addMonthsDate(lastFixed, h.home), 1) : addMonthsDate(t, 1);
    if (s0 < t) s0 = t;
    openForm({
      title: 'Составить график', submitLabel: 'Составить',
      data: { start: isoDate(s0), sea: h.sea, home: h.home, years: '3', salary: ref ? ref.c.salary : '', currency: ref ? ref.c.currency : 'USD' },
      fields: [
        { key: 'sea', label: 'Рейс, месяцев', type: 'number', required: true },
        { key: 'home', label: 'Дома, месяцев', type: 'number', required: true },
        { key: 'start', label: 'Начало ближайшего рейса', type: 'date', required: true },
        { key: 'years', label: 'На сколько вперёд', type: 'select', options: [{ value: '1', label: '1 год' }, { value: '2', label: '2 года' }, { value: '3', label: '3 года' }] },
        { key: 'salary', label: 'Ожидаемая зарплата в месяц', type: 'money', curKey: 'currency', full: true,
          hint: hasPlan ? 'Плановые рейсы, которые уже стоят в графике, заменятся новыми. Подтверждённые контракты останутся.' : 'Необязательно. Потом любой рейс можно сдвинуть или изменить.' },
      ],
      validate(v) {
        const s = parseDate(v.start);
        if (!(v.sea >= 0.5 && v.sea <= 24)) return 'Длина рейса — от половины месяца до 24 месяцев';
        if (!(v.home >= 0 && v.home <= 24)) return 'Время дома — от 0 до 24 месяцев';
        if (s < t) return 'Начало рейса не может быть в прошлом';
        if (lastFixed && s <= lastFixed) return `До ${fmtDate(isoDate(lastFixed))} уже есть подтверждённый контракт — выберите дату позже`;
        return '';
      },
      onSave(v) {
        const plus = (d, m) => addDays(addMonthsDate(d, Math.floor(m)), Math.round((m % 1) * 30));
        const limit = addMonthsDate(t, 12 * num(v.years));
        state.contracts = state.contracts.filter((c) => !c.planned || parseDate(c.end) < t);
        let s = parseDate(v.start), n = 0;
        while (s < limit && n < 80) {
          const e = addDays(plus(s, v.sea), -1);
          state.contracts.push({ id: uid(), planned: true, vessel: '', position: ref ? ref.c.position || '' : '', company: '', start: isoDate(s), end: isoDate(e), salary: v.salary, currency: v.currency, note: '' });
          s = plus(addDays(e, 1), v.home); n++;
        }
        save();
        toast(`График готов: ${n} ${plural(n, 'рейс', 'рейса', 'рейсов')}`);
      },
    });
  }

  function openDateForm(id) {
    const d = id ? state.dates.find((x) => x.id === id) : null;
    openForm({
      title: d ? 'Важная дата' : 'Новая важная дата',
      data: d || { yearly: true },
      fields: [
        { key: 'name', label: 'Название', placeholder: 'Например: День рождения дочери', full: true, required: true },
        ...(d && d.easter ? [] : [
          { key: 'date', label: 'Дата', type: 'date', full: true, required: true },
          { key: 'yearly', label: 'Повторяется каждый год', type: 'checkbox' }]),
      ],
      onSave(v) {
        if (d) Object.assign(d, v); else state.dates.push({ id: uid(), ...v });
        save(); toast('Дата сохранена');
      },
      onDelete: d ? () => { state.dates = state.dates.filter((x) => x !== d); save(); toast('Дата удалена'); } : null,
    });
  }

  function viewPlanner() {
    const t = today(), list = voyages(), y0 = t.getFullYear();
    const years = Array.from({ length: PLAN_YEARS + 1 }, (_, i) => y0 + i);
    const marks = years.flatMap((y) => state.dates.map((d) => ({ d, on: occurrence(d, y), y })).filter((o) => o.on));

    const yearBlock = (y) => {
      const from = y === y0 ? new Date(y, t.getMonth(), 1) : new Date(y, 0, 1), to = new Date(y, 11, 31);
      const sea = Math.min(daysBetween(from, to) + 1, sum(list, (x) => overlapDays(x, from, to)));
      const pay = sum(list, (x) => conv((num(x.c.salary) * overlapDays(x, from, to)) / 30.4375, x.c.currency));
      let home = 0;
      const tiles = [];
      for (let m = from.getMonth(); m < 12; m++) {
        const runs = monthRuns(y, m, list), dim = dimOf(y, m);
        home += sum(runs.filter((r) => r.kind === 'home'), (r) => r.to - r.from + 1);
        const text = monthText(runs);
        const ds = marks.filter((o) => o.y === y && o.on.getMonth() === m).sort((a, b) => a.on - b.on);
        const label = `${MONTHS_FULL[m]} ${y}: ${text || 'свободно, добавить рейс'}${ds.length ? `. ${ds.map((o) => `${o.on.getDate()} — ${o.d.name}`).join(', ')}` : ''}`;
        tiles.push(`<button type="button" class="mtile" data-action="plan-month" data-v="${y}-${pad2(m + 1)}" aria-label="${esc(label)}" title="${esc(label)}">
          ${runs.map((r) => `<i class="mt-fill ${r.kind}${r.x && r.x.c.planned ? ' planned' : ''}" style="left:${(((r.from - 1) / dim) * 100).toFixed(1)}%;width:${(((r.to - r.from + 1) / dim) * 100).toFixed(1)}%"></i>`).join('')}
          <span class="mt-name">${MONTHS_FULL[m]}</span>
          <span class="mt-text">${text || icon('plus')}</span>
          <span class="mt-dates">${ds.slice(0, ds.length > 2 ? 1 : 2).map((o) => `<em>${o.on.getDate()}</em>`).join('')}${ds.length > 2 ? `<em>+${ds.length - 1}</em>` : ''}</span></button>`);
      }
      const facts = [sea ? `в рейсе ${monthsText(sea)}` : '', home ? `дома ${monthsText(home)}` : '', pay ? `≈ ${fmt(pay)}` : ''].filter(Boolean).join(', ');
      return `<div class="plan-year"><div class="yr-head"><b>${y}</b><span>${facts || 'пока ничего не запланировано'}</span></div><div class="tiles">${tiles.join('')}</div></div>`;
    };

    const ahead = marks.filter((o) => o.on >= t).map((o) => ({ ...o, k: dayKind(o.on, list).kind }));
    const known = ahead.filter((o) => o.k !== 'free');
    const atHome = known.filter((o) => o.k === 'home').length;
    const cols = years.filter((y) => ahead.some((o) => o.y === y));
    const word = { sea: 'Рейс', home: 'Дома', free: '—' };
    const dateRows = [...state.dates].sort((a, b) => (occurrence(a, y0 + 1) || parseDate(a.date)) - (occurrence(b, y0 + 1) || parseDate(b.date)));
    const datesTable = dateRows.length && cols.length ? `<div class="dates" style="--cols:${cols.length}">
      <div class="dates-row dates-head"><span></span>${cols.map((y) => `<span>${y}</span>`).join('')}</div>
      ${dateRows.map((d) => `<button type="button" class="dates-row" data-action="edit-date" data-id="${d.id}">
        <span class="dates-name">${esc(d.name)}<small>${d.easter ? cols.map((y) => { const e = easter(y); return `${pad2(e.getDate())}.${pad2(e.getMonth() + 1)}`; }).join(', ') : dayMonth(parseDate(d.date)) + (d.yearly ? '' : ` ${parseDate(d.date).getFullYear()}`)}</small></span>
        ${cols.map((y) => { const o = ahead.find((x) => x.d === d && x.y === y); return `<span class="chip ${o ? o.k : 'none'}">${o ? word[o.k] : ''}</span>`; }).join('')}</button>`).join('')}</div>`
      : '<div class="empty-block">Добавьте дни рождения, годовщины и праздники — увидите, где вы будете в эти дни.</div>';

    const future = list.filter((x) => x.e >= t);
    const planList = future.length ? `<div class="plan-list">${future.map((x) => {
      const prev = [...list].reverse().find((p) => p.e < x.s);
      const gap = prev && x.s > t ? daysBetween(prev.e, x.s) - 1 : 0;
      return `${gap > 0 ? `<div class="gap">${icon('home')} Дома ${monthsText(gap)}</div>` : ''}<div class="plan-item">${contractRow(x.c)}
        ${x.c.planned && x.s > t ? `<div class="shift" role="group" aria-label="Сдвинуть рейс и все плановые после него"><button type="button" class="btn small" data-action="shift-plan" data-id="${x.c.id}" data-v="-7">${icon('prev')} На неделю раньше</button><button type="button" class="btn small" data-action="shift-plan" data-id="${x.c.id}" data-v="7">На неделю позже ${icon('next')}</button></div>` : ''}</div>`;
    }).join('')}</div>` : '<div class="empty-block">Нажмите «Составить график» — укажите, сколько месяцев вы в рейсе и сколько дома, и график построится сам.</div>';
    const hasPlan = list.some((x) => x.c.planned);

    return `
      <button type="button" class="btn small ghost back" data-action="planner" data-v="close">${icon('prev')} К контрактам</button>
      <div class="actions">
        <button class="btn primary" data-action="make-plan">${icon('plan')} Составить график</button>
        <button class="btn" data-action="add-plan">${icon('plus')} Добавить рейс</button></div>
      ${card('Календарь на 3 года', 'нажмите на месяц, чтобы добавить или изменить рейс', `${calendarLegend('<span class="legend-item"><i class="key date"></i>Важная дата</span>')}${years.map(yearBlock).join('')}`)}
      ${card('Важные даты', known.length ? `дома в ${atHome} из ${known.length} случаев` : 'где вы будете в эти дни', datesTable, `<button class="btn small" data-action="add-date">${icon('plus')} Добавить</button>`)}
      ${card('Рейсы и отпуска по порядку', hasPlan ? 'сдвиг переносит рейс и все плановые рейсы после него' : '', planList, hasPlan ? '<button class="btn small danger ghost" data-action="clear-plan">Очистить план</button>' : '')}`;
  }

  /* ---------- Имущество ---------- */
  function viewAssets() {
    const real = state.assets.filter((a) => a.kind === 'real');
    const mov = state.assets.filter((a) => a.kind === 'movable');
    const totReal = totalAssets(cur(), 'real'), totMov = totalAssets(cur(), 'movable'), totDebt = totalDebts(), totOwed = totalOwed();

    const assetRow = (a) => {
      const v = conv(a.value, a.currency);
      const bought = String(a.purchasePrice ?? '').trim() !== '' ? conv(a.purchasePrice, a.currency) : null;
      const change = bought != null ? v - bought : null;
      return `<button type="button" class="item" data-action="edit-asset" data-id="${a.id}">
        <div class="item-main"><div class="item-title">${esc(a.name || a.type)}</div>
        <div class="item-sub">${esc(a.type || '')}${a.purchaseDate ? ` · куплено ${fmtDate(a.purchaseDate)}` : ''}${a.note ? ` · ${esc(a.note)}` : ''}</div></div>
        <div class="item-side"><div class="item-value">${fmt(v)}</div>
        <div class="item-sub">${a.currency !== cur() ? fmt(num(a.value), a.currency) : ''}${change != null ? `${a.currency !== cur() ? ' · ' : ''}<span class="${tone(change)}">${fmtSigned(change)}</span> к цене покупки` : ''}</div></div>
      </button>`;
    };
    const section = (title, kind, items, total) => card(title, items.length ? `итого ${fmt(total)}` : '',
      items.length ? `<div class="list">${items.sort((a, b) => conv(b.value, b.currency) - conv(a.value, a.currency)).map(assetRow).join('')}</div>`
        : `<div class="empty-block">${kind === 'real' ? 'Квартира, дом, участок, гараж…' : 'Автомобиль, лодка, техника, украшения…'}</div>`,
      `<button class="btn small" data-action="add-asset" data-v="${kind}">${icon('plus')} Добавить</button>`);

    const debtRow = (d) => {
      const owed = isOwed(d);
      const due = parseDate(d.due);
      const overdue = due && due < today();
      const parts = [];
      if (num(d.payment)) parts.push(`${owed ? 'возвращают' : 'платёж'} ${fmt(num(d.payment), d.currency)} в месяц`);
      if (due) parts.push(overdue ? `<b class="neg">срок прошёл ${fmtDate(d.due)}</b>` : `вернуть до ${fmtDate(d.due)}`);
      if (d.note) parts.push(esc(d.note));
      return `<button type="button" class="item" data-action="edit-debt" data-id="${d.id}">
          <div class="item-main"><div class="item-title">${esc(d.name)}</div><div class="item-sub">${parts.join(' · ')}</div></div>
          <div class="item-side"><div class="item-value ${owed ? 'pos' : 'neg'}">${owed ? fmtSigned(conv(d.amount, d.currency)) : fmt(-conv(d.amount, d.currency))}</div><div class="item-sub">${d.currency !== cur() ? fmt(num(d.amount), d.currency) : ''}</div></div></button>`;
    };
    const debtCard = (dir) => {
      const owed = dir === 'owed';
      const items = owed ? owedToMe() : myDebts();
      const total = owed ? totOwed : totDebt;
      return card(owed ? 'Мне должны' : 'Я должен',
        items.length ? `итого ${fmt(total)} — ${owed ? 'прибавляются к капиталу' : 'вычитаются из капитала'}` : owed ? 'деньги, которые вы дали в долг' : 'кредиты, рассрочки, займы',
        items.length ? `<div class="list">${items.sort((a, b) => conv(b.amount, b.currency) - conv(a.amount, a.currency)).map(debtRow).join('')}</div>`
          : `<div class="empty-block">${owed ? 'Никто не должен. Если дадите кому-то в долг — запишите здесь, чтобы не забыть.' : 'Долгов нет — отлично!'}</div>`,
        `<button class="btn small" data-action="add-debt" data-v="${dir}">${icon('plus')} Добавить</button>`);
    };
    const debts = `<div class="grid-2">${debtCard('owe')}${debtCard('owed')}</div>`;

    later(() => {
      Charts.hbars($('#c-assets'), {
        items: state.assets.map((a) => ({ name: a.name || a.type, value: conv(a.value, a.currency), color: a.kind === 'real' ? S(1) : S(2) })),
        legend: [{ name: 'Недвижимое', color: S(1) }, { name: 'Движимое', color: S(2) }],
        fmt: (v) => fmt(v), share: true, empty: 'Добавьте имущество, чтобы увидеть диаграмму',
      });
      Charts.donut($('#c-assets-kind'), {
        items: [{ name: 'Недвижимое', value: totReal, color: S(1) }, { name: 'Движимое', value: totMov, color: S(2) }],
        fmt: (v) => fmt(v), fmtCenter: (v) => fmtCompact(v), centerLabel: 'имущество', empty: 'Нет имущества',
      });
    });

    return `
      <div class="kpis">
        ${kpi('Всё имущество', fmt(totReal + totMov), `${state.assets.length} ${plural(state.assets.length, 'объект', 'объекта', 'объектов')}`, 'hero')}
        ${kpi('Недвижимое', fmt(totReal), `${real.length} шт.`)}
        ${kpi('Движимое', fmt(totMov), `${mov.length} шт.`)}
        ${kpi('Я должен', totDebt ? `<span class="neg">${fmt(-totDebt)}</span>` : fmt(0), myDebts().length ? `платежи ${fmt(sum(myDebts(), (d) => conv(d.payment, d.currency)))} в месяц` : 'нет долгов')}
        ${kpi('Мне должны', totOwed ? `<span class="pos">${fmtSigned(totOwed)}</span>` : fmt(0), owedToMe().length ? `${owedToMe().length} ${plural(owedToMe().length, 'человек', 'человека', 'человек')}` : 'никто не должен')}
      </div>
      <div class="grid-2 asset-charts">
        ${card('Стоимость объектов', 'оценочная рыночная стоимость сейчас', chartBox('c-assets'))}
        ${card('Недвижимое и движимое', 'соотношение', chartBox('c-assets-kind'))}
      </div>
      <div class="grid-2">
        ${section('Недвижимое имущество', 'real', real, totReal)}
        ${section('Движимое имущество', 'movable', mov, totMov)}
      </div>
      ${debts}`;
  }

  function openAssetForm(id, kind) {
    const a = id ? state.assets.find((x) => x.id === id) : null;
    const k = a ? a.kind : kind || 'real';
    openForm({
      title: a ? 'Имущество' : k === 'real' ? 'Новая недвижимость' : 'Новое движимое имущество',
      data: a || { kind: k, type: ASSET_TYPES[k][0], currency: 'USD' },
      fields: (v) => [
        { key: 'kind', label: 'Вид имущества', type: 'select', rerender: true, options: [{ value: 'real', label: 'Недвижимое' }, { value: 'movable', label: 'Движимое' }] },
        { key: 'type', label: 'Тип', type: 'select', options: ASSET_TYPES[v.kind || 'real'].map((t) => ({ value: t, label: t })) },
        { key: 'name', label: 'Название', placeholder: v.kind === 'movable' ? 'Например: Toyota RAV4, 2019' : 'Например: Квартира в Одессе, 2 комн.', full: true, required: true },
        { key: 'value', label: 'Стоимость сейчас (оценка)', type: 'money', curKey: 'currency', full: true, required: true },
        { key: 'purchasePrice', label: 'Цена покупки', type: 'number', hint: 'в той же валюте, необязательно' },
        { key: 'purchaseDate', label: 'Дата покупки', type: 'date' },
        { key: 'note', label: 'Заметка', type: 'textarea', full: true },
      ],
      onSave(v) {
        if (!ASSET_TYPES[v.kind].includes(v.type)) v.type = ASSET_TYPES[v.kind][0];
        if (a) Object.assign(a, v); else state.assets.push({ id: uid(), ...v });
        save();
        toast('Имущество сохранено');
      },
      onDelete: a ? () => { state.assets = state.assets.filter((x) => x !== a); save(); toast('Удалено'); } : null,
    });
  }

  function openDebtForm(id, dir) {
    const d = id ? state.debts.find((x) => x.id === id) : null;
    const start = d ? (isOwed(d) ? 'owed' : 'owe') : dir === 'owed' ? 'owed' : 'owe';
    openForm({
      title: d ? (start === 'owed' ? 'Мне должны' : 'Мой долг') : start === 'owed' ? 'Кто-то должен мне' : 'Новый долг или кредит',
      data: d ? { ...d, direction: start } : { direction: start, currency: cur() },
      fields: (v) => {
        const owed = v.direction === 'owed';
        return [
          { key: 'direction', label: 'Кто кому должен', type: 'select', rerender: true, full: true, options: [
            { value: 'owe', label: 'Я должен (кредит, рассрочка, заём)' },
            { value: 'owed', label: 'Мне должны (дал в долг)' },
          ] },
          { key: 'name', label: owed ? 'Кто должен' : 'Название', placeholder: owed ? 'Например: Сергей, брат' : 'Например: Кредит на авто', full: true, required: true },
          { key: 'amount', label: owed ? 'Сколько ещё должны вернуть' : 'Сколько осталось выплатить', type: 'money', curKey: 'currency', full: true, required: true },
          { key: 'payment', label: owed ? 'Возвращают в месяц' : 'Платёж в месяц', type: 'number', hint: 'в той же валюте, необязательно' },
          { key: 'due', label: 'Вернуть до', type: 'date', hint: 'необязательно' },
          { key: 'note', label: 'Заметка', type: 'text', full: true },
        ];
      },
      onSave(v) {
        if (d) { Object.keys(d).forEach((k) => k !== 'id' && delete d[k]); Object.assign(d, v); } else state.debts.push({ id: uid(), ...v });
        save();
        toast('Сохранено');
      },
      onDelete: d ? () => { state.debts = state.debts.filter((x) => x !== d); save(); toast('Удалено'); } : null,
    });
  }

  /* ---------- Инвестиции ---------- */
  function viewInvest() {
    const total = totalInvest();
    const invested = sum(state.investments, (i) => invInvested(i));
    const profit = total - invested;
    const avgExp = avgMonthlyExpense();

    const invRow = (i) => {
      const c = invCalc(i);
      const v = conv(c.value, i.currency);
      const p = c.value - c.invested;
      let sub = '';
      if (i.type === 'crypto') sub = `${fmtNum(num(i.qty))} ${esc((i.symbol || '').toUpperCase())} × ${fmt(num(i.price), i.currency)}`;
      else if (i.type === 'deposit') {
        const end = c.dep.end;
        const ended = end && end < today();
        sub = `${fmtNum(num(i.rate))}% годовых · ${i.capitalization ? 'с капитализацией' : 'без капитализации'}${end ? ` · ${ended ? '<b class="neg">срок истёк</b> ' : 'до '}${fmtDate(isoDate(end))}` : ''}`;
        if (c.dep.atEnd && !ended) sub += ` · в конце срока ${fmt(c.dep.atEnd, i.currency)}`;
      } else sub = esc(i.note || '');
      const showProfit = c.invested > 0 && i.type !== 'cash';
      return `<button type="button" class="item" data-action="edit-inv" data-id="${i.id}">
        <div class="item-main"><div class="item-title">${esc(i.name || INV_TYPES[i.type].name)}</div><div class="item-sub">${sub}</div></div>
        <div class="item-side"><div class="item-value">${fmt(v)}</div>
        <div class="item-sub">${i.currency !== cur() ? fmt(c.value, i.currency) : ''}${showProfit ? `${i.currency !== cur() ? ' · ' : ''}<span class="${tone(p)}">${fmtSigned(conv(p, i.currency))} (${fmtSignedPct(p / c.invested)})</span>` : ''}</div></div>
      </button>`;
    };

    const groups = Object.entries(INV_TYPES).map(([type, meta]) => {
      const items = state.investments.filter((i) => i.type === type);
      if (!items.length) return '';
      const t = sum(items, (i) => invValue(i));
      return `<div class="inv-group"><div class="inv-group-head"><span><i class="legend-swatch" style="background:${meta.color}"></i>${meta.name}</span><b>${fmt(t)}</b></div>
        <div class="list">${items.sort((a, b) => invValue(b) - invValue(a)).map(invRow).join('')}</div></div>`;
    }).join('');

    later(() => {
      Charts.donut($('#c-inv'), {
        items: Object.entries(INV_TYPES).map(([type, meta]) => ({ name: meta.name, color: meta.color, value: sum(state.investments.filter((i) => i.type === type), (i) => invValue(i)) })),
        fmt: (v) => fmt(v), fmtCenter: (v) => fmtCompact(v), centerLabel: 'портфель', empty: 'Добавьте первую инвестицию',
      });
      const types = Object.keys(INV_TYPES).filter((t) => state.investments.some((i) => i.type === t));
      Charts.bars($('#c-inv-profit'), {
        labels: types.map((t) => INV_TYPES[t].short),
        titles: types.map((t) => INV_TYPES[t].name),
        series: [
          { name: 'Вложено', color: S(1), values: types.map((t) => sum(state.investments.filter((i) => i.type === t), (i) => invInvested(i))) },
          { name: 'Стоит сейчас', color: S(2), values: types.map((t) => sum(state.investments.filter((i) => i.type === t), (i) => invValue(i))) },
        ],
        fmt: (v) => fmt(v), fmtAxis, height: 240,
        extra: (ix) => {
          const t = types[ix];
          const its = state.investments.filter((i) => i.type === t);
          const d = sum(its, (i) => invValue(i)) - sum(its, (i) => invInvested(i));
          return `<div class="tt-sep"></div><div class="tt-row"><span class="n">Результат</span><b class="${tone(d)}">${fmtSigned(d)}</b></div>`;
        },
        empty: 'Добавьте первую инвестицию',
      });
    });

    const hasCrypto = state.investments.some((i) => i.type === 'crypto');
    return `
      <div class="section-head"><p class="lead">Раз в месяц обновите стоимость: курс крипты, остаток на счёте, стоимость акций. Проценты по депозитам считаются автоматически.</p>
        <div class="btn-row">${hasCrypto ? `<button class="btn" data-action="update-crypto">${icon('refresh')} Обновить цены крипты</button>` : ''}
        <button class="btn primary" data-action="add-inv">${icon('plus')} Добавить</button></div></div>
      <div class="kpis">
        ${kpi('Портфель сейчас', fmt(total), `${state.investments.length} ${plural(state.investments.length, 'позиция', 'позиции', 'позиций')}`, 'hero')}
        ${kpi('Вложено', fmt(invested), 'собственные деньги')}
        ${kpi('Доход / убыток', `<span class="${tone(profit)}">${fmtSigned(profit)}</span>`, invested ? fmtSignedPct(profit / invested) + ' к вложенному' : '')}
        ${kpi('Хватит на', avgExp ? `${nf0.format(Math.floor(total / avgExp))} мес.` : '—', avgExp ? `при расходах ${fmt(avgExp)} в месяц` : 'внесите расходы по месяцам')}
      </div>
      <div class="grid-2">
        ${card('Структура портфеля', 'по видам инвестиций', chartBox('c-inv'))}
        ${card('Вложено и стоимость сейчас', 'по видам инвестиций', chartBox('c-inv-profit'))}
      </div>
      ${card('Мои инвестиции', state.settings.cryptoUpdated && hasCrypto ? `цены крипты обновлены ${new Date(state.settings.cryptoUpdated).toLocaleString('ru-RU', { dateStyle: 'short', timeStyle: 'short' })}` : '',
        groups || '<div class="empty-block">Криптовалюта, банковские депозиты, акции, наличные сбережения — всё в одном месте.</div>')}`;
  }

  function openInvForm(id) {
    const inv = id ? state.investments.find((x) => x.id === id) : null;
    openForm({
      title: inv ? 'Инвестиция' : 'Новая инвестиция',
      data: inv || { type: 'crypto', currency: 'USD', symbol: 'BTC', capitalization: false },
      fields: (v) => {
        const f = [
          { key: 'type', label: 'Вид', type: 'select', rerender: true, full: true, options: Object.entries(INV_TYPES).map(([k, m]) => ({ value: k, label: m.name })) },
        ];
        if (v.type === 'crypto') f.push(
          { key: 'symbol', label: 'Монета (тикер)', placeholder: 'BTC', list: Object.keys(COINS), hint: 'BTC, ETH, USDT, SOL… — тогда цену можно обновить онлайн' },
          { key: 'name', label: 'Название / где хранится', placeholder: 'Например: Binance, холодный кошелёк' },
          { key: 'qty', label: 'Количество монет', type: 'number', required: true },
          { key: 'price', label: 'Цена 1 монеты сейчас', type: 'money', curKey: 'currency' },
          { key: 'invested', label: 'Сколько всего вложено', type: 'number', hint: 'в валюте цены — чтобы видеть доход', full: true },
        );
        else if (v.type === 'deposit') f.push(
          { key: 'name', label: 'Банк', placeholder: 'Например: ПриватБанк, maib', full: true, required: true },
          { key: 'principal', label: 'Сумма вклада', type: 'money', curKey: 'currency', full: true, required: true },
          { key: 'rate', label: 'Ставка, % годовых', type: 'number' },
          { key: 'term', label: 'Срок, месяцев', type: 'number' },
          { key: 'start', label: 'Дата открытия', type: 'date' },
          { key: 'capitalization', label: 'Проценты добавляются к вкладу (капитализация)', type: 'checkbox' },
        );
        else f.push(
          { key: 'name', label: 'Название', placeholder: v.type === 'cash' ? 'Например: Доллары дома, накопительный счёт' : v.type === 'stocks' ? 'Например: ETF S&P 500' : 'Например: золото, доля в бизнесе', full: true, required: true },
          { key: 'value', label: 'Стоимость сейчас', type: 'money', curKey: 'currency', full: true, required: true },
          ...(v.type === 'cash' ? [] : [{ key: 'invested', label: 'Сколько вложено', type: 'number', hint: 'в той же валюте, необязательно', full: true }]),
        );
        f.push({ key: 'note', label: 'Заметка', type: 'text', full: true });
        return f;
      },
      onSave(v) {
        if (v.type === 'crypto') { v.symbol = coinSymbol(v.symbol); if (!v.name) v.name = v.symbol; }
        if (inv) { Object.keys(inv).forEach((k) => k !== 'id' && delete inv[k]); Object.assign(inv, v); } else state.investments.push({ id: uid(), ...v });
        save();
        toast('Инвестиция сохранена');
      },
      onDelete: inv ? () => { state.investments = state.investments.filter((x) => x !== inv); save(); toast('Удалено'); } : null,
    });
  }

  /* ---------- Настройки ---------- */
  function viewSettings() {
    const r = state.settings.rates;
    const upd = state.settings.ratesUpdated ? new Date(state.settings.ratesUpdated).toLocaleString('ru-RU', { dateStyle: 'medium', timeStyle: 'short' }) : 'вручную';
    const themeOpt = (v, l) => `<button type="button" class="${state.settings.theme === v ? 'on' : ''}" data-action="set-theme" data-v="${v}">${l}</button>`;
    return `
      <div class="grid-2">
        ${card('Валюта отображения', 'все суммы пересчитываются в выбранную валюту', `${currencySwitch()}<p class="hint mt">Суммы вводятся в любой валюте — в каждой форме есть выбор: доллар, гривна или лей.</p>`)}
        ${card('Курсы валют', `обновлено: ${esc(upd)}`, `
          <form class="rates" id="ratesForm">
            <label class="field"><span>1 $ USD = ₴ гривен</span><input name="UAH" inputmode="decimal" value="${esc(r.UAH)}"></label>
            <label class="field"><span>1 $ USD = L леев</span><input name="MDL" inputmode="decimal" value="${esc(r.MDL)}"></label>
          </form>
          <div class="btn-row mt"><button class="btn primary" data-action="save-rates">Сохранить курсы</button><button class="btn" data-action="update-rates">${icon('refresh')} Загрузить из интернета</button></div>
          <p class="hint mt">Без интернета (например, в рейсе) просто введите курс вручную. Для пересчёта используется текущий курс.</p>`)}
        ${card('Обновление приложения', `у вас версия ${APP_VERSION}`, `
          <div class="btn-row"><button class="btn" data-action="check-update">${icon('refresh')} Проверить обновления</button><button class="btn" data-action="hard-reload">Перезагрузить приложение</button></div>
          <p class="hint mt">Приложение само проверяет обновления при запуске и при возвращении в него. Ваши данные при обновлении не теряются.</p>`)}
        ${card('Оформление', '', `<div class="seg">${themeOpt('auto', 'Как в системе')}${themeOpt('light', 'Светлая')}${themeOpt('dark', 'Тёмная')}</div>`)}
        ${card('Резервная копия', 'данные хранятся только в этом браузере', `
          <div class="btn-row"><button class="btn primary" data-action="export">Сохранить копию (файл)</button><button class="btn" data-action="import">Загрузить из файла</button></div>
          <p class="hint mt">Делайте копию раз в месяц и храните её в облаке или отправьте себе в мессенджер — так данные не потеряются при смене телефона.</p>
          <input type="file" id="importFile" accept="application/json,.json" hidden>`)}
        ${card('Пример и очистка', '', `
          <div class="btn-row"><button class="btn" data-action="demo">Загрузить пример данных</button><button class="btn danger" data-action="reset">Удалить все данные</button></div>
          <p class="hint mt">Пример заменит текущие данные — сначала сохраните копию, если уже что-то вносили.</p>`)}
        ${card('Как пользоваться', `версия приложения ${APP_VERSION}`, `<ol class="steps small">
          <li>В начале месяца откройте «Доходы и расходы» → «Внести месяц». Укажите итоговые суммы за прошлый месяц.</li>
          <li>Обновите стоимость инвестиций и имущества, если она изменилась.</li>
          <li>Капитал на «Обзоре» сохраняется автоматически раз в месяц — так строится график роста.</li>
          <li>Сделайте резервную копию.</li>
          <li>Будущие рейсы и отпуска планируйте в «Контракты» → «Планировщик рейсов».</li></ol>`)}
      </div>`;
  }

  /* ================= Модальные окна и формы ================= */
  let modalApi = null;
  function openModal({ title, body, wide, canDelete, submitLabel = 'Сохранить', onMount }) {
    const root = $('#modal-root');
    root.innerHTML = `<div class="modal-backdrop"><div class="modal ${wide ? 'wide' : ''}" role="dialog" aria-modal="true" aria-labelledby="mtitle">
      <div class="modal-head"><h2 id="mtitle">${title}</h2><button type="button" class="icon-btn" data-mclose aria-label="Закрыть">${icon('close')}</button></div>
      <form class="modal-body" id="mform" novalidate autocomplete="off">${body}</form>
      <div class="modal-foot">${canDelete ? '<button type="button" class="btn danger ghost" data-mdelete>Удалить</button>' : ''}<span class="spacer"></span>
        <button type="button" class="btn" data-mclose>Отмена</button><button type="submit" form="mform" class="btn primary">${submitLabel}</button></div>
    </div></div>`;
    document.body.classList.add('modal-open');
    const form = $('#mform');
    modalApi = onMount(form) || {};
    const backdrop = $('.modal-backdrop', root);
    backdrop.addEventListener('pointerdown', (e) => { backdrop._down = e.target === backdrop; });
    backdrop.addEventListener('click', (e) => { if (e.target === backdrop && backdrop._down) closeModal(); });
    $$('[data-mclose]', root).forEach((b) => b.addEventListener('click', closeModal));
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      if (modalApi.submit && modalApi.submit() !== false) { closeModal(); render(); }
    });
    const del = $('[data-mdelete]', root);
    if (del) del.addEventListener('click', () => {
      if (confirm('Удалить запись? Это действие нельзя отменить.')) { modalApi.remove(); closeModal(); render(); }
    });
    const first = $('input:not([type=hidden]):not([type=checkbox]), select', form);
    if (first && window.matchMedia('(pointer: fine)').matches) first.focus();
  }
  function closeModal() {
    $('#modal-root').innerHTML = '';
    document.body.classList.remove('modal-open');
    modalApi = null;
  }

  function fieldHTML(f, values) {
    const v = values[f.key] ?? f.default ?? '';
    const cls = `field ${f.full ? 'full' : ''}`;
    const id = 'f_' + f.key;
    const hint = f.hint ? `<small class="hint">${f.hint}</small>` : '';
    const req = f.required ? ' <em class="req">*</em>' : '';
    switch (f.type) {
      case 'select':
        return `<label class="${cls}"><span>${f.label}</span><select id="${id}" name="${f.key}" ${f.rerender ? 'data-rerender' : ''}>${f.options.map((o) => `<option value="${esc(o.value)}" ${String(o.value) === String(v) ? 'selected' : ''}>${esc(o.label)}</option>`).join('')}</select>${hint}</label>`;
      case 'money':
        return `<div class="${cls}"><label for="${id}">${f.label}${req}</label><div class="money"><input id="${id}" name="${f.key}" inputmode="decimal" placeholder="0" value="${esc(v)}"><select name="${f.curKey}" aria-label="Валюта">${curOptions(values[f.curKey] || cur())}</select></div>${hint}</div>`;
      case 'checkbox':
        return `<label class="check field full"><input type="checkbox" name="${f.key}" ${v ? 'checked' : ''}><span>${f.label}</span></label>`;
      case 'textarea':
        return `<label class="${cls}"><span>${f.label}</span><textarea id="${id}" name="${f.key}" rows="2">${esc(v)}</textarea>${hint}</label>`;
      default: {
        const type = f.type === 'number' ? 'text' : f.type || 'text';
        const list = f.list ? `<datalist id="${id}_list">${f.list.map((x) => `<option value="${esc(x)}">`).join('')}</datalist>` : '';
        return `<label class="${cls}"><span>${f.label}${req}</span><input id="${id}" type="${type}" name="${f.key}" ${f.type === 'number' ? 'inputmode="decimal"' : ''} ${f.list ? `list="${id}_list"` : ''} placeholder="${esc(f.placeholder || (f.type === 'number' ? '0' : ''))}" value="${esc(v)}">${list}${hint}</label>`;
      }
    }
  }

  function openForm({ title, fields, data = {}, onSave, onDelete, validate, submitLabel }) {
    let values = JSON.parse(JSON.stringify(data));
    const list = () => (typeof fields === 'function' ? fields(values) : fields);
    const body = () => `<div class="form-grid">${list().map((f) => fieldHTML(f, values)).join('')}</div>`;
    const collect = (form) => {
      const out = {};
      list().forEach((f) => {
        const el = form.elements[f.key];
        if (!el) return;
        if (f.type === 'checkbox') out[f.key] = el.checked;
        else if (f.type === 'number' || f.type === 'money') { const s = el.value.trim(); out[f.key] = s === '' ? '' : num(s); }
        else out[f.key] = el.value.trim();
        if (f.curKey) out[f.curKey] = form.elements[f.curKey].value;
      });
      return out;
    };
    openModal({
      title, body: body(), canDelete: !!onDelete, submitLabel,
      onMount(form) {
        form.addEventListener('change', (e) => {
          if (e.target.hasAttribute('data-rerender')) {
            values = { ...values, ...collect(form) };
            form.innerHTML = body();
          }
        });
        return {
          submit() {
            values = { ...values, ...collect(form) };
            const missing = list().find((f) => f.required && (values[f.key] === '' || values[f.key] == null));
            if (missing) { toast(`Заполните поле «${missing.label}»`, 'error'); const el = form.elements[missing.key]; if (el) el.focus(); return false; }
            const err = validate && validate(values);
            if (err) { toast(err, 'error', 5000); return false; }
            // Сохраняем только поля текущей формы (и вид), чтобы не тянуть лишнее при смене типа
            const clean = {};
            list().forEach((f) => { clean[f.key] = values[f.key]; if (f.curKey) clean[f.curKey] = values[f.curKey]; });
            onSave(clean);
            return true;
          },
          remove: onDelete,
        };
      },
    });
  }

  /* ================= Сеть: курсы и цены ================= */
  async function fetchJSON(url, ms = 10000) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), ms);
    try {
      const res = await fetch(url, { signal: ctrl.signal });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      return await res.json();
    } finally {
      clearTimeout(timer);
    }
  }

  async function updateRates(silent) {
    try {
      const data = await fetchJSON('https://open.er-api.com/v6/latest/USD');
      if (!data || !data.rates || !data.rates.UAH || !data.rates.MDL) throw new Error('bad data');
      state.settings.rates = { USD: 1, UAH: +data.rates.UAH.toFixed(4), MDL: +data.rates.MDL.toFixed(4) };
      state.settings.ratesUpdated = new Date().toISOString();
      state.settings.autoRates = true;
      save();
      render();
      if (!silent) toast(`Курсы обновлены: 1 $ = ${fmtNum(state.settings.rates.UAH)} ₴ = ${fmtNum(state.settings.rates.MDL)} L`);
    } catch (e) {
      if (!silent) toast('Не удалось загрузить курсы — нет интернета? Введите курс вручную.', 'error');
    }
  }

  // Названия монет, которые люди часто пишут вместо тикера
  const COIN_ALIASES = {
    BITCOIN: 'BTC', 'БИТКОИН': 'BTC', 'БИТКОЙН': 'BTC', 'БИТОК': 'BTC', XBT: 'BTC',
    ETHEREUM: 'ETH', ETHER: 'ETH', 'ЭФИР': 'ETH', 'ЭФИРИУМ': 'ETH', 'ЕФІР': 'ETH',
    TETHER: 'USDT', 'ТЕЗЕР': 'USDT', 'USD COIN': 'USDC', BINANCE: 'BNB', 'BINANCE COIN': 'BNB',
    SOLANA: 'SOL', 'СОЛАНА': 'SOL', RIPPLE: 'XRP', TONCOIN: 'TON', 'ТОН': 'TON', CARDANO: 'ADA',
    DOGECOIN: 'DOGE', 'ДОГИКОИН': 'DOGE', TRON: 'TRX', LITECOIN: 'LTC', 'ЛАЙТКОИН': 'LTC', POLKADOT: 'DOT',
  };
  function coinSymbol(raw) {
    let x = String(raw || '').trim().toUpperCase().replace(/\s+/g, ' ');
    x = x.replace(/[\s_\-(]*(TRC|ERC|BEP|SPL)[\s-]?20\)?$/, '').trim(); // USDT TRC20 → USDT
    return COIN_ALIASES[x] || x;
  }

  // Цена 1 монеты в долларах: пробуем несколько бесплатных сервисов по очереди
  const PRICE_SOURCES = [
    { name: 'Coinbase', url: (c) => `https://api.coinbase.com/v2/exchange-rates?currency=${c}`, read: (d) => d && d.data && d.data.rates && +d.data.rates.USD },
    { name: 'Binance', skip: (c) => c === 'USDT', url: (c) => `https://api.binance.com/api/v3/ticker/price?symbol=${c}USDT`, read: (d) => d && +d.price },
    { name: 'CryptoCompare', url: (c) => `https://min-api.cryptocompare.com/data/price?fsym=${c}&tsyms=USD`, read: (d) => d && +d.USD },
    { name: 'CoinGecko', skip: (c) => !COINS[c], url: (c) => `https://api.coingecko.com/api/v3/simple/price?ids=${COINS[c]}&vs_currencies=usd`, read: (d, c) => d && d[COINS[c]] && +d[COINS[c]].usd },
  ];
  async function coinPrice(sym) {
    let reached = false; // хоть один сервис ответил (значит интернет есть)
    for (const src of PRICE_SOURCES) {
      if (src.skip && src.skip(sym)) continue;
      try {
        const res = await fetch(src.url(encodeURIComponent(sym)), { signal: AbortSignal.timeout ? AbortSignal.timeout(8000) : undefined });
        reached = true;
        if (!res.ok) continue;
        const p = src.read(await res.json(), sym);
        if (p > 0 && isFinite(p)) return { price: p, source: src.name };
      } catch (e) { /* сервис недоступен — пробуем следующий */ }
    }
    return { price: null, reached };
  }

  async function updateCrypto() {
    const items = state.investments.filter((i) => i.type === 'crypto');
    const noSymbol = items.filter((i) => !coinSymbol(i.symbol));
    const withSymbol = items.filter((i) => coinSymbol(i.symbol));
    if (!withSymbol.length) { toast('У монет не указан тикер (BTC, ETH, USDT…). Откройте монету и заполните поле «Монета».', 'error', 6000); return; }
    if (!navigator.onLine) { toast('Нет подключения к интернету. Цены можно ввести вручную.', 'error', 5000); return; }
    const btn = $('[data-action="update-crypto"]');
    if (btn) { btn.disabled = true; btn.lastChild.textContent = ' Загружаю цены…'; }
    const syms = [...new Set(withSymbol.map((i) => coinSymbol(i.symbol)))];
    const results = Object.fromEntries(await Promise.all(syms.map(async (c) => [c, await coinPrice(c)])));
    const ok = [], failed = [];
    withSymbol.forEach((i) => {
      const c = coinSymbol(i.symbol);
      const r = results[c];
      if (r.price) {
        if (i.currency && i.currency !== 'USD' && num(i.invested)) i.invested = toUSD(i.invested, i.currency);
        i.symbol = c; i.price = r.price; i.currency = 'USD';
        if (!ok.includes(c)) ok.push(c);
      } else if (!failed.includes(c)) failed.push(c);
    });
    if (ok.length) { state.settings.cryptoUpdated = new Date().toISOString(); save(); }
    render();
    const nobody = failed.length && !ok.length && syms.every((c) => !results[c].reached);
    if (nobody) toast('Сервисы цен недоступны: нет интернета, или их блокирует VPN / блокировщик рекламы. Попробуйте позже или введите цену вручную.', 'error', 8000);
    else if (failed.length) toast(`${ok.length ? `Обновлено: ${ok.join(', ')}. ` : ''}Не нашлась цена для: ${failed.join(', ')} — проверьте тикер монеты или введите цену вручную.`, 'error', 8000);
    else toast(`Цены обновлены: ${ok.join(', ')}${noSymbol.length ? ` (у ${noSymbol.length} монет не указан тикер)` : ''}`, '', 4000);
  }

  /* ================= Резервная копия ================= */
  async function exportData() {
    const name = `morskoy-budget-${isoDate(new Date())}.json`;
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    // На телефоне открываем меню «Поделиться»: «Сохранить в Файлы», Telegram, почта и т. д.
    try {
      const file = new File([blob], name, { type: 'application/json' });
      if (window.matchMedia('(pointer: coarse)').matches && navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({ files: [file], title: 'Морской бюджет — резервная копия' });
        toast('Резервная копия готова');
        return;
      }
    } catch (e) {
      if (e && e.name === 'AbortError') return; // пользователь закрыл меню
    }
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = name;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
    toast('Файл резервной копии сохранён');
  }
  function importData(file) {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const data = JSON.parse(reader.result);
        if (!data || typeof data !== 'object' || !Array.isArray(data.months)) throw new Error('format');
        if (!confirm('Заменить текущие данные данными из файла?')) return;
        state = normalize(data);
        save();
        applyTheme();
        render();
        toast('Данные загружены');
      } catch (e) {
        toast('Это не похоже на файл резервной копии «Морского бюджета»', 'error');
      }
    };
    reader.readAsText(file);
  }

  /* ================= Пример данных ================= */
  function demoState() {
    const s = DEFAULT_STATE();
    s.settings = { ...state.settings };
    let seed = 11;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const r100 = (a, b) => Math.round((a + rnd() * (b - a)) / 100) * 100;
    s.contracts = [
      { id: uid(), vessel: 'MV Atlantic Spirit', position: 'Второй помощник', company: 'Oceanic Crew Ltd', start: '2025-01-12', end: '2025-06-28', salary: 6200, currency: 'USD', note: '' },
      { id: uid(), vessel: 'MV Nordic Breeze', position: 'Второй помощник', company: 'Baltic Marine Management', start: '2025-10-04', end: '2026-03-22', salary: 6500, currency: 'USD', note: '' },
      { id: uid(), vessel: 'MT Danube Star', position: 'Старший помощник', company: 'Danube Shipping Co', start: '2026-07-18', end: '2027-01-20', salary: 8900, currency: 'USD', note: 'Контракт 6 месяцев ±1' },
      { id: uid(), planned: true, vessel: '', position: 'Старший помощник', company: '', start: '2027-05-05', end: '2027-11-04', salary: 8900, currency: 'USD', note: '' },
      { id: uid(), planned: true, vessel: '', position: 'Старший помощник', company: '', start: '2028-02-05', end: '2028-08-04', salary: 9200, currency: 'USD', note: '' },
      { id: uid(), planned: true, vessel: '', position: 'Старший помощник', company: '', start: '2028-11-05', end: '2029-05-04', salary: 9200, currency: 'USD', note: '' },
      { id: uid(), planned: true, vessel: '', position: 'Старший помощник', company: '', start: '2029-08-05', end: '2030-02-04', salary: 9200, currency: 'USD', note: '' },
    ];
    s.dates.push(
      { id: uid(), name: 'День рождения жены', date: '1990-05-12', yearly: true },
      { id: uid(), name: 'Годовщина свадьбы', date: '2016-09-20', yearly: true },
    );
    const keys = monthRange('2025-01', addMonths(monthKey(), -1));
    keys.forEach((k) => {
      const [y, m] = k.split('-').map(Number);
      const ms = new Date(y, m - 1, 1), me = new Date(y, m, 0), dim = me.getDate();
      let salary = 0, seaDays = 0;
      s.contracts.filter((c) => !c.planned).forEach((c) => {
        const cs = parseDate(c.start), ce = parseDate(c.end);
        const a = cs > ms ? cs : ms, b = ce < me ? ce : me;
        if (b >= a) { const d = daysBetween(a, b) + 1; seaDays += d; salary += (c.salary * d) / dim; }
      });
      const sea = seaDays > dim / 2;
      const nextStart = s.contracts.some((c) => c.start.slice(0, 7) === addMonths(k, 1));
      const winter = [11, 12, 1, 2, 3].includes(m);
      s.months.push({
        id: k, status: sea ? 'sea' : 'shore', incomeCur: 'USD', expenseCur: 'UAH',
        income: {
          salary: Math.round(salary / 10) * 10,
          ...(k >= '2026-02' ? { passive: Math.round(35 + rnd() * 25) } : {}),
          ...(!sea && rnd() < 0.3 ? { other: r100(200, 600) } : {}),
        },
        expense: {
          total: r100(52000, 64000) + (winter ? 4500 : 0) + (sea ? 0 : r100(30000, 50000)) + (nextStart ? r100(18000, 28000) : 0) + (rnd() < 0.3 ? r100(4000, 12000) : 0),
        },
        note: k === '2025-08' ? 'Отпуск с семьёй' : k === '2026-06' ? 'Медкомиссия, продление сертификатов' : '',
      });
    });
    s.assets = [
      { id: uid(), kind: 'real', type: 'Квартира', name: 'Квартира в Одессе, 2 комн.', value: 68000, currency: 'USD', purchasePrice: 52000, purchaseDate: '2021-05-20', note: '' },
      { id: uid(), kind: 'real', type: 'Земельный участок', name: 'Участок под Кишинёвом', value: 210000, currency: 'MDL', purchasePrice: 180000, purchaseDate: '2023-08-01', note: '10 соток' },
      { id: uid(), kind: 'movable', type: 'Автомобиль', name: 'Toyota RAV4, 2019', value: 21500, currency: 'USD', purchasePrice: 26000, purchaseDate: '2022-03-10', note: '' },
      { id: uid(), kind: 'movable', type: 'Техника и электроника', name: 'Ноутбук, телефон, техника', value: 65000, currency: 'UAH', purchasePrice: '', purchaseDate: '', note: '' },
    ];
    s.debts = [
      { id: uid(), direction: 'owe', name: 'Рассрочка за ремонт', amount: 48000, currency: 'UAH', payment: 8000, due: '2027-05-01', note: '' },
      { id: uid(), direction: 'owed', name: 'Сергей (одолжил на машину)', amount: 1500, currency: 'USD', payment: '', due: '2027-03-01', note: '' },
    ];
    s.investments = [
      { id: uid(), type: 'crypto', symbol: 'BTC', name: 'Binance', qty: 0.15, price: 95000, currency: 'USD', invested: 9800, note: '' },
      { id: uid(), type: 'crypto', symbol: 'ETH', name: 'Холодный кошелёк', qty: 2.5, price: 3400, currency: 'USD', invested: 7200, note: '' },
      { id: uid(), type: 'crypto', symbol: 'USDT', name: 'Резерв в USDT', qty: 3000, price: 1, currency: 'USD', invested: 3000, note: '' },
      { id: uid(), type: 'deposit', name: 'Депозит в долларах', principal: 10000, currency: 'USD', rate: 4.5, term: 12, start: '2026-01-15', capitalization: false, note: '' },
      { id: uid(), type: 'deposit', name: 'Депозит в гривне', principal: 200000, currency: 'UAH', rate: 14, term: 12, start: '2026-04-01', capitalization: true, note: '' },
      { id: uid(), type: 'stocks', name: 'ETF S&P 500', value: 7200, invested: 6000, currency: 'USD', note: '' },
      { id: uid(), type: 'cash', name: 'Наличные доллары дома', value: 5000, currency: 'USD', note: '' },
    ];
    return s;
  }

  function loadDemo() {
    if ((state.months.length || state.assets.length || state.investments.length) && !confirm('Пример заменит ваши текущие данные. Продолжить?')) return;
    state = demoState();
    // история капитала для примера: плавный рост к текущему значению
    const a = totalAssets('USD'), i = totalInvest('USD'), d = totalDebts('USD'), r = totalOwed('USD');
    let seed = 5;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const keys = monthRange('2025-01', addMonths(monthKey(), -1));
    keys.forEach((k, ix) => {
      const p = ix / keys.length;
      state.snapshots[k] = { a: Math.round(a * (1.04 - 0.04 * p)), i: Math.round(i * (0.35 + 0.65 * p) * (1 + (rnd() - 0.5) * 0.08)), r: ix >= keys.length - 6 ? Math.round(r) : 0, d: Math.round(d * (2.2 - 1.2 * p)) };
    });
    save();
    ui.period = '12m';
    render();
    toast('Загружен пример — посмотрите все вкладки');
  }

  /* ================= Тема ================= */
  const isDark = () => {
    const t = state.settings.theme;
    return t === 'dark' || (t !== 'light' && window.matchMedia('(prefers-color-scheme: dark)').matches);
  };
  function applyTheme() {
    const t = state.settings.theme;
    if (t === 'light' || t === 'dark') document.documentElement.dataset.theme = t;
    else delete document.documentElement.dataset.theme;
    const meta = $('meta[name="theme-color"]');
    if (meta) meta.content = isDark() ? '#08131a' : '#e9eef0';
  }

  /* ================= События ================= */
  document.addEventListener('click', (e) => {
    const el = e.target.closest('[data-action]');
    if (!el || el.closest('#modal-root')) return;
    const { action, v, id } = el.dataset;
    switch (action) {
      case 'tab':
        ui.tab = v; planner = false; persistUi();
        history.replaceState(null, '', '#' + v);
        render(); window.scrollTo(0, 0); break;
      case 'currency': state.settings.currency = v; save(); render(); break;
      case 'period': ui.period = v; persistUi(); render(); break;
      case 'add-month': openMonthForm(); break;
      case 'edit-month': openMonthForm(id); break;
      case 'add-contract': openContractForm(); break;
      case 'planner':
        ui.tab = 'contracts'; planner = v !== 'close'; persistUi();
        history.replaceState(null, '', '#contracts');
        render(); window.scrollTo(0, 0); break;
      case 'all-years': allYears = !allYears; render(); break;
      case 'plan-month': planMonth(v); break;
      case 'add-plan': openContractForm(null, planDefaults()); break;
      case 'make-plan': openPlanGenerator(); break;
      case 'clear-plan':
        if (confirm('Убрать из графика все плановые рейсы? Подтверждённые контракты останутся.')) {
          state.contracts = state.contracts.filter((c) => !c.planned);
          save(); render(); toast('План очищен');
        }
        break;
      case 'shift-plan': shiftPlan(id, +v); break;
      case 'add-date': openDateForm(); break;
      case 'edit-date': openDateForm(id); break;
      case 'edit-contract': openContractForm(id); break;
      case 'add-asset': openAssetForm(null, v); break;
      case 'edit-asset': openAssetForm(id); break;
      case 'add-debt': openDebtForm(null, v); break;
      case 'edit-debt': openDebtForm(id); break;
      case 'add-inv': openInvForm(); break;
      case 'edit-inv': openInvForm(id); break;
      case 'update-crypto': updateCrypto(); break;
      case 'update-rates': updateRates(false); break;
      case 'save-rates': {
        const f = $('#ratesForm');
        const uah = num(f.elements.UAH.value), mdl = num(f.elements.MDL.value);
        if (uah <= 0 || mdl <= 0) { toast('Курс должен быть больше нуля', 'error'); break; }
        state.settings.rates = { USD: 1, UAH: uah, MDL: mdl };
        state.settings.ratesUpdated = null;
        state.settings.autoRates = false;
        save(); render(); toast('Курсы сохранены'); break;
      }
      case 'export': exportData(); break;
      case 'check-update': checkForUpdate(true); break;
      case 'hard-reload': reloadFresh(String(Date.now())); break;
      case 'import': $('#importFile').click(); break;
      case 'demo': loadDemo(); break;
      case 'reset':
        if (confirm('Удалить ВСЕ данные? Сначала рекомендуем сохранить резервную копию.') && confirm('Точно удалить? Восстановить будет нельзя.')) {
          const settings = state.settings;
          state = DEFAULT_STATE();
          state.settings = settings;
          save(); render(); toast('Все данные удалены');
        }
        break;
      case 'set-theme': state.settings.theme = v; save(); applyTheme(); render(); break;
      case 'theme': state.settings.theme = isDark() ? 'light' : 'dark'; save(); applyTheme(); render(); break;
    }
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && modalApi) closeModal();
    if (e.key === 'Enter' && e.target.matches('tr[data-action]')) e.target.click();
  });
  document.addEventListener('change', (e) => {
    if (e.target.id === 'importFile' && e.target.files[0]) { importData(e.target.files[0]); e.target.value = ''; }
  });
  document.addEventListener('pointerdown', (e) => {
    if (!e.target.closest('.chart')) Charts.hideTip();
  });
  window.addEventListener('scroll', () => Charts.hideTip(), { passive: true });
  let lastW = window.innerWidth, rt;
  window.addEventListener('resize', () => {
    clearTimeout(rt);
    rt = setTimeout(() => { if (window.innerWidth !== lastW) { lastW = window.innerWidth; drawCharts(); } }, 150);
  });
  window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => { applyTheme(); render(); });

  /* ================= Обновление приложения ================= */
  // Приложение на экране «Домой» iPhone хранит старую копию страницы и не имеет кнопки «обновить».
  // Поэтому сверяем версию с файлом version.json на сайте и при необходимости
  // перезагружаем страницу по новому адресу (?v=…), который точно не лежит в кэше.
  function reloadFresh(v) {
    location.replace(location.pathname + '?v=' + encodeURIComponent(v) + location.hash);
  }
  function showUpdateBar(v) {
    let bar = $('#updateBar');
    if (!bar) {
      bar = document.createElement('div');
      bar.id = 'updateBar';
      bar.className = 'update-bar';
      document.body.appendChild(bar);
    }
    bar.innerHTML = `<span>Вышла новая версия приложения (${esc(v)})</span><button type="button" class="btn small primary">Обновить</button>`;
    bar.querySelector('button').addEventListener('click', () => reloadFresh(v));
  }
  let checking = false;
  async function checkForUpdate(manual) {
    if (checking || location.protocol === 'file:') {
      if (manual && location.protocol === 'file:') toast('Файл открыт с компьютера — обновления приходят только на сайте.');
      return;
    }
    checking = true;
    try {
      const res = await fetch('version.json?t=' + Date.now(), { cache: 'no-store' });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const v = String((await res.json()).version || '');
      if (!v || v === APP_VERSION) {
        if (manual) toast(`У вас последняя версия — ${APP_VERSION}`);
        return;
      }
      // Без открытых форм обновляемся сразу (один раз на версию, чтобы не зациклиться), иначе — предлагаем
      let tried = null;
      try { tried = sessionStorage.getItem('seafin-update-tried'); sessionStorage.setItem('seafin-update-tried', v); } catch (e) { /* ignore */ }
      if ((manual || tried !== v) && !modalApi) reloadFresh(v);
      else showUpdateBar(v);
    } catch (e) {
      if (manual) toast('Не удалось проверить обновления — нет интернета?', 'error');
    } finally {
      checking = false;
    }
  }
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && navigator.onLine) checkForUpdate(false);
  });

  /* ================= Старт ================= */
  $('#appVersion').textContent = 'Версия ' + APP_VERSION;
  applyTheme();
  if (state.assets.length || state.investments.length || state.debts.length) save(); // снимок капитала за текущий месяц
  render();
  // Курсы обновляются автоматически раз в 12 часов, если есть интернет и курс не задан вручную
  const last = state.settings.ratesUpdated ? new Date(state.settings.ratesUpdated) : null;
  if (state.settings.autoRates !== false && navigator.onLine && (!last || Date.now() - last > 12 * 3600000)) updateRates(true);
  if (navigator.onLine) checkForUpdate(false);
})();
