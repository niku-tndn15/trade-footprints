/* =============================================
   Trade Footprints — script.js  (v5 Full)
   Features:
    - Ask AI: Real Claude API (new embedded widget)
    - Copy Trading %: configurable copy percentage
    - AI Signal Orders: Loss % / Profit % auto sq-off
    - Logo: black.png everywhere
    - All original features intact
   ============================================= */

// ================================================
// AUTH
// ================================================
function signOut() {
  localStorage.removeItem('tai_loggedin');
  window.location.href = 'login.html';
}

// ================================================
// CENTRALIZED STATE
// ================================================
const AppState = {
  activeCapital: 420000,
  positions:      [],   // { id, ticker, exchange, type, side, qty, buyPrice, currentPrice, invested, volatility, openTime, lossPct, profitPct, status }
  copyPositions:  [],   // { id, traderId, traderName, ticker, side, qty, buyPrice, currentPrice, invested, volatility, openTime, copyPct, status }
  activityLog:    [],
  copyStates:     {},
  toggleStates:   {},
  currentTab:     'overview',
  currentTF:      '1D',
  theme:          'dark',
  modalSignalIdx: null,
  profile: {
    name:  'Arjun',
    email: 'arjun@tradeai.in',
    phone: '+91 98765 43210',
  },

  load() {
    try {
      const s = JSON.parse(localStorage.getItem('tai_v5') || '{}');
      this.activeCapital = s.activeCapital ?? 420000;
      this.positions     = s.positions     ?? [];
      this.copyPositions = s.copyPositions ?? [];
      this.activityLog   = s.activityLog   ?? [];
      this.copyStates    = s.copyStates    ?? {};
      this.toggleStates  = s.toggleStates  ?? {};
      this.theme         = s.theme         ?? 'dark';
      if (s.profile) this.profile = { ...this.profile, ...s.profile };
    } catch(e) { /* silent */ }
  },

  save() {
    try {
      localStorage.setItem('tai_v5', JSON.stringify({
        activeCapital: this.activeCapital,
        positions:     this.positions,
        copyPositions: this.copyPositions,
        activityLog:   this.activityLog.slice(0, 120),
        copyStates:    this.copyStates,
        toggleStates:  this.toggleStates,
        theme:         this.theme,
        profile:       this.profile,
      }));
    } catch(e) { /* quota */ }
  },

  log(type, title, desc) {
    this.activityLog.unshift({ type, title, desc, time: new Date().toISOString() });
    if (this.activityLog.length > 120) this.activityLog.length = 120;
    this.save();
    if (document.getElementById('activityLog')) renderActivityLog();
    updateAlertBadge();
  }
};

// ================================================
// DATA
// ================================================
const SIGNALS_DATA = [
  { ticker:'NIFTY',    exchange:'NSE',    type:'Index',  price:22450.50, signal:'BUY',  confidence:92, risk:0.25, change:+1.4, target:23100, sl:22050, volatility:0.003, analysis:'Strong bullish momentum. RSI trending upward with MACD crossover confirmed. Volume surge 34% above 20-day average. Institutional accumulation visible on daily timeframe.' },
  { ticker:'BANKNIFTY',exchange:'NSE',    type:'Index',  price:47800.75, signal:'BUY',  confidence:78, risk:0.50, change:+0.9, target:49200, sl:47100, volatility:0.004, analysis:'Bank Nifty breakout from consolidation. FIIs buying aggressively. Key resistance at 48,000 likely to be tested. Risk/reward 1:2.8.' },
  { ticker:'BTCUSD',   exchange:'Crypto', type:'Crypto', price:68250.10, signal:'SELL', confidence:85, risk:0.70, change:-2.1, target:64000, sl:70500, volatility:0.008, analysis:'Bitcoin distribution at resistance. RSI divergence on 4H. Funding rates elevated. Retest of 64K support likely.' },
  { ticker:'INFY',     exchange:'NSE',    type:'Stock',  price:1555.20,  signal:'BUY',  confidence:74, risk:0.30, change:+0.6, target:1680,  sl:1510,  volatility:0.003, analysis:'Infosys cup-and-handle pattern. Strong Q3 guidance. IT sector rotation in play.' },
  { ticker:'RELIANCE', exchange:'NSE',    type:'Stock',  price:2890.45,  signal:'BUY',  confidence:81, risk:0.40, change:+1.2, target:3050,  sl:2820,  volatility:0.003, analysis:'Reliance breaking multi-month range. Jio Financial Services catalyst. FII buying at support.' },
  { ticker:'ETHUSDT',  exchange:'Crypto', type:'Crypto', price:3420.80,  signal:'SELL', confidence:68, risk:0.65, change:-1.5, target:3100,  sl:3580,  volatility:0.007, analysis:'ETH underperforming BTC ratio. Network fees declining. Unlock schedule ahead.' },
  { ticker:'HDFCBANK', exchange:'NSE',    type:'Stock',  price:1648.30,  signal:'BUY',  confidence:88, risk:0.35, change:+0.4, target:1750,  sl:1600,  volatility:0.002, analysis:'HDFC Bank above key MAs. Strong loan growth Q3. NIM expansion expected.' },
  { ticker:'TATAMOTOR',exchange:'NSE',    type:'Stock',  price:987.60,   signal:'BUY',  confidence:72, risk:0.55, change:+2.3, target:1080,  sl:950,   volatility:0.004, analysis:'Tata Motors EV strong trajectory. JLR recovery visible. Bullish options chain.' },
];

const TRADERS_DATA = [
  { id:'t1', name:'Rahul S.',  initials:'R', wr:78, ret:25.4, trades:142, followers:892,  specialty:'Nifty Futures',     avgRR:2.4, color:'#00e5a0', rankClass:'rank-1',     rank:'#1', allocPerTrade:15000 },
  { id:'t2', name:'Priya K.',  initials:'P', wr:82, ret:31.2, trades:98,  followers:1240, specialty:'Bank Nifty Options', avgRR:2.9, color:'#a78bfa', rankClass:'rank-2',     rank:'#2', allocPerTrade:18000 },
  { id:'t3', name:'Karan M.',  initials:'K', wr:76, ret:18.7, trades:210, followers:567,  specialty:'Crypto Swing',       avgRR:2.1, color:'#3d9eff', rankClass:'rank-3',     rank:'#3', allocPerTrade:12000 },
  { id:'t4', name:'Neha R.',   initials:'N', wr:71, ret:14.3, trades:178, followers:344,  specialty:'IT Stocks',          avgRR:1.8, color:'#f5c842', rankClass:'rank-other', rank:'#4', allocPerTrade:10000 },
  { id:'t5', name:'Vikram S.', initials:'V', wr:69, ret:22.6, trades:95,  followers:720,  specialty:'Multi-Asset',        avgRR:3.1, color:'#ff9f7f', rankClass:'rank-other', rank:'#5', allocPerTrade:16000 },
  { id:'t6', name:'Ananya T.', initials:'A', wr:84, ret:38.9, trades:61,  followers:1580, specialty:'Swing Trader',       avgRR:3.4, color:'#00e5a0', rankClass:'rank-other', rank:'#6', allocPerTrade:22000 },
];

const ALERTS_DATA = [
  { symbol:'NIFTY',    condition:'Price Above ₹23,000',       status:'active',    icon:'📈' },
  { symbol:'BTCUSD',   condition:'AI Signal = SELL triggered', status:'triggered', icon:'🔔' },
  { symbol:'BANKNIFTY',condition:'Confidence > 80%',           status:'active',    icon:'🧠' },
  { symbol:'INFY',     condition:'Price Below ₹1,500',         status:'paused',    icon:'📉' },
  { symbol:'RELIANCE', condition:'Price Above ₹2,950',         status:'active',    icon:'📈' },
];

const HOLDINGS = [
  { name:'NIFTY 50 ETF',  qty:'12 units',  price:'₹22,450', change:'+1.4%', positive:true,  color:'#00e5a0', bg:'rgba(0,229,160,0.12)',  pct:35 },
  { name:'HDFC Bank',     qty:'40 shares', price:'₹1,648',  change:'+0.4%', positive:true,  color:'#3d9eff', bg:'rgba(61,158,255,0.12)', pct:22 },
  { name:'BTC Position',  qty:'0.18 BTC',  price:'₹68,250', change:'-2.1%', positive:false, color:'#f5c842', bg:'rgba(245,200,66,0.12)', pct:18 },
  { name:'Reliance Ind.', qty:'25 shares', price:'₹2,890',  change:'+1.2%', positive:true,  color:'#a78bfa', bg:'rgba(167,139,250,0.12)',pct:15 },
  { name:'Infosys',       qty:'50 shares', price:'₹1,555',  change:'+0.6%', positive:true,  color:'#ff9f7f', bg:'rgba(255,159,127,0.12)',pct:10 },
];

// ================================================
// NEWS POOL
// ================================================
const NEWS_POOL = [
  { headline:'NIFTY 50 breaks 22,500 resistance amid FII buying surge',        cat:'nse',     age:2  },
  { headline:'RBI holds repo rate steady at 6.5% in latest MPC meeting',       cat:'economy', age:5  },
  { headline:'Bitcoin consolidates near $68K; derivatives data shows caution', cat:'crypto',  age:8  },
  { headline:'Reliance Industries Q3 results beat estimates by 12%',           cat:'nse',     age:11 },
  { headline:'IT sector leads NSE gains as rupee weakens against dollar',      cat:'market',  age:15 },
  { headline:'Bank Nifty futures see record open interest at 48,000 strike',   cat:'nse',     age:18 },
  { headline:'Ethereum network upgrade drives 8% rally in ETH/USDT',          cat:'crypto',  age:22 },
  { headline:'FII net buyers for 4th consecutive session; ₹3,240 Cr inflow',  cat:'market',  age:25 },
  { headline:'HDFC Bank announces buyback at ₹1,750; stock climbs 2%',        cat:'nse',     age:30 },
  { headline:'Inflation data comes in lower than expected at 4.8%',            cat:'economy', age:35 },
  { headline:'Tata Motors EV sales cross 10,000 units in December',            cat:'nse',     age:38 },
  { headline:'Gold hits all-time high ₹68,500/10g on safe-haven demand',       cat:'market',  age:42 },
  { headline:'NSE options expiry sees highest VIX spike in 3 months',          cat:'alert',   age:45 },
  { headline:'Infosys raises FY24 revenue guidance on strong deal pipeline',   cat:'nse',     age:50 },
  { headline:'Crypto market cap crosses $2.5 trillion on ETF inflows',         cat:'crypto',  age:55 },
  { headline:'India GDP growth revised upward to 7.2% for FY25',               cat:'economy', age:60 },
  { headline:'Global markets cautious ahead of US Fed statement tonight',      cat:'market',  age:65 },
  { headline:'Sensex gains 450 pts; Mid-cap index outperforms by 1.2%',        cat:'market',  age:70 },
  { headline:'SEBI proposes new F&O margin rules effective next quarter',       cat:'alert',   age:72 },
  { headline:'Nifty Bank futures see ₹820 Cr long buildup near close',         cat:'nse',     age:78 },
];
let newsItems = NEWS_POOL.map(n => ({ ...n }));
let newsRefreshCount = 0;

// ================================================
// UTILS
// ================================================
const rnd    = (a, b) => Math.random() * (b - a) + a;
const rndI   = (a, b) => Math.floor(rnd(a, b));
const uid    = () => Date.now().toString(36) + Math.random().toString(36).padEnd(8,'0').slice(2,8);
const fmtINR  = n => Math.abs(n).toLocaleString('en-IN', { minimumFractionDigits:2, maximumFractionDigits:2 });
const fmtINR0 = n => Math.abs(n).toLocaleString('en-IN', { maximumFractionDigits:0 });
const nowStr  = () => new Date().toLocaleTimeString('en-IN', { hour:'2-digit', minute:'2-digit', second:'2-digit' });

function animateValue(el, from, to, dur=600, pre='', suf='') {
  if (!el) return;
  const step = (to - from) / (dur / 16);
  let cur = from;
  const t = setInterval(() => {
    cur += step;
    if ((step > 0 && cur >= to) || (step < 0 && cur <= to)) { cur = to; clearInterval(t); }
    el.textContent = pre + Math.round(cur).toLocaleString('en-IN') + suf;
  }, 16);
}

// ================================================
// THEME
// ================================================
function applyTheme(theme) {
  document.documentElement.setAttribute('data-theme', theme);
  AppState.theme = theme;
  localStorage.setItem('tai_theme', theme);
  AppState.save();
}
function toggleTheme() { applyTheme(AppState.theme === 'dark' ? 'light' : 'dark'); }

// ================================================
// TOAST
// ================================================
function showToast(title, msg, type='success', dur=3500) {
  const icons = { success:'✅', error:'❌', info:'ℹ️', warning:'⚠️' };
  const tc = document.getElementById('toastContainer');
  if (!tc) return;
  const t = document.createElement('div');
  t.className = `toast ${type}`;
  t.innerHTML = `<span class="toast-icon">${icons[type]||'📌'}</span><div class="toast-text"><div class="toast-title">${title}</div><div class="toast-msg">${msg}</div></div>`;
  tc.appendChild(t);
  setTimeout(() => { t.classList.add('out'); setTimeout(() => t.remove(), 350); }, dur);
}

// ================================================
// PROFILE & USER MANAGEMENT
// ================================================
function loadProfile() {
  const p = AppState.profile;
  const tn = document.getElementById('topbarName');
  if (tn) tn.textContent = p.name;
  const pdN = document.getElementById('pdName');
  const pdE = document.getElementById('pdEmail');
  if (pdN) pdN.textContent = p.name;
  if (pdE) pdE.textContent = p.email;
  const sN = document.getElementById('settingsName');
  const sE = document.getElementById('settingsEmail');
  const sP = document.getElementById('settingsPhone');
  if (sN) sN.value = p.name;
  if (sE) sE.value = p.email;
  if (sP) sP.value = p.phone;
  const pdn = document.getElementById('profileDisplayName');
  const pde = document.getElementById('profileEmail');
  const pdph= document.getElementById('profilePhone');
  if (pdn)  pdn.textContent  = p.name;
  if (pde)  pde.textContent  = p.email;
  if (pdph) pdph.textContent = p.phone;
}

function saveProfile() {
  const name  = document.getElementById('settingsName')?.value.trim()  || AppState.profile.name;
  const email = document.getElementById('settingsEmail')?.value.trim() || AppState.profile.email;
  const phone = document.getElementById('settingsPhone')?.value.trim() || AppState.profile.phone;
  AppState.profile = { name, email, phone };
  AppState.save();
  loadProfile();
  const msg = document.getElementById('settingsSaveMsg');
  if (msg) { msg.style.display='block'; setTimeout(() => msg.style.display='none', 2500); }
  showToast('Profile Saved', 'Your profile has been updated.', 'success');
}

function openProfileModal() {
  loadProfile();
  ['pwOld','pwNew','pwConfirm'].forEach(id => { const el = document.getElementById(id); if(el) el.value=''; });
  const err = document.getElementById('pwError');
  const suc = document.getElementById('pwSuccess');
  if (err) { err.style.display='none'; err.textContent=''; }
  if (suc) { suc.style.display='none'; suc.textContent=''; }
  document.getElementById('profileModal').classList.add('open');
  document.body.style.overflow = 'hidden';
  document.getElementById('profileDropdown').classList.remove('open');
}
function closeProfileModal() {
  document.getElementById('profileModal').classList.remove('open');
  document.body.style.overflow = '';
}

function getPassword() {
  return localStorage.getItem('tai_password') || 'arjun123';
}

function changePassword() {
  const old     = document.getElementById('pwOld')?.value     || '';
  const nw      = document.getElementById('pwNew')?.value     || '';
  const confirm = document.getElementById('pwConfirm')?.value || '';
  const err = document.getElementById('pwError');
  const suc = document.getElementById('pwSuccess');
  err.style.display='none'; suc.style.display='none';
  if (!old || !nw || !confirm) { err.textContent='All fields are required.'; err.style.display='block'; return; }
  if (old !== getPassword()) { err.textContent='Current password is incorrect.'; err.style.display='block'; return; }
  if (nw.length < 6) { err.textContent='New password must be at least 6 characters.'; err.style.display='block'; return; }
  if (nw !== confirm) { err.textContent='New passwords do not match.'; err.style.display='block'; return; }
  localStorage.setItem('tai_password', nw);
  suc.textContent='Password updated successfully!'; suc.style.display='block';
  ['pwOld','pwNew','pwConfirm'].forEach(id => { const el=document.getElementById(id); if(el) el.value=''; });
  showToast('Password Updated', 'Your new password is active.', 'success');
}

function savePasswordFromSettings() {
  const old = document.getElementById('secOldPw')?.value || '';
  const nw  = document.getElementById('secNewPw')?.value || '';
  const msg = document.getElementById('secPwMsg');
  if (!old || !nw) { if(msg){msg.textContent='Both fields required.';msg.style.color='var(--sell-color)';msg.style.display='block';} return; }
  if (old !== getPassword()) { if(msg){msg.textContent='Current password incorrect.';msg.style.color='var(--sell-color)';msg.style.display='block';} return; }
  if (nw.length < 6) { if(msg){msg.textContent='Min 6 characters required.';msg.style.color='var(--sell-color)';msg.style.display='block';} return; }
  localStorage.setItem('tai_password', nw);
  if(msg){msg.textContent='✓ Password updated!';msg.style.color='var(--accent)';msg.style.display='block';}
  document.getElementById('secOldPw').value='';
  document.getElementById('secNewPw').value='';
  showToast('Password Updated','New password is now active.','success');
}

// ================================================
// CAPITAL DISPLAY
// ================================================
function updateCapitalDisplay(flashClass='') {
  const el = document.getElementById('activeCapitalDisplay');
  if (!el) return;
  el.textContent = `₹ ${fmtINR(AppState.activeCapital)}`;
  if (flashClass) {
    el.classList.remove('cap-flash-red','cap-flash-green');
    void el.offsetWidth;
    el.classList.add(flashClass);
  }
}

// ================================================
// DAYS P&L
// ================================================
const _daysPnlBase = 3516.89 + rnd(-400, 400);
function updateDaysPnl() {
  const el = document.getElementById('daysPnlDisplay');
  if (!el) return;
  const v = _daysPnlBase + rnd(-50, 50);
  const sign = v >= 0 ? '+' : '-';
  el.textContent = `${sign}₹ ${fmtINR(Math.abs(v))}`;
  el.className = `bstat-val ${v >= 0 ? 'green' : 'red'}`;
}

// ================================================
// CANDLESTICK ENGINE
// ================================================
function genCandles(base, count=60) {
  let p = base;
  return Array.from({ length: count }, () => {
    const open  = p;
    const close = p + rnd(-0.012, 0.014) * p;
    const high  = Math.max(open, close) * (1 + rnd(0, 0.004));
    const low   = Math.min(open, close) * (1 - rnd(0, 0.004));
    p = close;
    return { open, close, high, low };
  });
}

function drawCandles(canvas, candles, isSell=false) {
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const w = canvas.clientWidth || canvas.offsetWidth || 200;
  const h = canvas.clientHeight || canvas.offsetHeight || 56;
  canvas.width = w; canvas.height = h;
  ctx.clearRect(0, 0, w, h);
  if (!candles?.length) return;
  const vis = candles.slice(-20);
  const prices = vis.flatMap(c => [c.high, c.low]);
  const minP = Math.min(...prices), maxP = Math.max(...prices);
  const range = maxP - minP || 1, pad = 4;
  const bw = Math.max(1, Math.floor((w - pad*2) / vis.length) - 1);
  vis.forEach((c, i) => {
    const xSlot = (w - pad*2) / vis.length;
    const x     = pad + i * xSlot;
    const toY   = v => h - pad - ((v - minP) / range) * (h - pad*2);
    const bull  = c.close >= c.open;
    const col   = bull ? (isSell?'rgba(255,77,109,0.8)':'rgba(0,229,160,0.85)') : (isSell?'rgba(255,77,109,1)':'rgba(255,77,109,0.8)');
    ctx.strokeStyle = col; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(x+bw/2, toY(c.high)); ctx.lineTo(x+bw/2, toY(c.low)); ctx.stroke();
    ctx.fillStyle = col;
    ctx.fillRect(x, Math.min(toY(c.open),toY(c.close)), Math.max(bw,2), Math.max(Math.abs(toY(c.close)-toY(c.open)),1.5));
  });
}

const candleCache  = {};
const candleTimers = {};
SIGNALS_DATA.forEach(s => { candleCache[s.ticker] = genCandles(s.price, 60); });

function streamChart(canvasId, ticker, isSell=false) {
  const canvas = document.getElementById(canvasId);
  if (!canvas) return;
  if (candleTimers[canvasId]) { clearInterval(candleTimers[canvasId]); delete candleTimers[canvasId]; }
  const draw = () => { if (candleCache[ticker]) drawCandles(canvas, candleCache[ticker], isSell); };
  draw();
  candleTimers[canvasId] = setInterval(() => {
    const arr = candleCache[ticker]; if (!arr?.length) return;
    const last = arr[arr.length-1];
    const nc   = last.close * (1 + rnd(-0.008, 0.010));
    arr.shift();
    arr.push({ open:last.close, close:nc, high:Math.max(last.close,nc)*(1+rnd(0,0.003)), low:Math.min(last.close,nc)*(1-rnd(0,0.003)) });
    draw();
  }, 1200);
}

// ================================================
// SIGNAL CARDS
// ================================================
function buildSignalCard(sig, idx) {
  const sell = sig.signal === 'SELL';
  return `
    <div class="signal-card ${sell?'sell-card':''}" onclick="openSignalModal(${idx})">
      <div class="sc-header">
        <span class="sc-ticker">${sig.ticker}</span>
        <span class="badge ${sell?'sell':'buy'}">${sig.signal}</span>
      </div>
      <div class="sc-exchange">${sig.exchange} · ${sig.type}</div>
      <div class="sc-price" data-price-idx="${idx}">₹${sig.price.toLocaleString('en-IN',{minimumFractionDigits:2,maximumFractionDigits:2})}</div>
      <div class="sc-confidence"><span>AI Confidence</span><span class="sc-conf-val ${sell?'sell':'buy'}">${sig.confidence}%</span></div>
      <div class="sc-chart-wrap"><canvas id="sc-canvas-${idx}"></canvas></div>
      <div class="sc-risk-row">
        <div>Risk</div>
        <div class="sc-risk-bar"><div class="sc-risk-marker" style="left:${sig.risk*100}%"></div></div>
        <div class="sc-risk-labels"><span>Low</span><span>Medium</span><span>High</span></div>
      </div>
    </div>`;
}

function renderSignalCards(containerId, count=4) {
  const c = document.getElementById(containerId); if (!c) return;
  const signals = count===4 ? SIGNALS_DATA.slice(0,4) : SIGNALS_DATA;
  c.innerHTML = signals.map((s,i) => buildSignalCard(s,i)).join('');
  requestAnimationFrame(() => {
    setTimeout(() => signals.forEach((s,i) => streamChart(`sc-canvas-${i}`, s.ticker, s.signal==='SELL')), 50);
  });
}

// ================================================
// SIGNALS TABLE
// ================================================
function renderSignalsTable(filter='all') {
  const tbody = document.getElementById('signalsTableBody'); if (!tbody) return;
  const list = SIGNALS_DATA.filter(s => {
    if (filter==='all')  return true;
    if (filter==='buy')  return s.signal==='BUY';
    if (filter==='sell') return s.signal==='SELL';
    return s.exchange===filter || s.type===filter;
  });
  tbody.innerHTML = list.map(s => {
    const i = SIGNALS_DATA.indexOf(s), sell = s.signal==='SELL';
    const cc = s.change>=0 ? 'var(--accent)' : 'var(--sell-color)';
    return `<tr>
      <td style="font-family:var(--font-mono);font-weight:700;">${s.ticker}</td>
      <td style="color:var(--text-muted);">${s.exchange} · ${s.type}</td>
      <td style="font-family:var(--font-mono);" data-price-idx="${i}">₹${s.price.toLocaleString('en-IN')}</td>
      <td><span class="badge ${sell?'sell':'buy'}">${s.signal}</span></td>
      <td style="color:${sell?'var(--sell-color)':'var(--accent)'};font-weight:700;">${s.confidence}%</td>
      <td><div style="width:60px;height:4px;border-radius:2px;background:linear-gradient(90deg,#00e5a0,#f5c842,#ff4d6d);position:relative;"><div style="position:absolute;top:-2px;left:${s.risk*100}%;width:8px;height:8px;border-radius:50%;background:#fff;border:2px solid #111;transform:translateX(-50%);"></div></div></td>
      <td style="color:${cc};font-family:var(--font-mono);">${s.change>=0?'+':''}${s.change}%</td>
      <td><button class="signal-action-btn" onclick="openSignalModal(${i})">View Details</button></td>
    </tr>`;
  }).join('');
}
function filterSignals() { renderSignalsTable(document.getElementById('signalFilter')?.value||'all'); }

// ================================================
// MODAL
// ================================================
let _modalChart = null;
function openSignalModal(idx) {
  const sig = SIGNALS_DATA[idx]; if (!sig) return;
  AppState.modalSignalIdx = idx;
  const sell = sig.signal === 'SELL';
  document.getElementById('modal-ticker').textContent   = sig.ticker;
  document.getElementById('modal-exchange').textContent = `${sig.exchange} · ${sig.type}`;
  const badge = document.getElementById('modal-badge');
  badge.textContent = sig.signal; badge.className = `badge ${sell?'sell':'buy'}`;
  document.getElementById('modal-price').textContent  = `₹${sig.price.toLocaleString('en-IN',{minimumFractionDigits:2})}`;
  document.getElementById('modal-target').textContent = `₹${sig.target.toLocaleString('en-IN')}`;
  document.getElementById('modal-sl').textContent     = `₹${sig.sl.toLocaleString('en-IN')}`;
  const ce = document.getElementById('modal-conf');
  ce.textContent = `${sig.confidence}%`; ce.className = `mstat-val ${sell?'red':'green'}`;
  document.getElementById('modal-analysis-text').textContent = sig.analysis;
  document.getElementById('modal-risk-bar').style.left = `${sig.risk*100}%`;
  const btn = document.getElementById('modal-action-btn');
  btn.textContent = `Execute ${sig.signal} Order`;
  btn.className   = `modal-action-btn ${sell?'sell-btn':'buy-btn'}`;
  btn.disabled    = false;
  document.getElementById('modal-qty').value = 1;
  // Reset loss/profit % fields
  const lossEl   = document.getElementById('modal-loss-pct');
  const profitEl = document.getElementById('modal-profit-pct');
  if (lossEl)   lossEl.value   = '';
  if (profitEl) profitEl.value = '';
  updateQtyCost();
  const mc = document.getElementById('modalChart');
  if (_modalChart) { _modalChart.destroy(); _modalChart = null; }
  const closes = (candleCache[sig.ticker]||genCandles(sig.price,40)).map(c=>c.close);
  const mctx = mc.getContext('2d');
  const lc   = sell?'#ff4d6d':'#00e5a0';
  const gc   = sell?'rgba(255,77,109,':'rgba(0,229,160,';
  const grad = mctx.createLinearGradient(0,0,0,140);
  grad.addColorStop(0, gc+'0.25)'); grad.addColorStop(1, gc+'0)');
  _modalChart = new Chart(mctx, {
    type:'line',
    data:{ labels:closes.map((_,i)=>i), datasets:[{ data:closes, borderColor:lc, borderWidth:2, fill:true, backgroundColor:grad, pointRadius:0, tension:0.4 }] },
    options:{ responsive:true, maintainAspectRatio:false, plugins:{legend:{display:false}}, scales:{x:{display:false},y:{display:false}}, animation:false }
  });
  document.getElementById('signalModal').classList.add('open');
  document.body.style.overflow = 'hidden';
}
function adjustQty(d) {
  const inp = document.getElementById('modal-qty'); if (!inp) return;
  inp.value = Math.max(1, Math.min(100, parseInt(inp.value||1)+d));
  updateQtyCost();
}
function updateQtyCost() {
  const idx = AppState.modalSignalIdx;
  if (idx===null||idx===undefined) return;
  const sig = SIGNALS_DATA[idx]; if (!sig) return;
  const qty  = parseInt(document.getElementById('modal-qty')?.value||1);
  const cost = sig.price * qty;
  const el   = document.getElementById('modal-qty-cost');
  if (el) el.textContent = `Cost: ₹${fmtINR0(cost)}`;
  const btn = document.getElementById('modal-action-btn');
  if (btn && sig.signal==='BUY') btn.disabled = cost > AppState.activeCapital;
}
function attachModalListeners() {
  document.getElementById('modalClose')?.addEventListener('click', closeModal);
  document.getElementById('signalModal')?.addEventListener('click', e => {
    if (e.target===document.getElementById('signalModal')) closeModal();
  });
  document.getElementById('profileModal')?.addEventListener('click', e => {
    if (e.target===document.getElementById('profileModal')) closeProfileModal();
  });
}
function closeModal() {
  document.getElementById('signalModal').classList.remove('open');
  document.body.style.overflow='';
}

// ================================================
// ORDER EXECUTION — with Loss % / Profit % auto SQ-OFF
// ================================================
function executeOrder() {
  const idx = AppState.modalSignalIdx;
  if (idx===null||idx===undefined) return;
  const sig = SIGNALS_DATA[idx]; if (!sig) return;
  const qty    = parseInt(document.getElementById('modal-qty')?.value||1);
  const cost   = sig.price * qty;
  const buy    = sig.signal === 'BUY';
  const lossPct   = parseFloat(document.getElementById('modal-loss-pct')?.value)   || null;
  const profitPct = parseFloat(document.getElementById('modal-profit-pct')?.value) || null;

  if (buy) {
    if (cost > AppState.activeCapital) { showToast('Insufficient Capital',`Need ₹${fmtINR0(cost)}`,'error'); return; }
    AppState.activeCapital -= cost;
    AppState.positions.push({
      id:uid(), ticker:sig.ticker, exchange:sig.exchange, type:sig.type, side:'BUY',
      qty, buyPrice:sig.price, currentPrice:sig.price, invested:cost,
      volatility:sig.volatility||0.003, openTime:new Date().toISOString(),
      lossPct, profitPct, status:'OPEN'
    });
    const slDesc = lossPct ? ` | SL: -${lossPct}%` : '';
    const tpDesc = profitPct ? ` | TP: +${profitPct}%` : '';
    AppState.log('order',`BUY Order — ${sig.ticker}`,`${qty}×${sig.ticker} @ ₹${fmtINR(sig.price)} | ₹${fmtINR0(cost)}${slDesc}${tpDesc}`);
    updateCapitalDisplay('cap-flash-red');
    showToast('Order Executed ✓',`Bought ${qty}× ${sig.ticker} @ ₹${fmtINR(sig.price)}`,'success');
  } else {
    AppState.log('sell',`SELL Signal — ${sig.ticker}`,`Confidence: ${sig.confidence}% | ₹${fmtINR(sig.price)}`);
    showToast('SELL Signal',`${sig.ticker} @ ₹${fmtINR(sig.price)}`,'info');
  }
  AppState.save();
  closeModal();
  refreshAllPositionViews();
}

// ================================================
// AUTO SQUARE-OFF MONITOR — Loss/Profit %
// ================================================
function checkAutoSquareOff() {
  let changed = false;

  // Check manual positions
  const posToClose = [];
  AppState.positions.forEach(pos => {
    if (pos.status !== 'OPEN') return;
    const pnlPct = ((pos.currentPrice - pos.buyPrice) / pos.buyPrice) * 100;
    if (pos.lossPct && pnlPct <= -Math.abs(pos.lossPct)) {
      posToClose.push({ pos, reason: 'SL', label: 'Stop Loss Hit' });
    } else if (pos.profitPct && pnlPct >= Math.abs(pos.profitPct)) {
      posToClose.push({ pos, reason: 'TP', label: 'Target Hit' });
    }
  });

  posToClose.forEach(({ pos, reason, label }) => {
    const pnl = (pos.currentPrice - pos.buyPrice) * pos.qty;
    AppState.activeCapital += pos.invested + pnl;
    pos.status = reason; // mark before splice
    AppState.positions = AppState.positions.filter(p => p.id !== pos.id);
    const s = pnl>=0?`+₹${fmtINR(pnl)}`:`-₹${fmtINR(Math.abs(pnl))}`;
    AppState.log(reason==='TP'?'order':'squareoff',
      `${label} — ${pos.ticker}`,
      `Auto sq-off @ ₹${fmtINR(pos.currentPrice)} | P&L: ${s}`
    );
    updateCapitalDisplay('cap-flash-green');
    showToast(label, `${pos.ticker} sq-off @ ₹${fmtINR(pos.currentPrice)} | ${s}`, reason==='TP'?'success':'warning');
    changed = true;
  });

  // Check copy positions
  const cpToClose = [];
  AppState.copyPositions.forEach(cp => {
    if (cp.status !== 'OPEN' && cp.status) return;
    const pnlPct = ((cp.currentPrice - cp.buyPrice) / cp.buyPrice) * 100;
    if (cp.lossPct && pnlPct <= -Math.abs(cp.lossPct)) {
      cpToClose.push({ cp, reason: 'SL', label: 'Stop Loss Hit' });
    } else if (cp.profitPct && pnlPct >= Math.abs(cp.profitPct)) {
      cpToClose.push({ cp, reason: 'TP', label: 'Target Hit' });
    }
  });

  cpToClose.forEach(({ cp, reason, label }) => {
    const pnl = (cp.currentPrice - cp.buyPrice) * cp.qty;
    AppState.activeCapital += cp.invested + pnl;
    AppState.copyPositions = AppState.copyPositions.filter(c => c.id !== cp.id);
    if (!AppState.copyPositions.some(c => c.traderId === cp.traderId)) delete AppState.copyStates[cp.traderId];
    const s = pnl>=0?`+₹${fmtINR(pnl)}`:`-₹${fmtINR(Math.abs(pnl))}`;
    AppState.log(reason==='TP'?'order':'squareoff',
      `${label} — ${cp.ticker} (Copy)`,
      `Auto sq-off @ ₹${fmtINR(cp.currentPrice)} | P&L: ${s}`
    );
    showToast(label, `Copy ${cp.ticker} sq-off | ${s}`, reason==='TP'?'success':'warning');
    changed = true;
  });

  if (changed) {
    AppState.save();
    updateCapitalDisplay('cap-flash-green');
    refreshAllPositionViews();
    renderCopyGrid();
    restoreCopyBtns();
    updateCopyStats();
  }
}

// ================================================
// SQUARE OFF — manual
// ================================================
function squareOffPosition(posId) {
  const idx = AppState.positions.findIndex(p => p.id===posId); if (idx===-1) return;
  const pos = AppState.positions[idx];
  const pnl = (pos.currentPrice - pos.buyPrice) * pos.qty;
  AppState.activeCapital += pos.invested + pnl;
  AppState.positions.splice(idx,1);
  const s = pnl>=0?`+₹${fmtINR(pnl)}`:`-₹${fmtINR(Math.abs(pnl))}`;
  AppState.log('squareoff',`Position Closed — ${pos.ticker}`,`Exit @ ₹${fmtINR(pos.currentPrice)} | P&L: ${s}`);
  AppState.save();
  updateCapitalDisplay('cap-flash-green');
  showToast('Squared Off',`${pos.ticker}. P&L: ${s}`,pnl>=0?'success':'warning');
  refreshAllPositionViews();
}

// ================================================
// COPY TRADING — with Copy Percentage
// ================================================

// Get copy percentage for a trader card (from the card's input)
function getCopyPctForTrader(traderId) {
  const card = document.querySelector(`[data-copy-pct-trader="${traderId}"]`);
  if (!card) return 100;
  const sel = card.querySelector('.copy-pct-select');
  const inp = card.querySelector('.copy-pct-input');
  if (sel && sel.value === 'custom') {
    return Math.min(100, Math.max(1, parseFloat(inp?.value) || 100));
  }
  return parseFloat(sel?.value) || 100;
}

function startCopyTrading(trader, pct) {
  if (!trader) return;
  const copyPct = pct || getCopyPctForTrader(trader.id);

  if (AppState.copyPositions.some(cp => cp.traderId===trader.id)) {
    showToast('Already Copying',`You are already copying ${trader.name}.`,'info'); return;
  }
  const buySignals  = SIGNALS_DATA.filter(s => s.signal==='BUY');
  const sellSignals = SIGNALS_DATA.filter(s => s.signal==='SELL');
  const count = rndI(2, 4);
  const usedTickers = new Set(), planned = [];
  for (let n=0; n<count; n++) {
    const side = (n===1&&sellSignals.length) ? 'SELL' : 'BUY';
    const pool = side==='SELL' ? sellSignals : buySignals;
    const avail = pool.filter(s => !usedTickers.has(s.ticker));
    if (!avail.length) continue;
    const sig = avail[rndI(0,avail.length)];
    usedTickers.add(sig.ticker);
    // Scale by copy percentage
    const scaledAlloc = trader.allocPerTrade * (copyPct / 100);
    const qty = Math.max(1, Math.floor(scaledAlloc / sig.price));
    planned.push({ sig, side, qty, invested: qty*sig.price });
  }
  const totalCost = planned.reduce((s,p) => s+p.invested, 0);
  if (totalCost > AppState.activeCapital) {
    showToast('Insufficient Capital',`Need ₹${fmtINR0(totalCost)} to copy ${trader.name}.`,'error'); return;
  }
  planned.forEach(({ sig, side, qty, invested }) => {
    AppState.activeCapital -= invested;
    AppState.copyPositions.push({
      id:uid(), traderId:trader.id, traderName:trader.name,
      ticker:sig.ticker, side, qty, buyPrice:sig.price, currentPrice:sig.price,
      invested, volatility:sig.volatility||0.003, openTime:new Date().toISOString(),
      copyPct, status:'OPEN',
      lossPct: null, profitPct: null  // can be extended
    });
  });
  AppState.copyStates[trader.id] = { active: true, copyPct };
  AppState.log('copy',`Copy Trading Started — ${trader.name} (${copyPct}%)`,`${planned.length} trade(s) | ₹${fmtINR0(totalCost)} | ${copyPct}% allocation`);
  AppState.save();
  updateCapitalDisplay('cap-flash-red');
  showToast('Copy Started ✓',`${planned.length} trades opened for ${trader.name} at ${copyPct}%`,'success');
  addNotifItem(`Copy Trading started: ${trader.name} (${copyPct}%)`, nowStr());
  updateCopyStats();
  renderCopyGrid();
  renderCopiedPositionsTable();
  renderPortfolioPositions();
  restoreCopyBtns();
}

function exitAllCopyPositions(traderId) {
  const posns = AppState.copyPositions.filter(cp => cp.traderId===traderId);
  if (!posns.length) return;
  let totalPnl=0, totalRet=0;
  posns.forEach(cp => {
    const pnl=(cp.currentPrice-cp.buyPrice)*cp.qty;
    totalPnl+=pnl; totalRet+=cp.invested+pnl;
  });
  AppState.copyPositions = AppState.copyPositions.filter(cp => cp.traderId!==traderId);
  AppState.activeCapital += totalRet;
  delete AppState.copyStates[traderId];
  const name   = posns[0].traderName;
  const pnlStr = totalPnl>=0?`+₹${fmtINR(totalPnl)}`:`-₹${fmtINR(Math.abs(totalPnl))}`;
  AppState.log('squareoff',`Copy Exited — ${name}`,`${posns.length} position(s) | P&L: ${pnlStr}`);
  AppState.save();
  updateCapitalDisplay('cap-flash-green');
  showToast('Copy Exited',`${name} — ${posns.length} trades closed. P&L: ${pnlStr}`,totalPnl>=0?'success':'warning');
  updateCopyStats(); renderCopyGrid(); renderCopiedPositionsTable(); renderPortfolioPositions(); restoreCopyBtns();
}

function squareOffCopyTrade(cpId) {
  const idx = AppState.copyPositions.findIndex(cp => cp.id===cpId); if (idx===-1) return;
  const cp  = AppState.copyPositions[idx];
  const pnl = (cp.currentPrice-cp.buyPrice)*cp.qty;
  const ret = cp.invested+pnl;
  AppState.activeCapital += ret;
  AppState.copyPositions.splice(idx,1);
  if (!AppState.copyPositions.some(c => c.traderId===cp.traderId)) delete AppState.copyStates[cp.traderId];
  const s = pnl>=0?`+₹${fmtINR(pnl)}`:`-₹${fmtINR(Math.abs(pnl))}`;
  AppState.log('squareoff',`Copy Trade Closed — ${cp.ticker}`,`P&L: ${s}`);
  AppState.save();
  updateCapitalDisplay('cap-flash-green');
  showToast('Closed',`${cp.ticker} copy closed. P&L: ${s}`,pnl>=0?'success':'warning');
  updateCopyStats(); renderCopyGrid(); renderCopiedPositionsTable(); renderPortfolioPositions(); restoreCopyBtns();
}

function updateCopyStats() {
  const deployed = AppState.copyPositions.reduce((s,cp) => s+cp.invested, 0);
  const el1 = document.getElementById('activeCopiesCount');
  const el2 = document.getElementById('copyCapitalDeployed');
  const el3 = document.getElementById('totalCopies');
  if (el1) el1.textContent = AppState.copyPositions.length;
  if (el2) el2.textContent = `₹${fmtINR0(deployed)}`;
  if (el3) el3.textContent = AppState.copyPositions.length;
}

// ================================================
// COPY GRID RENDER — with % selector
// ================================================
function renderCopyGrid() {
  const grid = document.getElementById('copyGrid'); if (!grid) return;
  grid.innerHTML = TRADERS_DATA.map(t => {
    const tp       = AppState.copyPositions.filter(cp => cp.traderId===t.id);
    const copying  = tp.length > 0;
    const copyState= AppState.copyStates[t.id];
    const savedPct = (copyState && copyState.copyPct) ? copyState.copyPct : 100;
    const livePnl  = tp.reduce((s,cp) => s+(cp.currentPrice-cp.buyPrice)*cp.qty, 0);
    const pnlStr   = (livePnl>=0?'+':'-')+`₹${fmtINR(Math.abs(livePnl))}`;
    const pnlColor = livePnl>=0?'var(--accent)':'var(--sell-color)';

    const pctSelector = !copying ? `
      <div class="copy-pct-row" data-copy-pct-trader="${t.id}">
        <span class="copy-pct-label">Copy %</span>
        <select class="copy-pct-select" onchange="handleCopyPctChange(this,'${t.id}')">
          <option value="100" ${savedPct===100?'selected':''}>100% — Full</option>
          <option value="75"  ${savedPct===75?'selected':''}>75%</option>
          <option value="50"  ${savedPct===50?'selected':''}>50% — Half</option>
          <option value="25"  ${savedPct===25?'selected':''}>25%</option>
          <option value="10"  ${savedPct===10?'selected':''}>10%</option>
          <option value="custom">Custom %</option>
        </select>
        <input type="number" class="copy-pct-input" placeholder="e.g. 35" min="1" max="100" style="display:none"/>
        <button class="start-copying-btn" onclick="startCopyTrading(TRADERS_DATA.find(x=>x.id==='${t.id}'))">Start Copying</button>
      </div>` : '';

    return `<div class="copy-card">
      <div class="cc-header">
        <div class="cc-avatar" style="background:linear-gradient(135deg,${t.color}22,${t.color}11);border:1.5px solid ${t.color}44;color:${t.color};">${t.initials}</div>
        <div><div class="cc-name">${t.name}</div><div class="cc-specialty">${t.specialty}</div></div>
        <span class="cc-rank-badge ${t.rankClass}">${t.rank}</span>
      </div>
      <div class="cc-stats">
        <div class="cc-stat"><div class="cc-stat-label">Win Rate</div><div class="cc-stat-val" style="color:${t.color};">${t.wr}%</div></div>
        <div class="cc-stat"><div class="cc-stat-label">Return</div><div class="cc-stat-val green">+${t.ret}%</div></div>
        <div class="cc-stat"><div class="cc-stat-label">Trades</div><div class="cc-stat-val">${t.trades}</div></div>
        <div class="cc-stat"><div class="cc-stat-label">Followers</div><div class="cc-stat-val">${t.followers.toLocaleString()}</div></div>
      </div>
      <div style="font-size:11px;color:var(--text-muted);margin-bottom:${copying?'8':'4'}px;">
        Avg RR: <span style="color:var(--text-secondary);font-weight:600;">${t.avgRR}:1</span>
        ${copying?`&nbsp;·&nbsp;Trades: <b style="color:var(--text-secondary);">${tp.length}</b>&nbsp;·&nbsp;Copy: <b style="color:var(--accent);">${savedPct}%</b>`:''}
      </div>
      ${pctSelector}
      ${copying?`
        <div class="cc-pnl-live" style="color:${pnlColor};">Live P&amp;L: ${pnlStr}</div>
        <div class="cc-btn-row">
          <div class="cc-copy-btn copying" style="flex:1;pointer-events:none;text-align:center;">Copying ✓ (${savedPct}%)</div>
          <button class="exit-all-btn" onclick="exitAllCopyPositions('${t.id}')">Exit All Positions</button>
        </div>`:''}
    </div>`;
  }).join('');
}

function handleCopyPctChange(sel, traderId) {
  const card = sel.closest('[data-copy-pct-trader]');
  if (!card) return;
  const inp = card.querySelector('.copy-pct-input');
  if (sel.value === 'custom') {
    if (inp) inp.style.display = 'block';
  } else {
    if (inp) inp.style.display = 'none';
  }
}

// ================================================
// COPIED POSITIONS TABLE
// ================================================
function renderCopiedPositionsTable() {
  const section = document.getElementById('copiedPositionsSection');
  const tbody   = document.getElementById('copiedPositionsBody');
  const badge   = document.getElementById('copiedPosCount');
  if (!tbody||!section) return;
  const cps = AppState.copyPositions;
  section.style.display = cps.length ? 'block' : 'none';
  if (badge) badge.textContent = `${cps.length} trade${cps.length!==1?'s':''}`;
  tbody.innerHTML = cps.map(cp => {
    const pnl    = (cp.currentPrice-cp.buyPrice)*cp.qty;
    const pnlPct = ((cp.currentPrice-cp.buyPrice)/cp.buyPrice)*100;
    const pClass = pnl>=0?'pos-pnl-positive':'pos-pnl-negative';
    const sign   = pnl>=0?'+':'-';
    const statusBadge = cp.status==='TP'
      ? `<span class="pos-status-target">Target Hit</span>`
      : cp.status==='SL'
        ? `<span class="pos-status-sl">Stop Loss Hit</span>`
        : `<span class="pos-status-open">OPEN${cp.copyPct&&cp.copyPct!==100?' ('+cp.copyPct+'%)':''}</span>`;
    return `<tr>
      <td style="font-weight:600;">${cp.traderName}</td>
      <td style="font-family:var(--font-mono);font-weight:700;">${cp.ticker}</td>
      <td><span class="pos-side-${cp.side.toLowerCase()}">${cp.side}</span></td>
      <td style="font-family:var(--font-mono);">${cp.qty}</td>
      <td style="font-family:var(--font-mono);">₹${fmtINR(cp.buyPrice)}</td>
      <td style="font-family:var(--font-mono);" data-cp-price="${cp.id}">₹${fmtINR(cp.currentPrice)}</td>
      <td style="font-family:var(--font-mono);">₹${fmtINR0(cp.invested)}</td>
      <td class="${pClass}" data-cp-pnl="${cp.id}">${sign}₹${fmtINR(Math.abs(pnl))} <span style="font-size:10px;">(${sign}${Math.abs(pnlPct).toFixed(2)}%)</span></td>
      <td>${statusBadge}</td>
      <td><button class="squareoff-btn" onclick="squareOffCopyTrade('${cp.id}')">Square Off</button></td>
    </tr>`;
  }).join('');
}

// ================================================
// PORTFOLIO POSITIONS (manual + copy unified)
// ================================================
function renderPortfolioPositions() {
  const body  = document.getElementById('portfolioPositionsBody');
  const badge = document.getElementById('positionsCountBadge');
  if (!body) return;
  const all = [
    ...AppState.positions.map(p   => ({ ...p,  source:'manual' })),
    ...AppState.copyPositions.map(cp => ({ ...cp, source:'copy' })),
  ];
  if (badge) badge.textContent = `${all.length} Open`;
  if (!all.length) {
    body.innerHTML = `<div class="empty-positions"><div class="empty-pos-icon">📊</div><p>No open positions yet.</p></div>`; return;
  }
  body.innerHTML = `<table class="portfolio-positions-table">
    <thead><tr><th>Symbol</th><th>Source</th><th>Side</th><th>Qty</th><th>Buy Price</th><th>Current</th><th>Invested</th><th>Live P&amp;L</th><th>Status</th><th>Action</th></tr></thead>
    <tbody>${all.map(pos => {
      const pnl    = (pos.currentPrice-pos.buyPrice)*pos.qty;
      const pnlPct = ((pos.currentPrice-pos.buyPrice)/pos.buyPrice)*100;
      const pClass = pnl>=0?'pos-pnl-positive':'pos-pnl-negative';
      const sign   = pnl>=0?'+':'-';
      const rowCls = pnl>=0?'pos-row-profit':'pos-row-loss';
      const srcLbl = pos.source==='copy'
        ? `<span style="font-size:10px;color:var(--blue);">📋 ${pos.traderName||'Copy'}${pos.copyPct&&pos.copyPct!==100?' ('+pos.copyPct+'%)':''}</span>`
        : `<span style="font-size:10px;color:var(--accent);">Manual</span>`;
      const sqBtn  = pos.source==='copy'
        ? `<button class="squareoff-btn" onclick="squareOffCopyTrade('${pos.id}')">Square Off</button>`
        : `<button class="squareoff-btn" onclick="squareOffPosition('${pos.id}')">Square Off</button>`;
      const slTpInfo = (pos.lossPct||pos.profitPct)
        ? `<span style="font-size:10px;color:var(--text-muted);">${pos.lossPct?'SL:-'+pos.lossPct+'% ':''}${pos.profitPct?'TP:+'+pos.profitPct+'%':''}</span>`
        : '';
      const statusBadge = pos.status==='TP'
        ? `<span class="pos-status-target">Target Hit</span>`
        : pos.status==='SL'
          ? `<span class="pos-status-sl">Stop Loss Hit</span>`
          : `<span class="pos-status-open">OPEN</span>`;
      return `<tr class="${rowCls}">
        <td style="font-family:var(--font-mono);font-weight:700;">${pos.ticker}<br/><span style="font-size:10px;color:var(--text-muted);font-family:var(--font-main);">${pos.exchange||''}</span>${slTpInfo}</td>
        <td>${srcLbl}</td>
        <td><span class="pos-side-${(pos.side||'BUY').toLowerCase()}">${pos.side||'BUY'}</span></td>
        <td style="font-family:var(--font-mono);">${pos.qty}</td>
        <td style="font-family:var(--font-mono);">₹${fmtINR(pos.buyPrice)}</td>
        <td style="font-family:var(--font-mono);" data-all-price="${pos.id}">₹${fmtINR(pos.currentPrice)}</td>
        <td style="font-family:var(--font-mono);">₹${fmtINR0(pos.invested)}</td>
        <td class="${pClass}" data-all-pnl="${pos.id}">${sign}₹${fmtINR(Math.abs(pnl))} <span style="font-size:10px;">(${sign}${Math.abs(pnlPct).toFixed(2)}%)</span></td>
        <td>${statusBadge}</td>
        <td>${sqBtn}</td>
      </tr>`;
    }).join('')}</tbody>
  </table>`;
}

function refreshAllPositionViews() {
  renderPortfolioPositions();
  renderCopiedPositionsTable();
  updateCopyStats();
  updatePortfolioStats();
}

// ================================================
// COPY BUTTONS (overview)
// ================================================
function restoreCopyBtns() {
  [['tr1','t1'],['tr2','t2'],['tr3','t3']].forEach(([rowId,tid]) => {
    const btn = document.querySelector(`#${rowId} .copy-btn`); if (!btn) return;
    const active = AppState.copyPositions.some(cp => cp.traderId===tid);
    btn.textContent = active?'Copying ✓':'Copy';
    btn.classList.toggle('active', active);
  });
}
function toggleCopy(btn, rowId) {
  const tidMap = {tr1:'t1',tr2:'t2',tr3:'t3'};
  const trader = TRADERS_DATA.find(t => t.id===tidMap[rowId]);
  if (!trader) return;
  if (AppState.copyPositions.some(cp => cp.traderId===trader.id)) return;
  startCopyTrading(trader, 100);
}

// ================================================
// PORTFOLIO CHART
// ================================================
let _portChart = null;
const TF_PNL = { '1D':3516, '1W':12400, '1M':28900, '3M':44200, '1Y':87500, 'ALL':131250 };

function buildPortfolioChart(tf='1D') {
  const canvas = document.getElementById('portfolioChart'); if (!canvas) return;
  if (_portChart) { _portChart.destroy(); _portChart = null; }
  const ptsMap = {'1D':48,'1W':60,'1M':60,'3M':90,'1Y':120,'ALL':180};
  const volMap = {'1D':0.004,'1W':0.008,'1M':0.012,'3M':0.018,'1Y':0.025,'ALL':0.03};
  const pts = ptsMap[tf]||60, vol = volMap[tf]||0.01;
  let val = 115000 + rnd(-5000,5000);
  const data=[],labels=[];
  for (let i=0;i<pts;i++) { val+=rnd(-1,1.4)*val*vol; val=Math.max(val,90000); data.push(Math.round(val)); labels.push(''); }
  if (tf==='1D') data[data.length-1] = Math.max(131250, AppState.activeCapital);
  const pnlVal  = TF_PNL[tf] || 3516;
  const balEl   = document.getElementById('totalBalance');
  const pnlEl   = document.getElementById('pnlToday');
  if (balEl) balEl.textContent = `₹ ${data[data.length-1].toLocaleString('en-IN')}.00`;
  if (pnlEl) {
    const sign = pnlVal>=0?'+':'-';
    pnlEl.textContent = `${sign}₹ ${Math.abs(pnlVal).toLocaleString('en-IN',{minimumFractionDigits:2})}`;
    pnlEl.className = `bal-val ${pnlVal>=0?'green':'red'}`;
  }
  const ctx  = canvas.getContext('2d');
  const grad = ctx.createLinearGradient(0,0,0,130);
  grad.addColorStop(0,'rgba(0,229,160,0.3)'); grad.addColorStop(1,'rgba(0,229,160,0)');
  _portChart = new Chart(ctx, {
    type:'line',
    data:{ labels, datasets:[{ data, borderColor:'#00e5a0', borderWidth:2, fill:true, backgroundColor:grad, pointRadius:0, tension:0.35 }] },
    options:{ responsive:true, maintainAspectRatio:false, plugins:{legend:{display:false},
      tooltip:{mode:'index',intersect:false,callbacks:{label:c=>`₹${c.parsed.y.toLocaleString('en-IN')}`},
        backgroundColor:'#1c2029',borderColor:'rgba(255,255,255,0.1)',borderWidth:1,titleColor:'#8a9bb0',bodyColor:'#f0f2f6',padding:10}},
      scales:{x:{display:false},y:{display:false}}, interaction:{mode:'index',intersect:false} }
  });
}
function setTimeframe(tf,btn) {
  document.querySelectorAll('.tf-btn').forEach(b=>b.classList.remove('active'));
  btn.classList.add('active');
  AppState.currentTF=tf;
  buildPortfolioChart(tf);
}

// ================================================
// PORTFOLIO PAGE CHARTS + STATS
// ================================================
let _allocChart=null, _perfChart=null;
function buildPortfolioPageCharts() {
  const allColors=['#00e5a0','#3d9eff','#f5c842','#a78bfa','#ff9f7f','#ff4d6d'];
  const labels=HOLDINGS.map(h=>h.name.split(' ')[0]);
  const data=HOLDINGS.map(h=>h.pct);
  const aEl=document.getElementById('allocationChart');
  if (aEl) {
    if (_allocChart) { _allocChart.destroy(); _allocChart=null; }
    _allocChart = new Chart(aEl, {
      type:'doughnut',
      data:{ labels, datasets:[{ data, backgroundColor:allColors.slice(0,labels.length), borderWidth:0, hoverOffset:6 }] },
      options:{ responsive:true, maintainAspectRatio:false, cutout:'65%',
        plugins:{ legend:{display:false}, tooltip:{callbacks:{label:c=>`${c.label}: ${c.parsed}%`},backgroundColor:'#1c2029',bodyColor:'#f0f2f6',padding:10} } }
    });
    const labEl=document.getElementById('allocationLabels');
    if (labEl) labEl.innerHTML=labels.map((l,i)=>`<div class="alloc-label-item"><div class="alloc-dot" style="background:${allColors[i]||'#aaa'}"></div>${l}<span class="alloc-pct">${data[i]}%</span></div>`).join('');
  }
  if (!_perfChart) {
    const pEl=document.getElementById('perfHistChart');
    if (pEl) {
      const {data:pd,labels:pl}=genPortData('3M');
      const g=pEl.getContext('2d').createLinearGradient(0,0,0,200);
      g.addColorStop(0,'rgba(61,158,255,0.25)'); g.addColorStop(1,'rgba(61,158,255,0)');
      _perfChart=new Chart(pEl, { type:'line', data:{labels:pl,datasets:[{data:pd,borderColor:'#3d9eff',borderWidth:2,fill:true,backgroundColor:g,pointRadius:0,tension:0.4}]},
        options:{ responsive:true,maintainAspectRatio:false, plugins:{legend:{display:false},tooltip:{backgroundColor:'#1c2029',bodyColor:'#f0f2f6',callbacks:{label:c=>`₹${c.parsed.y.toLocaleString('en-IN')}`}}},
          scales:{x:{display:false},y:{ticks:{color:'#4a5568',font:{size:10},callback:v=>`₹${(v/1000).toFixed(0)}K`},grid:{color:'rgba(255,255,255,0.04)'},border:{display:false}}} } });
    }
  }
}
function genPortData(tf) {
  const ptsMap={'1D':48,'1W':60,'1M':60,'3M':90,'1Y':120,'ALL':180};
  const volMap={'1D':0.004,'1W':0.008,'1M':0.012,'3M':0.018,'1Y':0.025,'ALL':0.03};
  const pts=ptsMap[tf]||60, vol=volMap[tf]||0.01;
  let v=115000+rnd(-5000,5000); const d=[],l=[];
  for(let i=0;i<pts;i++){v+=rnd(-1,1.4)*v*vol;v=Math.max(v,90000);d.push(Math.round(v));l.push('');}
  return {data:d,labels:l};
}
function renderHoldings() {
  const list=document.getElementById('holdingsList'); if (!list) return;
  list.innerHTML=HOLDINGS.map(h=>`
    <div class="holding-row">
      <div class="holding-icon" style="background:${h.bg};color:${h.color};">${h.name.slice(0,2).toUpperCase()}</div>
      <div class="holding-info"><div class="holding-name">${h.name}</div><div class="holding-qty">${h.qty}</div></div>
      <div class="holding-val"><div class="holding-price">${h.price}</div><div class="holding-change" style="color:${h.positive?'var(--accent)':'var(--sell-color)'}">${h.change}</div></div>
    </div>`).join('');
}
function updatePortfolioStats() {
  const allPos=[...AppState.positions,...AppState.copyPositions];
  const totalPnl=allPos.reduce((s,p)=>s+(p.currentPrice-p.buyPrice)*p.qty,0);
  const totalInv=allPos.reduce((s,p)=>s+p.invested,0);
  const sign=totalPnl>=0?'+':'-';
  const rv=document.getElementById('portReturns'); const rp=document.getElementById('portReturnsPct'); const pd=document.getElementById('totalPnlDisplay');
  if(rv){rv.textContent=`${sign}₹${fmtINR(Math.abs(totalPnl))}`;rv.className=`psc-val ${totalPnl>=0?'green':'red'}`;}
  if(rp&&totalInv>0){const pct=(totalPnl/totalInv)*100;rp.textContent=`${sign}${Math.abs(pct).toFixed(2)}%`;rp.className=`psc-val ${pct>=0?'green':'red'}`;}
  if(pd){pd.textContent=`${sign}₹ ${fmtINR(Math.abs(totalPnl))}`;pd.className=`bstat-val ${totalPnl>=0?'green':'red'}`;}
}

// ================================================
// ANALYTICS CHARTS
// ================================================
let _sdChart=null,_wlChart=null,_mpChart=null;
function buildAnalyticsCharts() {
  const sdEl=document.getElementById('signalDistChart');
  if (sdEl&&!_sdChart) _sdChart=new Chart(sdEl,{type:'bar',data:{labels:['NIFTY','BANKNIFTY','BTCUSD','INFY','RELIANCE','ETH','HDFC','TATA'],datasets:[{label:'BUY',data:[12,8,5,9,11,4,7,10],backgroundColor:'rgba(0,229,160,0.7)',borderRadius:4},{label:'SELL',data:[3,5,9,2,4,8,2,3],backgroundColor:'rgba(255,77,109,0.7)',borderRadius:4}]},options:{responsive:true,maintainAspectRatio:false,plugins:{legend:{labels:{color:'#8a9bb0',font:{size:11}}},tooltip:{backgroundColor:'#1c2029',bodyColor:'#f0f2f6'}},scales:{x:{ticks:{color:'#4a5568',font:{size:11}},grid:{display:false},border:{display:false}},y:{ticks:{color:'#4a5568',font:{size:10}},grid:{color:'rgba(255,255,255,0.04)'},border:{display:false}}}}});
  const wlEl=document.getElementById('winLossChart');
  if (wlEl&&!_wlChart) _wlChart=new Chart(wlEl,{type:'radar',data:{labels:['Accuracy','Win Rate','Return','Consistency','Risk Mgmt','Speed'],datasets:[{label:'Your Stats',data:[84,79,75,82,88,70],borderColor:'#00e5a0',backgroundColor:'rgba(0,229,160,0.1)',borderWidth:2,pointBackgroundColor:'#00e5a0',pointRadius:4},{label:'Market Avg',data:[60,55,50,58,62,55],borderColor:'rgba(255,255,255,0.2)',backgroundColor:'rgba(255,255,255,0.04)',borderWidth:1.5,pointRadius:3}]},options:{responsive:true,maintainAspectRatio:false,plugins:{legend:{labels:{color:'#8a9bb0',font:{size:11}}}},scales:{r:{ticks:{display:false},grid:{color:'rgba(255,255,255,0.06)'},pointLabels:{color:'#8a9bb0',font:{size:11}},angleLines:{color:'rgba(255,255,255,0.06)'}}}}});
  const mpEl=document.getElementById('monthlyPnlChart');
  if (mpEl&&!_mpChart){const vals=[4200,-800,6500,3100,8900,-1200,5400,7800,-400,9200,3600,5100];_mpChart=new Chart(mpEl,{type:'bar',data:{labels:['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'],datasets:[{data:vals,backgroundColor:vals.map(v=>v>=0?'rgba(0,229,160,0.75)':'rgba(255,77,109,0.75)'),borderRadius:4}]},options:{responsive:true,maintainAspectRatio:false,plugins:{legend:{display:false},tooltip:{backgroundColor:'#1c2029',bodyColor:'#f0f2f6',callbacks:{label:c=>`₹${c.parsed.y.toLocaleString('en-IN')}`}}},scales:{x:{ticks:{color:'#4a5568',font:{size:11}},grid:{display:false},border:{display:false}},y:{ticks:{color:'#4a5568',font:{size:10},callback:v=>`₹${(v/1000).toFixed(0)}K`},grid:{color:'rgba(255,255,255,0.04)'},border:{display:false}}}}});}
}

// ================================================
// ALERTS
// ================================================
function renderAlerts() {
  const list=document.getElementById('alertsList'); if (!list) return;
  const saved=JSON.parse(localStorage.getItem('tai_alerts')||'null')||ALERTS_DATA;
  list.innerHTML=saved.length?saved.map((a,i)=>`
    <div class="alert-item">
      <div class="alert-icon ${a.status}-icon">${a.icon}</div>
      <div class="alert-info"><div class="alert-title">${a.symbol}</div><div class="alert-condition">${a.condition}</div></div>
      <span class="alert-status ${a.status}">${a.status.charAt(0).toUpperCase()+a.status.slice(1)}</span>
      <button class="alert-delete" onclick="deleteAlert(${i})" title="Delete">✕</button>
    </div>`).join(''):'<div style="text-align:center;padding:24px;color:var(--text-muted);font-size:12px;">No alerts configured.</div>';
}
function deleteAlert(i) {
  const saved=JSON.parse(localStorage.getItem('tai_alerts')||'null')||[...ALERTS_DATA];
  saved.splice(i,1); localStorage.setItem('tai_alerts',JSON.stringify(saved)); renderAlerts();
}
function openCreateAlert()  { const o=document.getElementById('alertFormOverlay'); if(o) o.style.display='flex'; }
function closeCreateAlert() { const o=document.getElementById('alertFormOverlay'); if(o) o.style.display='none'; }
function saveAlert() {
  const sym=document.getElementById('af-symbol')?.value||'NIFTY';
  const cond=document.getElementById('af-cond')?.value||'Price Above';
  const val=document.getElementById('af-val')?.value||'';
  const saved=JSON.parse(localStorage.getItem('tai_alerts')||'null')||[...ALERTS_DATA];
  const icons={'Price Above':'📈','Price Below':'📉','AI Signal = BUY':'🟢','AI Signal = SELL':'🔴','Confidence > 80%':'🧠'};
  saved.unshift({symbol:sym,condition:`${cond}${val?' ₹'+val:''}`,status:'active',icon:icons[cond]||'🔔'});
  localStorage.setItem('tai_alerts',JSON.stringify(saved));
  closeCreateAlert(); renderAlerts();
  AppState.log('market',`Alert Created — ${sym}`,`Condition: ${cond}${val?' ₹'+val:''}`);
}
function clearAllAlerts() { localStorage.setItem('tai_alerts', JSON.stringify([])); renderAlerts(); showToast('Alerts Cleared','All alerts have been reset.','info'); }
function clearActivityLog() { AppState.activityLog=[]; AppState.save(); renderActivityLog(); updateAlertBadge(); }

function renderActivityLog() {
  const log=document.getElementById('activityLog'); if (!log) return;
  if (!AppState.activityLog.length) { log.innerHTML='<div class="activity-empty">No activity yet.</div>'; return; }
  const icons={order:'🟢',sell:'🔴',squareoff:'🟡',copy:'🔵',pnl:'💰',market:'📢',SL:'🛑',TP:'🎯'};
  log.innerHTML=AppState.activityLog.map(e=>{
    const d=new Date(e.time);
    return `<div class="activity-entry type-${e.type}">
      <span class="activity-icon">${icons[e.type]||'📌'}</span>
      <div class="activity-content"><div class="activity-title">${e.title}</div><div class="activity-desc">${e.desc}</div></div>
      <div class="activity-time">${d.toLocaleTimeString('en-IN',{hour:'2-digit',minute:'2-digit'})}<br/>${d.toLocaleDateString('en-IN',{day:'numeric',month:'short'})}</div>
    </div>`;
  }).join('');
  log.scrollTop=0;
}
function filterAlertLog() {
  const val=document.getElementById('alertTypeFilter')?.value||'all';
  document.querySelectorAll('.activity-entry').forEach(e=>{
    if(val==='all'){e.style.display='flex';return;}
    const map={order:['order','sell'],copy:['copy','squareoff'],pnl:['pnl'],market:['market']};
    const types=map[val]||[val];
    const cls=[...e.classList].find(c=>c.startsWith('type-'))?.replace('type-','');
    e.style.display=types.includes(cls)?'flex':'none';
  });
}
function updateAlertBadge() {
  const b=document.getElementById('alertNavBadge'); if (!b) return;
  const n=AppState.activityLog.length;
  b.style.display=n>0?'flex':'none';
  b.textContent=n>99?'99+':n;
}

// ================================================
// SETTINGS TOGGLES
// ================================================
function toggleSwitch(id) {
  const el=document.getElementById(id); if (!el) return;
  el.classList.toggle('active');
  AppState.toggleStates[id]=el.classList.contains('active'); AppState.save();
}
function restoreToggles() {
  Object.entries(AppState.toggleStates).forEach(([id,v]) => {
    const el=document.getElementById(id); if(el) el.classList.toggle('active',v);
  });
}
function resetPortfolio() {
  if (!confirm('Reset portfolio? All positions cleared and capital restored to ₹4,20,000.')) return;
  AppState.positions=[]; AppState.copyPositions=[]; AppState.activeCapital=420000;
  AppState.copyStates={}; AppState.activityLog=[]; AppState.save();
  updateCapitalDisplay(); updateCopyStats(); refreshAllPositionViews();
  renderCopyGrid(); restoreCopyBtns(); renderActivityLog();
  showToast('Portfolio Reset','All positions cleared.','info');
}

// ================================================
// LIVE PRICE ENGINE
// ================================================
function startLivePriceEngine() {
  setInterval(() => {
    SIGNALS_DATA.forEach((sig,i) => {
      const vol=sig.volatility||0.003;
      sig.price = Math.max(sig.price*(1+rnd(-vol,vol*1.2)), sig.price*0.1);
      document.querySelectorAll(`[data-price-idx="${i}"]`).forEach(el => {
        const prev=parseFloat(el.dataset.prevPrice)||sig.price;
        el.dataset.prevPrice=sig.price;
        el.textContent=`₹${sig.price.toLocaleString('en-IN',{minimumFractionDigits:2,maximumFractionDigits:2})}`;
        el.style.transition='color 0.3s';
        el.style.color=sig.price>=prev?'var(--accent)':'var(--sell-color)';
        setTimeout(()=>{el.style.color='';},600);
      });
    });
    let dirty=false;
    [...AppState.positions,...AppState.copyPositions].forEach(pos => {
      const sig=SIGNALS_DATA.find(s=>s.ticker===pos.ticker); if (!sig) return;
      pos.currentPrice=sig.price; dirty=true;
      const pc=document.querySelector(`[data-all-price="${pos.id}"]`);
      const pnlC=document.querySelector(`[data-all-pnl="${pos.id}"]`);
      if(pc) pc.textContent=`₹${fmtINR(sig.price)}`;
      if(pnlC){
        const pnl=(pos.currentPrice-pos.buyPrice)*pos.qty;
        const pct=((pos.currentPrice-pos.buyPrice)/pos.buyPrice)*100;
        const sign=pnl>=0?'+':'-';
        const newT=`${sign}₹${fmtINR(Math.abs(pnl))} (${sign}${Math.abs(pct).toFixed(2)}%)`;
        const changed=pnlC.textContent!==newT;
        pnlC.textContent=newT; pnlC.className=pnl>=0?'pos-pnl-positive':'pos-pnl-negative';
        if(changed){pnlC.classList.remove('pnl-flash-up','pnl-flash-down');void pnlC.offsetWidth;pnlC.classList.add(pnl>=0?'pnl-flash-up':'pnl-flash-down');}
        const row=pnlC.closest('tr'); if(row) row.className=pnl>=0?'pos-row-profit':'pos-row-loss';
      }
      const cpp=document.querySelector(`[data-cp-price="${pos.id}"]`);
      const cppnl=document.querySelector(`[data-cp-pnl="${pos.id}"]`);
      if(cpp) cpp.textContent=`₹${fmtINR(sig.price)}`;
      if(cppnl){
        const pnl=(pos.currentPrice-pos.buyPrice)*pos.qty;
        const pct=((pos.currentPrice-pos.buyPrice)/pos.buyPrice)*100;
        const s=pnl>=0?'+':'-';
        cppnl.textContent=`${s}₹${fmtINR(Math.abs(pnl))} (${s}${Math.abs(pct).toFixed(2)}%)`;
        cppnl.className=pnl>=0?'pos-pnl-positive':'pos-pnl-negative';
      }
    });
    if(dirty){ AppState.save(); updatePortfolioStats(); if(AppState.copyPositions.length) refreshCopyCardPnl(); }
    const balEl=document.getElementById('totalBalance');
    if(balEl&&AppState.currentTab==='overview'&&AppState.currentTF==='1D'){
      const v=131250+rnd(-500,600);
      balEl.textContent=`₹ ${v.toLocaleString('en-IN',{minimumFractionDigits:2,maximumFractionDigits:2})}`;
    }
    updateDaysPnl();
    checkAutoSquareOff();
  }, 2500);

  setInterval(() => {
    const allPos=[...AppState.positions,...AppState.copyPositions]; if(!allPos.length) return;
    const pnl=allPos.reduce((s,p)=>s+(p.currentPrice-p.buyPrice)*p.qty,0);
    const sign=pnl>=0?'+':'-';
    AppState.log('pnl','Portfolio P&L Update',`Total: ${sign}₹${fmtINR(Math.abs(pnl))} across ${allPos.length} position(s)`);
  }, 90000);
}

let _copyGridRefreshQueued=false;
function refreshCopyCardPnl() {
  if(_copyGridRefreshQueued) return;
  _copyGridRefreshQueued=true;
  requestAnimationFrame(()=>{
    if(AppState.currentTab==='copytrading') renderCopyGrid();
    _copyGridRefreshQueued=false;
  });
}

// ================================================
// NEWS
// ================================================
function renderNews() {
  const feed=document.getElementById('newsFeed'); if (!feed) return;
  feed.innerHTML=newsItems.slice(0,18).map((n,i)=>`
    <div class="news-item${i===0&&newsRefreshCount>0?' flash-new':''}">
      <div class="news-cat-tag ${n.cat}">${n.cat.toUpperCase()}</div>
      <div class="news-headline">${n.headline}</div>
      <div class="news-time">${fmtAge(n.age)} ago</div>
    </div>`).join('');
  const te=document.getElementById('newsRefreshTime');
  if(te) te.textContent=`Updated ${nowStr()}`;
  newsRefreshCount++;
}
function fmtAge(m) { if(m<60)return `${m}m`; const h=Math.floor(m/60),r=m%60; return r>0?`${h}h ${r}m`:`${h}h`; }
function refreshNews() {
  newsItems.forEach(n=>{ n.age+=Math.ceil(rnd(3,9)); });
  if (Math.random()<0.65) {
    const pool=[
      {headline:`NIFTY options — heavy call writing at ${Math.round(rnd(22400,22800)/100)*100}`,cat:'nse'},
      {headline:`BTC spot ETF sees $${rndI(200,900)}M inflow in latest session`,cat:'crypto'},
      {headline:`India manufacturing PMI rises to ${rnd(52,57).toFixed(1)}`,cat:'economy'},
      {headline:`RIL subsidiary inks ₹${rndI(200,900)}Cr strategic partnership`,cat:'nse'},
      {headline:`Global risk appetite improves; EM inflows accelerate`,cat:'market'},
      {headline:`SEBI tightens F&O participation norms for retail investors`,cat:'alert'},
      {headline:`Sensex advances ${rndI(100,650)} pts on broad-based buying`,cat:'market'},
      {headline:`ETH/BTC ratio hits ${rnd(0.044,0.056).toFixed(4)} — outperformance signal`,cat:'crypto'},
      {headline:`FII activity: ₹${rndI(500,3500)}Cr net bought across NSE segments`,cat:'market'},
    ];
    const pick=pool[rndI(0,pool.length)];
    newsItems.unshift({...pick,age:rndI(1,4)});
    if(newsItems.length>30) newsItems.length=25;
    AppState.log('market','Market Alert',pick.headline);
  }
  renderNews();
}

// ================================================
// SIDEBAR INSIGHT CHART
// ================================================
function buildInsightChart() {
  const c=document.getElementById('insightMiniChart'); if (!c) return;
  const ctx=c.getContext('2d');
  const data=Array.from({length:20},(_,i)=>100+i*2+rnd(-3,3));
  const g=ctx.createLinearGradient(0,0,0,40);
  g.addColorStop(0,'rgba(0,229,160,0.3)'); g.addColorStop(1,'rgba(0,229,160,0)');
  new Chart(ctx,{type:'line',data:{labels:data.map((_,i)=>i),datasets:[{data,borderColor:'#00e5a0',borderWidth:1.5,fill:true,backgroundColor:g,pointRadius:0,tension:0.4}]},options:{responsive:false,plugins:{legend:{display:false}},scales:{x:{display:false},y:{display:false}},animation:false}});
}
const INSIGHTS=['Market is bullish<br/>Momentum strong','FIIs buying heavily<br/>Trend intact','Volatility decreasing<br/>Safe to long','BTC showing weakness<br/>Caution in crypto','IT sector outperforming<br/>Sector rotation on'];
let _iIdx=0;
function cycleInsight() {
  _iIdx=(_iIdx+1)%INSIGHTS.length;
  const el=document.getElementById('aiInsightText');
  if(el){el.style.opacity=0;setTimeout(()=>{el.innerHTML=INSIGHTS[_iIdx];el.style.opacity=1;},300);}
}

// ================================================
// NOTIFICATIONS
// ================================================
function addNotifItem(title,time) {
  const list=document.getElementById('notifList'); if (!list) return;
  const item=document.createElement('div');
  item.className='notif-item unread';
  item.innerHTML=`<div class="notif-dot"></div><div><p class="notif-title">${title}</p><p class="notif-time">${time}</p></div>`;
  list.insertBefore(item,list.firstChild);
  const b=document.getElementById('mainNotifBadge');
  if(b) b.textContent=(parseInt(b.textContent)||0)+1;
}

// ================================================
// ASK AI — OpenAI-compatible API with Q&A lookup
// ================================================
const _askaiHistory = [];

// Q&A knowledge base extracted from Q_A.docx
const _QA_KB = [
  {
    q: 'Outlook for Reliance?',
    keywords: ['reliance', 'reliance industries', 'ril'],
    a: 'Reliance Industries is one of India\'s largest diversified companies, with major businesses in oil-to-chemicals, telecom through Jio, retail, media, and new energy. Its long-term outlook is supported by strong cash flow from traditional energy businesses, steady growth in Jio subscribers and ARPU, expansion of Reliance Retail, and future potential from green energy projects. However, Reliance is also affected by crude oil price movement, refining margins, petrochemical demand, debt levels, capital expenditure, and regulatory changes. For stock analysis, investors usually track quarterly earnings, Jio performance, retail revenue growth, refining margins, and whether the stock is outperforming or underperforming NIFTY 50.'
  },
  {
    q: 'NIFTY 50 momentum',
    keywords: ['nifty', 'nifty 50', 'nifty50', 'nifty momentum', 'index momentum'],
    a: 'NIFTY 50 momentum shows the strength and direction of India\'s top 50 large-cap stocks. If NIFTY is making higher highs and higher lows, trading above key moving averages like the 50-day and 200-day average, and supported by strong volume, the momentum is considered bullish. If it is moving sideways near resistance or support, momentum is neutral. If it breaks important support levels with heavy selling, momentum becomes bearish. Traders also watch RSI, MACD, India VIX, FII/DII activity, global market cues, crude oil prices, USD/INR movement, and sector rotation to understand whether the index trend is strong or weak.'
  },
  {
    q: 'Best defensive stocks?',
    keywords: ['defensive stocks', 'defensive', 'safe stocks', 'stable stocks', 'fmcg stocks', 'pharma stocks'],
    a: 'Defensive stocks are companies that usually remain relatively stable during market volatility because their products or services are needed in almost every economic condition. In India, defensive sectors include FMCG, pharma, healthcare, telecom, utilities, and sometimes insurance. Examples include HUL, ITC, Nestlé India, Britannia, Dabur, Sun Pharma, Cipla, Dr. Reddy\'s, Apollo Hospitals, Power Grid, NTPC, and Bharti Airtel. These stocks may not always rise sharply in bull markets, but they can protect portfolios during uncertain or falling markets. Investors usually choose defensive stocks for steady earnings, strong brands, regular dividends, low debt, and stable demand.'
  },
  {
    q: 'What is a BUY signal confidence score?',
    keywords: ['confidence score', 'buy signal', 'signal confidence', 'buy confidence', 'confidence rating', 'what is confidence'],
    a: 'A BUY signal confidence score is a rating that shows how reliable or strong a buying opportunity appears. It can be based on technical, fundamental, and market factors. A strong score may include price above the 50-day and 200-day moving averages, RSI in a healthy range, rising volume, bullish chart pattern, positive earnings growth, strong sector performance, reasonable valuation, and stock outperformance against NIFTY or its sector index. A weak score may happen when price is below major moving averages, volume is low, RSI is weak, earnings are falling, or the overall market is negative. A confidence score should not be treated as a guarantee; it is only a decision-support tool.'
  },
  {
    q: 'NSE vs BSE difference?',
    keywords: ['nse vs bse', 'nse bse', 'nse and bse', 'difference between nse and bse', 'bse vs nse', 'stock exchange difference', 'nse bse difference'],
    a: 'NSE and BSE are India\'s two major stock exchanges where shares, ETFs, bonds, and derivatives are traded. NSE stands for National Stock Exchange and is generally known for higher liquidity, faster trading volume, and strong derivatives activity. BSE stands for Bombay Stock Exchange and is Asia\'s oldest stock exchange, with a very large number of listed companies. NSE\'s benchmark index is NIFTY 50, while BSE\'s benchmark index is Sensex. For active traders, NSE is often preferred because bid-ask spreads are usually tighter in liquid stocks and F&O contracts are more active. For long-term investors, both exchanges are suitable as long as the stock has enough liquidity and the execution price is fair.'
  },
  {
    q: 'Copy trading risks?',
    keywords: ['copy trading risk', 'copy trading risks', 'risks of copy trading', 'copy trade risk', 'copy trading danger', 'copy trading'],
    a: 'Copy trading means copying the trades of another trader or strategy, either manually or automatically. The risk is that you may not know the trader\'s full strategy, capital size, leverage, stop-loss rules, or risk tolerance. A trader may show good past returns but still take very high risk that can lead to sudden losses. There can also be timing differences, slippage, liquidity issues, platform risk, and emotional pressure during drawdowns. Copy trading can become dangerous if you follow trades blindly without understanding position sizing or exit rules. It is safer to use copy trading only with limited capital, clear stop-loss rules, risk limits, and regular performance review.'
  }
];

function _askaiMatchQA(text) {
  const lower = text.toLowerCase().trim();
  for (const entry of _QA_KB) {
    // Check if any keyword appears in the user's query
    for (const kw of entry.keywords) {
      if (lower.includes(kw)) return entry.a;
    }
    // Also check if the question itself is closely matched
    if (lower.includes(entry.q.toLowerCase().replace('?', '').trim())) return entry.a;
  }
  return null;
}

function askaiUseChip(btn) {
  const inp = document.getElementById('askaiInput');
  if (!inp) return;
  inp.value = btn.textContent.trim();
  askaiSend();
}

async function askaiSend() {
  const inp  = document.getElementById('askaiInput');
  const btn  = document.getElementById('askaiSendBtn');
  const msgs = document.getElementById('askaiMessages');
  if (!inp || !btn || !msgs) return;
  const text = inp.value.trim();
  if (!text) return;

  askaiAddMsg('user', text);
  _askaiHistory.push({ role: 'user', content: text });
  inp.value = '';
  inp.disabled = true;
  btn.disabled = true;

  // Typing indicator
  const typer = document.createElement('div');
  typer.className = 'askai-msg bot';
  typer.innerHTML = `
    <div class="askai-av"><svg width="14" height="14" viewBox="0 0 20 20" fill="none"><circle cx="10" cy="9" r="6" stroke="#00e5a0" stroke-width="1.6"/><path d="M7 8.5 Q10 6 13 8.5 Q10 11 7 8.5Z" fill="#00e5a0" opacity="0.85"/></svg></div>
    <div class="askai-bubble"><div class="askai-dots"><span></span><span></span><span></span></div></div>`;
  msgs.appendChild(typer);
  msgs.scrollTop = msgs.scrollHeight;

  // Check Q&A knowledge base first
  const qaMatch = _askaiMatchQA(text);
  if (qaMatch) {
    await new Promise(r => setTimeout(r, 600));
    _askaiHistory.push({ role: 'assistant', content: qaMatch });
    typer.remove();
    askaiAddMsg('bot', qaMatch);
    inp.disabled = false;
    btn.disabled = false;
    inp.focus();
    return;
  }

  // Fall back to backend /ask endpoint
  try {
    const res = await fetch('/api/ask', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        messages: [
          {
            role: 'system',
            content: 'You are an expert AI trading assistant for Trade Footprints, an Indian stock market platform. You specialise in NSE/BSE stocks, F&O, crypto, technical analysis, AI trading signals, copy trading, and risk management. Be concise, clear, and actionable. Use ₹ for rupees. No unnecessary disclaimers. Keep responses under 200 words.'
          },
          ..._askaiHistory
        ]
      })
    });
    const data = await res.json();
    const reply = data.reply ?? 'Sorry, no response received. Please try again.';
    _askaiHistory.push({ role: 'assistant', content: reply });
    typer.remove();
    askaiAddMsg('bot', reply);
  } catch(e) {
    typer.remove();
    askaiAddMsg('bot', '⚠️ Connection error. Please check your network and try again.');
  }

  inp.disabled = false;
  btn.disabled = false;
  inp.focus();
}

function askaiAddMsg(role, text) {
  const msgs = document.getElementById('askaiMessages');
  if (!msgs) return;
  const isBot = role === 'bot';
  const el = document.createElement('div');
  el.className = `askai-msg ${isBot ? 'bot' : 'user'}`;
  const av = isBot
    ? `<svg width="14" height="14" viewBox="0 0 20 20" fill="none"><circle cx="10" cy="9" r="6" stroke="#00e5a0" stroke-width="1.6"/><path d="M7 8.5 Q10 6 13 8.5 Q10 11 7 8.5Z" fill="#00e5a0" opacity="0.85"/></svg>`
    : `<svg width="13" height="13" viewBox="0 0 20 20" fill="none"><circle cx="10" cy="7" r="4" stroke="#3d9eff" stroke-width="1.6"/><path d="M3 18 Q3 13 10 13 Q17 13 17 18" stroke="#3d9eff" stroke-width="1.6" fill="none"/></svg>`;
  const html = text
    .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
    .split('\n').map(l => l.trim()).filter(Boolean)
    .map(l => `<p>${l}</p>`).join('');
  el.innerHTML = `<div class="askai-av">${av}</div><div class="askai-bubble">${html}</div>`;
  msgs.appendChild(el);
  msgs.scrollTop = msgs.scrollHeight;
}

// ================================================
// NAVIGATION
// ================================================
function switchTab(tabId, linkEl) {
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
  const page = document.getElementById(`page-${tabId}`);
  if (page) page.classList.add('active');
  if (linkEl) { linkEl.classList.add('active'); }
  else { const nav=document.querySelector(`[data-tab="${tabId}"]`); if(nav) nav.classList.add('active'); }
  AppState.currentTab = tabId;
  if (tabId==='signals')     { renderSignalsTable(); const fg=document.getElementById('signalCardsGridFull'); if(fg&&!fg.children.length) renderSignalCards('signalCardsGridFull',99); }
  if (tabId==='copytrading') { renderCopyGrid(); renderCopiedPositionsTable(); updateCopyStats(); }
  if (tabId==='portfolio')   { buildPortfolioPageCharts(); renderHoldings(); renderPortfolioPositions(); }
  if (tabId==='analytics')   { buildAnalyticsCharts(); }
  if (tabId==='alerts')      { renderAlerts(); renderActivityLog(); }
  if (window.innerWidth<=768) document.getElementById('sidebar').classList.remove('mobile-open');
}

function toggleSidebar()  { document.getElementById('sidebar').classList.toggle('mobile-open'); }
function toggleNotif()    { document.getElementById('notifPanel').classList.toggle('open'); document.getElementById('profileDropdown').classList.remove('open'); }
function toggleProfile()  { document.getElementById('profileDropdown').classList.toggle('open'); document.getElementById('notifPanel').classList.remove('open'); }

document.addEventListener('click', e => {
  if (!e.target.closest('#notifBtn')&&!e.target.closest('#notifPanel'))
    document.getElementById('notifPanel').classList.remove('open');
  if (!e.target.closest('#profileBtn')&&!e.target.closest('#profileDropdown'))
    document.getElementById('profileDropdown').classList.remove('open');
});

// ================================================
// INIT
// ================================================
function init() {
  AppState.load();
  applyTheme(AppState.theme);
  attachModalListeners();
  loadProfile();
  renderSignalCards('signalCardsGrid',4);
  buildPortfolioChart('1D');
  buildInsightChart();
  restoreCopyBtns();
  restoreToggles();
  updateCapitalDisplay();
  updateCopyStats();
  renderPortfolioPositions();
  updateAlertBadge();
  updateDaysPnl();
  renderNews();
  setInterval(refreshNews,15000);
  startLivePriceEngine();
  setInterval(cycleInsight,8000);
  setTimeout(() => {
    const b=document.getElementById('totalBalance');
    if(b) animateValue(b,100000,131250,1200,'₹ ','.00');
  }, 300);
}

if (document.readyState==='loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}

/* ================================================
   TEST CASES — comprehensive suite
   Run in browser console: runTestSuite()
   ================================================ */
window.runTestSuite = function() {
  console.group('%c Trade Footprints — Test Suite', 'color:#00e5a0;font-weight:bold;font-size:14px');
  let pass=0, fail=0;
  const assert = (name, condition, info='') => {
    if (condition) { console.log(`%c ✅ PASS: ${name}`, 'color:#00e5a0'); pass++; }
    else           { console.error(`❌ FAIL: ${name}${info?' — '+info:''}`); fail++; }
  };

  // ---- AUTH ----
  console.group('Auth');
  assert('tai_loggedin set', localStorage.getItem('tai_loggedin')==='1');
  assert('getPassword returns string', typeof getPassword()==='string');
  assert('default password not empty', getPassword().length>=6);
  console.groupEnd();

  // ---- APPSTATE ----
  console.group('AppState');
  assert('activeCapital is number', typeof AppState.activeCapital==='number');
  assert('activeCapital > 0', AppState.activeCapital > 0);
  assert('positions is array', Array.isArray(AppState.positions));
  assert('copyPositions is array', Array.isArray(AppState.copyPositions));
  assert('activityLog is array', Array.isArray(AppState.activityLog));
  const savedTheme = localStorage.getItem('tai_theme');
  assert('theme saved in localStorage', savedTheme==='dark'||savedTheme==='light');
  console.groupEnd();

  // ---- SIDEBAR NAVIGATION ----
  console.group('Sidebar Navigation');
  ['overview','signals','copytrading','portfolio','analytics','alerts','settings','askai'].forEach(tab => {
    assert(`page-${tab} exists`, !!document.getElementById(`page-${tab}`));
    assert(`nav-item [data-tab=${tab}] exists`, !!document.querySelector(`[data-tab="${tab}"]`));
  });
  // Test tab switching
  switchTab('signals', null);
  assert('switchTab signals: page active', document.getElementById('page-signals').classList.contains('active'));
  switchTab('overview', null);
  assert('switchTab overview: page active', document.getElementById('page-overview').classList.contains('active'));
  console.groupEnd();

  // ---- ASK AI ----
  console.group('Ask AI');
  assert('askaiMessages container exists', !!document.getElementById('askaiMessages'));
  assert('askaiInput exists', !!document.getElementById('askaiInput'));
  assert('askaiSendBtn exists', !!document.getElementById('askaiSendBtn'));
  assert('askaiChips exist', !!document.getElementById('askaiChips'));
  assert('_askaiHistory is array', Array.isArray(_askaiHistory));
  console.groupEnd();

  // ---- SIGNALS ----
  console.group('Signals');
  assert('SIGNALS_DATA has 8 items', SIGNALS_DATA.length===8);
  SIGNALS_DATA.forEach(s => {
    assert(`Signal ${s.ticker} has required fields`,
      s.ticker&&s.exchange&&s.price>0&&(s.signal==='BUY'||s.signal==='SELL')&&s.confidence>0);
  });
  renderSignalsTable('all');
  assert('signalsTableBody has rows', (document.getElementById('signalsTableBody')?.children.length||0)===8);
  console.groupEnd();

  // ---- COPY TRADING ----
  console.group('Copy Trading');
  assert('TRADERS_DATA has 6 traders', TRADERS_DATA.length===6);
  assert('getCopyPctForTrader returns number', typeof getCopyPctForTrader('t1')==='number');
  const capBefore = AppState.activeCapital;
  const possBefore = AppState.copyPositions.length;
  // Test copy at 50%
  startCopyTrading(TRADERS_DATA.find(t=>t.id==='t6'), 50);
  assert('startCopyTrading deducts capital', AppState.activeCapital < capBefore);
  assert('copyPositions increased', AppState.copyPositions.length > possBefore);
  assert('copyState saved with pct', AppState.copyStates['t6']?.copyPct===50);
  exitAllCopyPositions('t6');
  assert('exitAll clears copyState', !AppState.copyStates['t6']);
  console.groupEnd();

  // ---- ORDER EXECUTION ----
  console.group('Order Execution');
  openSignalModal(0); // NIFTY BUY
  const capBeforeOrder = AppState.activeCapital;
  const posBeforeOrder = AppState.positions.length;
  // Inject loss/profit values for test
  const lossInp = document.getElementById('modal-loss-pct');
  const profInp = document.getElementById('modal-profit-pct');
  if (lossInp) lossInp.value = '3';
  if (profInp) profInp.value = '8';
  executeOrder();
  assert('BUY order deducts capital', AppState.activeCapital < capBeforeOrder);
  assert('position added', AppState.positions.length === posBeforeOrder + 1);
  const newPos = AppState.positions[AppState.positions.length-1];
  assert('position has lossPct', newPos.lossPct===3);
  assert('position has profitPct', newPos.profitPct===8);
  assert('position has status OPEN', newPos.status==='OPEN');
  squareOffPosition(newPos.id);
  assert('squareOff removes position', AppState.positions.length===posBeforeOrder);
  console.groupEnd();

  // ---- AUTO SQUARE OFF ----
  console.group('Auto Square-Off');
  // Inject a position with tight SL
  const testPos = { id:'test-sq', ticker:'NIFTY', exchange:'NSE', type:'Index', side:'BUY',
    qty:1, buyPrice:1000, currentPrice:970, invested:1000, volatility:0.003,
    openTime:new Date().toISOString(), lossPct:2, profitPct:10, status:'OPEN' };
  AppState.positions.push(testPos);
  checkAutoSquareOff();
  assert('SL auto sq-off triggers', !AppState.positions.find(p=>p.id==='test-sq'));
  // TP test
  const testPos2 = { id:'test-sq2', ticker:'NIFTY', exchange:'NSE', type:'Index', side:'BUY',
    qty:1, buyPrice:1000, currentPrice:1120, invested:1000, volatility:0.003,
    openTime:new Date().toISOString(), lossPct:2, profitPct:10, status:'OPEN' };
  AppState.positions.push(testPos2);
  checkAutoSquareOff();
  assert('TP auto sq-off triggers', !AppState.positions.find(p=>p.id==='test-sq2'));
  console.groupEnd();

  // ---- PORTFOLIO SYNC ----
  console.group('Portfolio Sync');
  assert('portfolioPositionsBody exists', !!document.getElementById('portfolioPositionsBody'));
  assert('positionsCountBadge exists', !!document.getElementById('positionsCountBadge'));
  renderPortfolioPositions();
  assert('portfolio render runs without error', true);
  updatePortfolioStats();
  assert('portReturns element exists', !!document.getElementById('portReturns'));
  console.groupEnd();

  // ---- ALERTS ----
  console.group('Alerts');
  assert('alertsList exists', !!document.getElementById('alertsList'));
  renderAlerts();
  assert('alerts render without error', true);
  assert('activityLog exists', !!document.getElementById('activityLog'));
  renderActivityLog();
  assert('activity log render without error', true);
  console.groupEnd();

  // ---- SETTINGS & PROFILE ----
  console.group('Settings / Profile');
  assert('settingsName input exists', !!document.getElementById('settingsName'));
  assert('settingsEmail input exists', !!document.getElementById('settingsEmail'));
  assert('settingsPhone input exists', !!document.getElementById('settingsPhone'));
  saveProfile();
  assert('profile saved to AppState', AppState.profile.name!=='');
  assert('toggle tog1 exists', !!document.getElementById('tog1'));
  toggleSwitch('tog1');
  assert('toggle state updated', AppState.toggleStates['tog1']!==undefined);
  console.groupEnd();

  // ---- LOCALSTORAGE ----
  console.group('LocalStorage');
  AppState.save();
  const raw = localStorage.getItem('tai_v5');
  assert('tai_v5 saved', !!raw);
  const parsed = JSON.parse(raw);
  assert('saved data has activeCapital', typeof parsed.activeCapital==='number');
  assert('saved data has positions array', Array.isArray(parsed.positions));
  assert('saved data has copyPositions array', Array.isArray(parsed.copyPositions));
  console.groupEnd();

  // ---- RESPONSIVENESS ----
  console.group('Responsiveness');
  assert('sidebar element exists', !!document.getElementById('sidebar'));
  assert('mobileToggle button exists', !!document.getElementById('mobileToggle'));
  assert('topbar exists', !!document.querySelector('.topbar'));
  assert('content-row exists', !!document.querySelector('.content-row'));
  assert('pages-scroll exists', !!document.querySelector('.pages-scroll'));
  console.groupEnd();

  // ---- ERROR HANDLING ----
  console.group('Error Handling');
  // Try opening modal with invalid index
  openSignalModal(999);
  assert('openSignalModal handles invalid idx', AppState.modalSignalIdx!==999);
  // squareOff with non-existent id
  try { squareOffPosition('nonexistent'); assert('squareOff non-existent safe', true); }
  catch(e) { assert('squareOff non-existent safe', false, e.message); }
  // exitAll with no positions
  try { exitAllCopyPositions('nonexistent'); assert('exitAll no positions safe', true); }
  catch(e) { assert('exitAll no positions safe', false, e.message); }
  console.groupEnd();

  // ---- PERFORMANCE ----
  console.group('Performance');
  const t0 = performance.now();
  for(let i=0;i<50;i++) { renderSignalCards('signalCardsGrid',4); }
  const t1 = performance.now();
  assert('50x renderSignalCards < 2000ms', (t1-t0)<2000, `took ${(t1-t0).toFixed(0)}ms`);
  const t2 = performance.now();
  for(let i=0;i<20;i++) { AppState.save(); }
  const t3 = performance.now();
  assert('20x AppState.save < 500ms', (t3-t2)<500, `took ${(t3-t2).toFixed(0)}ms`);
  console.groupEnd();

  // ---- LIVE PRICE ----
  console.group('Live Price Engine');
  const origPrice = SIGNALS_DATA[0].price;
  // Simulate one tick
  SIGNALS_DATA[0].price = origPrice * (1 + rnd(-0.003, 0.003*1.2));
  assert('price fluctuates', SIGNALS_DATA[0].price !== origPrice);
  SIGNALS_DATA[0].price = origPrice; // restore
  console.groupEnd();

  // ---- CHARTS ----
  console.group('Charts');
  assert('portfolioChart canvas exists', !!document.getElementById('portfolioChart'));
  assert('insightMiniChart exists', !!document.getElementById('insightMiniChart'));
  buildPortfolioChart('1D');
  assert('portfolio chart built (_portChart)', !!_portChart);
  console.groupEnd();

  console.groupEnd(); // main group
  console.log(`%c Results: ${pass} passed, ${fail} failed out of ${pass+fail} tests`,
    `color:${fail===0?'#00e5a0':'#ff4d6d'};font-weight:bold;font-size:13px`);
  return { pass, fail, total: pass+fail };
};
