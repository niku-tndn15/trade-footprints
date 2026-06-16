# Trade Footprints

<div align="center">

![Trade Footprints Dashboard](images/image1.png)

**AI-Powered Indian Market Dashboard -- NSE · BSE · Crypto**

![Version](https://img.shields.io/badge/version-v5-00e5a0?style=flat-square&labelColor=0e1219)
![Stack](https://img.shields.io/badge/stack-HTML%20%2F%20CSS%20%2F%20JS-3d9eff?style=flat-square&labelColor=0e1219)
![Storage](https://img.shields.io/badge/storage-localStorage-a78bfa?style=flat-square&labelColor=0e1219)
![No Build](https://img.shields.io/badge/build-none%20required-00e5a0?style=flat-square&labelColor=0e1219)

> Open `login.html` in a browser. That's it -- no backend, no npm, no config.

</div>

---

## Contents

- [Pages](#pages)
- [File Structure](#file-structure)
- [Ask AI](#ask-ai)
- [Auth & Storage](#auth--storage)
- [Runtime Notes](#runtime-notes)

---

## Pages

### Overview
![Overview](images/image1.png)
Capital summary · Top 4 AI signals with live candlestick charts · Top traders snapshot · Portfolio P&L chart · Live news feed · Bottom stats bar

---

### AI Signals
![Signals](images/image2.png)
8 instruments across NSE and Crypto in a sortable table and full signal cards. Each card has a streaming candlestick chart, AI confidence score, risk bar, and a BUY/SELL order modal with configurable Loss % and Profit % auto square-off.

**Instruments:** `NIFTY` · `BANKNIFTY` · `BTCUSD` · `INFY` · `RELIANCE` · `ETHUSDT` · `HDFCBANK` · `TATAMOTOR`

---

### Copy Trading
![Copy Trading](images/image3.png)
Follow 6 ranked traders. Set a copy % per trader. View all active copied positions with live P&L. Exit all of a trader's positions in one click.

| Trader | Specialty | Win Rate | Avg RR |
|--------|-----------|----------|--------|
| Rahul S. `#1` | Nifty Futures | 78% | 2.4:1 |
| Priya K. `#2` | Bank Nifty Options | 82% | 2.9:1 |
| Karan M. `#3` | Crypto Swing | 76% | 2.1:1 |
| Neha R. `#4` | IT Stocks | 71% | 1.8:1 |
| Vikram S. `#5` | Multi-Asset | 69% | 3.1:1 |
| Ananya T. `#6` | Swing Trader | 84% | 3.4:1 |

---

### Portfolio
![Portfolio](images/image4.png)
Allocation donut chart · 5-holding breakdown · Open positions table with live P&L · Square-off controls · Portfolio stats (Total Value, Invested, Returns %)

---

### Alerts & Activity
![Alerts](images/image5.png)
Create price and signal alerts. Delete individual alerts or clear all. Live activity log capturing trade events, auto-square-offs, and market alerts. Capped at 120 entries.

---

### Settings
![Settings](images/image6.png)
Profile editor · Trading preferences · Notification toggles · Password change · Danger Zone with **Reset Portfolio** and **Clear All Alerts**

---

### Ask AI
![Ask AI](images/image7.png)
Chat interface with 6 persistent quick-chips. Matches questions against a local Q&A knowledge base first -- no API call, no latency. Falls back to a live LLM for everything else.

---

## File Structure

```
trade-footprints/
├── login.html       # Entry point -- password gate
├── index.html       # Main app shell -- all 8 pages + modals
├── style.css        # Design system -- dark/light themes, components
├── script.js        # All logic -- state, charts, trading engine, Ask AI
└── black.png        # Logo -- login card + topbar
```

| File | Purpose |
|------|---------|
| `login.html` | Password gate. Checks `tai_loggedin`; skips to dashboard if already authenticated |
| `index.html` | All 8 page layouts, Ask AI inline styles, sidebar, topbar, modals, chart canvases |
| `style.css` | CSS variables, dark/light themes, components, responsive breakpoints, animations |
| `script.js` | AppState, signal data, live price engine, order execution, copy trading, charts, Ask AI |
| `black.png` | App logo |

---

## Ask AI

Two-layer answer system -- fast local lookup first, live AI fallback second.

```
User question
     |
     v
_askaiMatchQA()  ---- keyword match? ---- YES ---> Return exact Q&A answer
     |
    NO
     |
     v
POST /v1/chat/completions  (OpenAI-compatible LLM)
     |
     v
LLM response
```

### Knowledge Base

| Question | Triggers on |
|----------|-------------|
| Outlook for Reliance? | `reliance`, `ril` |
| NIFTY 50 momentum | `nifty`, `nifty 50`, `nifty momentum` |
| Best defensive stocks? | `defensive stocks`, `safe stocks`, `fmcg stocks` |
| What is a BUY signal confidence score? | `confidence score`, `buy signal`, `signal confidence` |
| NSE vs BSE difference? | `nse vs bse`, `nse bse`, `stock exchange difference` |
| Copy trading risks? | `copy trading`, `copy trading risk` |

### API Config

```
Base URL  ->  http://your-llm-host/v1
Endpoint  ->  /v1/chat/completions
Format    ->  OpenAI-compatible
```

---

## Auth & Storage

### Authentication

| | |
|--|--|
| **Default password** | `arjun123` |
| **Change via** | Settings -> Security or Profile modal |
| **Min length** | 6 characters |
| **Stored in** | `tai_password` (localStorage) |

### localStorage Keys

| Key | Contents |
|-----|----------|
| `tai_loggedin` | Session flag -- `"1"` when logged in, removed on sign-out |
| `tai_v5` | Full app state: capital, positions, copy positions, activity log, profile, theme, toggles |
| `tai_password` | Current password -- only present if changed from default |
| `tai_theme` | `"dark"` or `"light"` -- synced across login and dashboard |
| `tai_alerts` | Alert list as JSON array -- stores `[]` when cleared (not removed) |

### Starting State

| | |
|--|--|
| **Active Capital** | Rs. 4,20,000 |
| **Positions** | `[]` empty |
| **Default theme** | `dark` |
| **Reset via** | Settings -> Danger Zone -> Reset Portfolio |

---

## Runtime Notes

| | |
|--|--|
| **Simulated prices** | Client-side tick engine fluctuates prices every ~1.2s. No real market feed. |
| **Auto square-off** | Positions close automatically when P&L breaches the Loss % or Profit % set at order time. |
| **No build step** | Zero dependencies, zero npm. Works from filesystem or any static host. |
| **Dark / Light theme** | Toggle in topbar. Persists across sessions and applies on login page. |
| **Activity log cap** | Capped at 120 entries -- oldest dropped automatically. |
| **Mobile responsive** | Sidebar collapses on narrow screens. All pages reflow for mobile. |

---

<div align="center">

Trade Footprints -- **AI Signals · Smarter Trades · Copy Success**

</div>
