# Phishing URL Guard

[![Python](https://img.shields.io/badge/Python-3.10%2B-blue?logo=python&logoColor=white)](https://www.python.org/)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.162.0-009688?logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com/)
[![React](https://img.shields.io/badge/React-18.3.1-61DAFB?logo=react&logoColor=black)](https://react.dev/)
[![Vite](https://img.shields.io/badge/Vite-5.4.11-646CFF?logo=vite&logoColor=white)](https://vitejs.dev/)
[![XGBoost](https://img.shields.io/badge/XGBoost-2.1.0%2B-EB5424?logo=xgboost&logoColor=white)](https://xgboost.readthedocs.io/)
[![Tests](https://img.shields.io/badge/Pytest-10%2F10%20Passing-success?logo=pytest&logoColor=white)]()
[![Security](https://img.shields.io/badge/OWASP-Hardened%20Baseline-brightgreen?logo=shield)]()

> **Hardened Full-Stack Machine Learning Security Platform & Cyber Threat Intelligence Console for Zero-Network Offline Phishing URL Classification.**

---

## 📌 Overview

**Phishing URL Guard** is a production-grade, hardened full-stack AI security application designed to analyze target URLs for phishing indicators in real-time.

Existing phishing scanners often perform active network probing—issuing external DNS queries, WHOIS queries, or fetching remote HTML pages. In high-security enterprise environments, active probing poses three severe risks:
1. **Telemetry Leakage:** Exposes sensitive corporate browsing destinations and investigative queries to external resolvers.
2. **Attacker Reconnaissance:** Tips off threat actors that their phishing campaign is being investigated.
3. **High Latency & SSRF Risk:** Adds multi-second network round-trips and exposes infrastructure to Server-Side Request Forgery.

Phishing URL Guard resolves these challenges by operating under a **strict Zero-Network constraint**. The classification engine performs **100% offline static lexical feature extraction**, evaluating 17 structural and mathematical indicators with sub-2ms inference speeds.

---

## 🏛️ System Architecture

```mermaid
flowchart TD
    subgraph ClientTier ["Client Tier (React 18 + Vite SPA)"]
        UI["Obsidian Cyber Console"]
        Form["Client Pre-Submit Validator<br/>(3 <= length <= 2048)"]
        Radar["Chart 1: Bespoke SVG 9-Axis<br/>Lexical Risk Radar Web"]
        Donut["Chart 2: Dynamic SVG<br/>Session Threat Donut Gauge"]
        HShield["Interactive Adversarial<br/>Homoglyph Shield Toggle"]
    end

    subgraph SecurityTier ["Security & Hygiene Middleware (FastAPI)"]
        CORS["Strict CORS Whitelist<br/>(Port 5173 / 3000 Only; No Wildcards)"]
        SecHeaders["Security Headers Middleware<br/>(OWASP Baseline / Server Masking)"]
        SizeGuard["Request Size Limiter<br/>(Max 10 KB Enforcement -> HTTP 413)"]
        RateLimiter["SlowAPI Sliding Limiter<br/>(60 req/min -> HTTP 429)"]
    end

    subgraph CoreBackend ["Core Application Tier (Python / FastAPI)"]
        Router["FastAPI Application Router<br/>(/api/predict, /api/stats, /api/health)"]
        TimeoutGuard["Async Threadpool Executor<br/>(3.0s Hard Execution Timeout -> HTTP 503)"]
        Normalizer["Unicode Homoglyph & Confusables<br/>Normalization Defense"]
        Extractor["Offline Lexical Feature Extractor<br/>(17 Structural Signals)"]
        StatsEngine["Thread-Safe Session Analytics Engine<br/>(Rolling Window Telemetry)"]
    end

    subgraph StorageTier ["Model & Verification Tier"]
        HashCheck["Cryptographic SHA-256<br/>Streaming Tamper Guard"]
        ModelPickle["classifier_xgboost.pkl<br/>(Serialized Offline Model)"]
    end

    UI --> Form --> CORS
    HShield -.-> Router
    CORS --> SecHeaders --> SizeGuard --> RateLimiter --> Router
    Router --> TimeoutGuard --> Normalizer --> Extractor
    Router --> StatsEngine
    StatsEngine -.-> Donut
    Extractor --> ModelPickle
    ModelPickle -.-> Radar
    HashCheck -->|Pre-Boot Cryptographic Verification| ModelPickle
```

---

## 🛡️ Threat Model & Defensive Engineering

The application was designed following a systematic threat modeling methodology for public-facing machine learning security APIs:

### 1. Cryptographic Model Deserialization Guard (Anti-RCE)
* **Vulnerability:** Standard Python `pickle` unpickling is inherently vulnerable to Arbitrary Code Execution if an adversary replaces `classifier_xgboost.pkl` with a serialized malicious payload.
* **Defense:** Before `pickle.load()` is called during the FastAPI startup lifespan, `model_guard.py` computes the streaming **SHA-256 checksum** of the binary on disk and validates it against a pre-registered cryptographic baseline (`9452c7fe...`). If any byte has been tampered with, server boot is immediately aborted with a critical `ModelIntegrityError`.
* **Cost:** One-time cost of $\sim 3\text{ms}$ at server boot; zero runtime overhead during inference requests.

### 2. Denial of Service (DoS) & ReDoS Mitigation
* **Vulnerability:** Unbounded input strings or complex regex operations can cause catastrophic backtracking (ReDoS) or threadpool starvation.
* **Defense:**
  - Pydantic bounds enforcement ($3 \le \text{length} \le 2048$) and null-byte sanitization.
  - Streaming low-level middleware enforcing a strict **10 KB payload ceiling**, rejecting oversized requests with **HTTP 413 Payload Too Large**.
  - CPU-bound inference is isolated inside `asyncio.to_thread` protected by a hard **3.0-second execution timeout** via `asyncio.wait_for`. Requests exceeding the threshold return **HTTP 503 Service Unavailable** rather than blocking worker processes.

### 3. Rate Limiting & OWASP Security Baseline
* **SlowAPI Integration:** Enforces sliding-window rate limiting of **60 req/min** on `/api/predict` and **120 req/min** on `/api/stats`, returning **HTTP 429 Too Many Requests**.
* **OWASP Security Headers:** Injects `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `X-XSS-Protection: 1; mode=block`, strict CORS whitelisting, and masks server technology banners.
* **Sanitized JSON Error Contracts:** Traps internal exceptions and ensures zero stack traces, file paths, or internal server internals are leaked to clients.

---

## 🔬 Adversarial Machine Learning: Homoglyph Normalization

### Attack Mechanism
Modern phishing campaigns frequently host attacks on neutral domains and replace Latin characters in brand names or credential paths with visually identical Cyrillic or Greek look-alikes (e.g., replacing Latin 'a', 'o', 'e' with Cyrillic `\u0430`, `\u043e`, `\u0435`). Human victims cannot distinguish `pаypаl/lоgіn` from legitimate text, yet static ASCII regex models fail to match keywords, allowing malicious links to evade detection.

### The Defense Pipeline
All inbound strings pass through a 3-stage normalization pipeline in `normalizer.py`:
1. **Zero-Width Stripping:** Removes invisible control characters, bidirectional overrides, and soft hyphens.
2. **Canonical Unicode Decomposition:** Applies Unicode NFKC normalization to resolve full-width characters.
3. **Confusables Translation:** Explicit dictionary mapping Cyrillic and Greek look-alikes back to standard Latin ASCII equivalents.

### Empirical Benchmark (50 Real-World Attack Archetypes)

Evaluated using `scripts/evaluate_evasion_attack.py` against 50 weaponized phishing URLs:

| Metric | Without Defense (Vulnerable) | With Defense (Hardened) | Impact / Delta |
| :--- | :---: | :---: | :---: |
| **Total Attack Samples Tested** | 50 | 50 | 50 samples |
| **Successful Evasions (Bypasses)** | **38** | **0** | **-38 bypasses** |
| **Attacks Blocked / Flagged** | 12 | 50 | +38 blocked |
| **Evasion Success Rate (%)** | **76.00%** | **0.00%** | **-76.00% drop** |
| **Detection / Protection Rate (%)** | 24.00% | **100.00%** | **+76.00% gain** |
| **Mean Defense Latency Overhead** | — | **0.14 ms** | Negligible ($<10\%$ of total inference) |

---

## 📊 Visual Analytics & Frontend Features

The frontend is an Obsidian glassmorphism cyber console built with **React 18**, **Vite**, and **Lucide** icons:

- **Chart 1: Custom SVG 9-Axis Risk Radar:** Hand-coded trigonometric coordinate mapping plotting 9 lexical vectors simultaneously (Shannon Character Entropy, URL Length, Host Length, Digit Ratio, Hyphen Count, Subdomain Depth, Suspicious TLD, Direct IP Usage, Credential Lures) without heavy third-party graphing libraries.
- **Chart 2: Session Threat Intelligence Donut:** Dynamic SVG donut gauge visualizing safe vs. phishing proportions across the user's scanning session, alongside rolling KPI metrics and an audit trail table with 1-click retest actions.
- **Interactive Defense Toggle:** Real-time switch allowing security analysts to toggle the homoglyph normalization shield ON/OFF to observe detection evasion in action.
- **Client-Side Validation & Health Polling:** Enforces input length bounds before network submission and continuously verifies backend health and model SHA-256 fingerprint.

---

## 🚀 Quick Start Guide

### Prerequisites
- **Python:** 3.10 or higher
- **Node.js:** 18.0 or higher with `npm`

---

### Method 1: Local Development Setup

#### 1. Backend Setup
```bash
cd backend

# Create and activate virtual environment
python -m venv .venv

# Windows (PowerShell)
.\.venv\Scripts\Activate.ps1
# macOS / Linux
source .venv/bin/activate

# Install dependencies
pip install -r requirements.txt

# Run automated test suite (10/10 tests)
pytest tests/ -v

# Start FastAPI server
uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
```
* **Swagger UI:** [`http://127.0.0.1:8000/docs`](http://127.0.0.1:8000/docs)
* **Health Heartbeat:** [`http://127.0.0.1:8000/api/health`](http://127.0.0.1:8000/api/health)

#### 2. Run Verification & Benchmark Scripts
```bash
# In backend terminal with .venv active:

# 1. Run 50-sample Homoglyph Evasion Benchmark:
python scripts/evaluate_evasion_attack.py

# 2. Run Security Defenses Verification (DoS 10 KB Limit, SHA-256 Tamper Guard, Rate Limiting):
python scripts/verify_security_defences.py
```

#### 3. Frontend Setup
```bash
cd frontend

# Install packages
npm install

# Start Vite dev server
npm run dev
```
Open your browser at [`http://localhost:5173`](http://localhost:5173).

---

### Method 2: Docker Compose

To spin up both microservices with a single command:
```bash
docker-compose up --build
```
- Frontend: `http://localhost:5173`
- Backend API: `http://localhost:8000/docs`

---

## 📡 API Reference

### `POST /api/predict`
Evaluates a target URL for phishing risk using 17 offline lexical features and XGBoost.

**Request Body:**
```json
{
  "url": "http://portal-auth-alert.com/pаypаl/lоgіn/vеrіfy",
  "apply_normalization": true
}
```

**Response (200 OK):**
```json
{
  "url": "http://portal-auth-alert.com/pаypаl/lоgіn/vеrіfy",
  "normalized_url": "http://portal-auth-alert.com/paypal/login/verify",
  "is_phishing": true,
  "label": "Phishing",
  "confidence": 94.5,
  "risk_level": "High",
  "reasons": [
    "Embeds credential lure keywords (e.g., login, verify, account, banking)",
    "Excessive hyphen density indicating spoofing",
    "Neutralized 4 adversarial Unicode homoglyph character(s)"
  ],
  "signals": {
    "url_length": 53,
    "host_length": 21,
    "path_length": 24,
    "uses_ip": 0,
    "suspicious_tld": 0,
    "homograph_risk": 0,
    "subdomain_count": 0,
    "dash_count": 2,
    "digit_count": 0,
    "digit_ratio": 0.0,
    "entropy": 4.18,
    "has_sensitive_words": 1,
    "has_query": 0
  },
  "homoglyphs_detected": [
    "Confusable 'а' (CYRILLIC SMALL LETTER A) -> 'a'",
    "Confusable 'а' (CYRILLIC SMALL LETTER A) -> 'a'",
    "Confusable 'о' (CYRILLIC SMALL LETTER O) -> 'o'",
    "Confusable 'е' (CYRILLIC SMALL LETTER IE) -> 'e'"
  ],
  "defense_applied": true,
  "latency_ms": 1.42,
  "timestamp": "2026-11-12T07:45:00.123456Z"
}
```

### `GET /api/stats`
Retrieves cumulative session statistics and rolling audit history.

### `GET /api/health`
Returns service status, loaded version, and the cryptographic SHA-256 fingerprint of the active model binary.

---

## 🧪 Testing & Quality Assurance

The codebase includes comprehensive automated test coverage with Pytest:
```bash
pytest tests/ -v
```

**Test Suite Coverage:**
- `test_health_check_endpoint`: Verifies API heartbeat and model hash registration.
- `test_security_headers_present`: Verifies OWASP security header injection and server banner masking.
- `test_predict_safe_url`: Verifies legitimate domain classification.
- `test_predict_phishing_url`: Verifies detection of high-risk IP and credential lure combinations.
- `test_input_validation_empty_url`: Verifies 422 Unprocessable Entity error handling.
- `test_input_validation_oversized_url`: Verifies boundary limits on URLs $> 2048$ characters.
- `test_payload_size_limit_middleware`: Verifies HTTP 413 on request bodies $> 10\text{ KB}$.
- `test_stats_endpoint`: Verifies session telemetry tracking.
- `test_model_tamper_guard`: Verifies `ModelIntegrityError` triggers immediately upon file hash mismatch.

---

## 👤 Author & Acknowledgments

- **Lead Engineer & Maintainer:** Sahan Dakshitha ([@Sahan-Daksh](https://github.com/Sahan-Daksh))
- Developed with normal AI coding assistance for boilerplate structuring, schema drafting, and test templates.
- Machine learning architecture, feature engineering formulations, security defenses, and empirical adversarial benchmarks were designed, integrated, and verified by the author and collaborators.

---

## 📄 License

This project is licensed under the MIT License - see the LICENSE file for details.
