# PhishGuard Frontend — Secure AI Cyber Intelligence Console

This directory contains the production **React.js** single-page frontend application for **Phishing URL Guard**.

---

## 1. Unique Design & Architecture

Departing from generic boilerplate templates, PhishGuard features a high-tech **Cyber Threat Intelligence & Defense Console** aesthetic:
* **Dark Obsidian & Carbon Glassmorphism:** (`#080B11`, `#0F172A`) with emerald green (`#10B981`) for verified safe domains, crimson hazard red (`#EF4444`) with glowing warning pulses for confirmed phishing lures, and cyan accents (`#06B6D4`).
* **Adversarial Defense Toggle:** Live UI switch for the *Adversarial Homoglyph Shield*. Allows analysts to toggle normalization on/off to witness detection evasion bypasses live.
* **Pre-Submit Validation Guard:** Enforces URL length bounds ($3 \le \text{length} \le 2048$), format checks, and whitespace prevention with inline red error alerts.
* **Chart 1 (Current Scan Risk Profile):** Bespoke interactive SVG **Radar / Spider Chart** plotting 9 lexical vectors (Entropy, URL Length, Host Length, Digit Ratio, Hyphen Density, Subdomain Depth, Risky TLD, Direct IP, Credential Lures) with hover inspection and toggle to detailed signal meters.
* **Chart 2 (Session Threat Intelligence):** Dynamic SVG **Donut Gauge** visualizing the cumulative Safe vs. Phishing ratio with session KPI metrics (Total Scans, Detection Ratio %, Average Model Confidence %) and an interactive **Recent Checks Audit Trail** table with 1-click re-test actions.
* **Security Defenses Inspector:** Interactive educational tab documenting DoS 10 KB limiter & 3.0s timeout, SHA-256 Model Tamper Guard, and Homoglyph Evasion mitigation with an interactive character neutralizer simulator.
* **Resilient Error Boundary:** Prevents UI crashes and gracefully informs users if the backend microservice is offline or encounters an exception.

---

## 2. Component Hierarchy

```
frontend/
├── src/
│   ├── components/
│   │   ├── Header.jsx              # System telemetry, model fingerprint, offline badge, nav tabs
│   │   ├── UrlInputForm.jsx        # Pre-validated input, sample attack chips, homoglyph toggle
│   │   ├── VerdictCard.jsx         # High-impact verdict banner, confidence meter, reasons, homoglyph diff
│   │   ├── SignalsRadarChart.jsx   # Chart 1: Interactive SVG Radar web & signal metrics grid
│   │   ├── SessionStatsView.jsx    # Chart 2: Session Donut chart, KPI tiles, and audit log table
│   │   ├── DefensesModal.jsx       # Security defenses technical inspector & live simulator
│   │   └── ErrorBoundary.jsx       # Catches client lifecycle errors gracefully
│   ├── App.jsx                     # Root application state, API fetchers & tab router
│   ├── index.css                   # Custom cyber theme CSS design tokens & animations
│   └── main.jsx                    # React 18 DOM mount point
├── index.html                      # HTML5 container with Inter & JetBrains Mono typography
├── package.json                    # Dependencies (React 18, Vite, Lucide-react)
└── vite.config.js                  # Vite server config on port 5173 (CORS whitelisted)
```

---

## 3. Quick Start Guide

### Prerequisites
* Node.js 18+ and npm installed.
* FastAPI backend running at `http://127.0.0.1:8000`.

### Step 1: Install Dependencies
```bash
npm install
```

### Step 2: Start Development Server
```bash
npm run dev
```
Open your browser at [`http://localhost:5173`](http://localhost:5173).

### Step 3: Build for Production
```bash
npm run build
```
Creates an optimized production bundle in `dist/`.

---

## 4. API Endpoints Utilized

* **`POST /api/predict`**: Evaluates single URL strings with 17 offline lexical features and returns risk verdict, confidence, reasons, and structural signals.
* **`GET /api/stats`**: Powers Chart 2 with cumulative session metrics and recent scans history.
* **`GET /api/health`**: Real-time heartbeat checking model integrity and SHA-256 verification hash.
