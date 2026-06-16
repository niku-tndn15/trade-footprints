# Trade Footprints

<div align="center">

![Trade Footprints Dashboard](images/image1.png)

**AI-Powered Indian Market Dashboard â€” NSE Â· BSE Â· Crypto**

![Version](https://img.shields.io/badge/version-v5-00e5a0?style=flat-square&labelColor=0e1219)
![Stack](https://img.shields.io/badge/stack-HTML%20%2F%20CSS%20%2F%20JS-3d9eff?style=flat-square&labelColor=0e1219)
![Storage](https://img.shields.io/badge/storage-localStorage-a78bfa?style=flat-square&labelColor=0e1219)
![No Build](https://img.shields.io/badge/build-none%20required-00e5a0?style=flat-square&labelColor=0e1219)

> Open `login.html` in a browser. That's it â€” no backend, no npm, no config.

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

### âš¡ Overview
![Overview](images/image1.png)
Capital summary Â· Top 4 AI signals with live candlestick charts Â· Top traders snapshot Â· Portfolio P&L chart Â· Live news feed Â· Bottom stats bar

---

### ðŸ“¡ AI Signals
![Signals](images/image1.png)
8 instruments across NSE and Crypto in a sortable table and full signal cards. Each card has a streaming candlestick chart, AI confidence score, risk bar, and a BUY/SELL order modal with configurable Loss % and Profit % auto square-off.

**Instruments:** `NIFTY` Â· `BANKNIFTY` Â· `BTCUSD` Â· `INFY` Â· `RELIANCE` Â· `ETHUSDT` Â· `HDFCBANK` Â· `TATAMOTOR`

---

### ðŸ‘¥ Copy Trading
![Copy Trading](images/image1.png)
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

### ðŸ“Š Portfolio
![Portfolio](images/image1.png)
Allocation donut chart Â· 5-holding breakdown Â· Open positions table with live P&L Â· Square-off controls Â· Portfolio stats (Total Value, Invested, Returns %)

---

### ðŸ”” Alerts & Activity
![Alerts](images/image1.png)
Create price and signal alerts. Delete individual alerts or clear all. Live activity log capturing trade events, auto-square-offs, and market alerts. Capped at 120 entries.

---

### âš™ï¸ Settings
![Settings](images/image1.png)
Profile editor Â· Trading preferences Â· Notification toggles Â· Password change Â· Danger Zone with **Reset Portfolio** and **Clear All Alerts**

---

### ðŸ¤– Ask AI
![Ask AI](images/image1.png)
Chat interface with 6 persistent quick-chips. Matches questions against a local Q&A knowledge base first â€” no API call, no latency. Falls back to a live LLM for everything else.

---

## File Structure

```
trade-footprints/
â”œâ”€â”€ login.html       # Entry point â€” password gate
â”œâ”€â”€ index.html       # Main app shell â€” all 8 pages + modals (729 lines)
â”œâ”€â”€ style.css        # Design system â€” dark/light themes, components (867 lines)
â”œâ”€â”€ script.js        # All logic â€” state, charts, trading engine, Ask AI (1,698 lines)
â”œâ”€â”€ Q_A.docx         # Source knowledge base for Ask AI
â””â”€â”€ black.png        # Logo â€” login card + topbar
```

| File | Purpose | Lines |
|------|---------|-------|
| `login.html` | Password gate. Checks `tai_loggedin`; skips to dashboard if already authenticated | 122 |
| `index.html` | All 8 page layouts, Ask AI inline styles, sidebar, topbar, modals, chart canvases | 729 |
| `style.css` | CSS variables, dark/light themes, components, responsive breakpoints, animations | 867 |
| `script.js` | AppState, signal data, live price engine, order execution, copy trading, charts, Ask AI | 1,698 |
| `Q_A.docx` | 6 Q&A pairs baked into `_QA_KB` in script.js | â€” |
| `black.png` | App logo | â€” |

---

## Ask AI

Two-layer answer system â€” fast local lookup first, live AI fallback second.

```
User question
     â”‚
     â–¼
_askaiMatchQA()  â”€â”€â”€â”€ keyword match? â”€â”€â”€â”€ YES â”€â”€â–¶  Return exact Q_A.docx answer
     â”‚
    NO
     â”‚
     â–¼
POST http://192.168.192.50:4000/v1/chat/completions
     â”‚
     â–¼
LLM response (OpenAI-compatible format)
```

### Knowledge Base (from `Q_A.docx`)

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
Base URL  â†’  http://192.168.192.50:4000/v1
Endpoint  â†’  /v1/chat/completions
Model     â†’  claude-sonnet-4-20250514
Format    â†’  OpenAI-compatible
```

---

## Auth & Storage

### Authentication

| | |
|--|--|
| **Default password** | `arjun123` |
| **Change via** | Settings â†’ Security or Profile modal |
| **Min length** | 6 characters |
| **Stored in** | `tai_password` (localStorage) |

### localStorage Keys

| Key | Contents |
|-----|----------|
| `tai_loggedin` | Session flag â€” `"1"` when logged in, removed on sign-out |
| `tai_v5` | Full app state: capital, positions, copy positions, activity log, profile, theme, toggles |
| `tai_password` | Current password â€” only present if changed from default |
| `tai_theme` | `"dark"` or `"light"` â€” synced across login and dashboard |
| `tai_alerts` | Alert list as JSON array â€” stores `[]` when cleared (not removed) |

### Starting State

| | |
|--|--|
| **Active Capital** | â‚¹4,20,000 |
| **Positions** | `[]` empty |
| **Default theme** | `dark` |
| **Reset via** | Settings â†’ Danger Zone â†’ Reset Portfolio |

---

## Runtime Notes

| | |
|--|--|
| ðŸ“¡ **Simulated prices** | Client-side tick engine fluctuates prices every ~1.2s. No real market feed. |
| ðŸ”„ **Auto square-off** | Positions close automatically when P&L breaches the Loss % or Profit % set at order time. |
| ðŸ’¾ **No build step** | Zero dependencies, zero npm. Works from filesystem or any static host. |
| ðŸŒ— **Dark / Light theme** | Toggle in topbar. Persists across sessions and applies on login page. |
| ðŸ“‹ **Activity log cap** | Capped at 120 entries â€” oldest dropped automatically. |
| ðŸ“± **Mobile responsive** | Sidebar collapses on narrow screens. All pages reflow for mobile. |

---

<div align="center">

Trade Footprints &mdash; **AI Signals Â· Smarter Trades Â· Copy Success**

</div>

