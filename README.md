# RasoiLink — Surplus Food Redistribution Matching Engine
> **Ministry of Food Processing Industries (MoFPI) — Hackathon Problem Statement 06**

RasoiLink is a complete, production-ready full-stack web application designed to eliminate edible surplus food waste and combat hunger by algorithmically connecting commercial food kitchens (restaurants, hostels, caterers) with nearby verified NGOs, food rescue volunteers, and community shelters.

---

## 🌟 Key Features

### 1. Zero Paid Map API Fees
- Uses **Leaflet (`react-leaflet`)** with high-resolution **OpenStreetMap tiles**.
- **Haversine formula in pure JS** for instant sub-millisecond distance sorting.
- **Project OSRM public API** (`https://router.project-osrm.org`) for real turn-by-turn road routes, road kilometer distance, and driving ETA polyline renderings.
- Direct **"Open in Google Maps"** navigation link for dispatch drivers.

### 2. FSSAI Shelf-Life & Logistics Predictor
- The donor form predicts remaining safe shelf life from food type, time since preparation, and cold-chain confirmation.
- Unsafe predictions block listing submission. Safe predictions provide an FSSAI rule, storage instructions, and specific NGO transportation guidance.
- The donor form calls `/api/predict-shelf-life`; the Meta Model API key remains server-side as `MODE_API_KEY`.
- Vite serves the endpoint in development. Production must support the repository's `api/predict-shelf-life.js` serverless function and configure `MODE_API_KEY` in its server environment.

### 3. Dual-Engine AI Cold-Chain & Food Safety Advisor
- Automatically analyzes food name, category, quantity, and remaining shelf life.
- Evaluates against **FSSAI and MoFPI food safety protocols** (with optional Gemini LLM API integration via `VITE_LLM_API_KEY`).
- Outputs:
  1. *Preferred Storage Type* (e.g., Thermal Hot Holding Container >60°C, Rapid Chill Cold Storage 2–4°C, Dry Pantry)
  2. *Safe Transit Window*
  3. *Spoilage Prevention Tip*
  4. *HACCP Critical Safety Check*

### 4. Strict 5-Stage Handshake & State Machine
Every surplus food batch follows an enforceable lifecycle:
```
[1: available] 
      │  (Acceptor taps "Accepted / Request Pickup")
      ▼
[2: pending_donor_approval] ──(1-Hour Mutual Confirmation Window)──► [auto-revert to available if expired]
      │  (Donor taps "Confirm Request")
      ▼
[3: reserved] ──(Visibility Lock: Hidden from all other NGOs)
      │  (Donor taps "Order Picked Up" at handover)
      ▼
[4: picked_up] ──(48-Hour Live Proof Countdown Timer)
      │  (Acceptor uploads beneficiary count + distribution photo)
      ▼
[5: verified] ──(Closed Trust Loop: Photo verified, global impact counter incremented)
```

### 5. Hackathon Time Machine / Demo Fast-Forward Widget
Judges can test live timer behaviors in real time:
- **+1 Hour:** Simulates 1-hour mutual handshake timer expiration and shelf-life urgency decay.
- **+48 Hours:** Simulates the 48-hour post-pickup proof submission deadline.
- **Reset to Real Clock:** Instantly restores original timestamps.

---

## 🚀 One-Click Pre-Seeded Demo Personas (LPU / Phagwara, Punjab)

The application comes pre-configured with realistic personas centered around **Lovely Professional University (LPU) & Phagwara, Punjab (`31.2554, 75.7049`)**:

| Role | Persona Name | Organization | Phone | Location |
| :--- | :--- | :--- | :--- | :--- |
| **Donor 1** | Jaspreet Singh | Haveli Heritage Restaurant | `+91 98140 22345` | NH-1 GT Road, Phagwara |
| **Donor 2** | Rajesh Sharma | LPU Central Hostel Mess BH-4 | `+91 98765 43210` | LPU Campus, Phagwara |
| **Acceptor 1** | Sarabjeet Kaur | Goonj Seva Mission NGO | `+91 94172 88990` | Model Town, Phagwara |
| **Acceptor 2** | Amanjot Verma | Robin Hood Army Phagwara Chapter | `+91 98881 12345` | Town Hall, Phagwara |

---

## 🛠️ Tech Stack & Architecture

- **Frontend:** React 18 (Vite) + Tailwind CSS + Lucide Icons + Canvas Confetti
- **Mapping & GIS:** `react-leaflet` + Leaflet + OpenStreetMap + Project OSRM Routing Engine
- **Backend & Database:** Supabase (Auth, PostgreSQL database, Storage bucket for distribution proof photos) with zero-config local storage fallback
- **Security:** Strict `.env` credential isolation (`.env.example` included)

---

## ⚙️ Quick Start

### 1. Install Dependencies
```bash
npm install
```

### 2. Environment Variables (Optional)
Copy `.env.example` to `.env`:
```bash
cp .env.example .env
```
*(Without Supabase credentials, demo listings are stored only in this browser and do not sync across devices.)*

### 3. Run Development Server
```bash
npm run dev
```
Open [http://localhost:5173](http://localhost:5173) in your browser.

### 4. Build for Production
```bash
npm run build
```

---

## 🗄️ Database Setup (Supabase PostgreSQL)

To share donor posts and pickup requests across devices:
1. Create a project at [supabase.com](https://supabase.com).
2. Open the **SQL Editor** in Supabase and paste the contents of `supabase/schema.sql`.
3. It creates:
   - `profiles` table with RLS
   - `donations` table with the 5-stage status check
   - `impact_proofs` table for stage 5 closed loop verification
   - `food-proofs` Storage bucket for photos
   - Demo login profiles; no sample food listings are seeded into the shared feed.
4. Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` in your `.env` (or `VITE_SUPABASE_ANON_KEY` for older projects). Never use a Supabase secret/service-role key in the browser app.
5. For an existing project, run `supabase/migrations/20261130_sync_donation_feed.sql` and `supabase/migrations/20261201_ai_shelf_life_prediction.sql` in the SQL Editor.
6. Restart the Vite server after changing `.env`.

With Supabase configured, posts and lifecycle changes are read from the shared database and delivered through Supabase Realtime. Without it, the app clearly runs in browser-local demo mode.

Set `MODE_API_KEY` in `.env` for the local Meta Model API predictor. The key must not use a `VITE_` prefix. For production, configure it as a server-only environment variable on the platform hosting the serverless API function.
