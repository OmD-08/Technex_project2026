# ⚡ KaamSetu - Blinkit for On-Demand Home Handymen & Mechanics

> Instant doorstep repair & service platform: Book verified Mechanics, Electricians, Plumbers, AC technicians, and Handymen with 15–30 min emergency arrival or scheduled appointments.

---

## 🚀 Key Features

1. **Blinkit-Speed Instant Service (⚡ 15-30 Min Arrival)**
   - Emergency road-side breakdown or home repair toggle.
   - Quick category grid with single-click filtering (Electrician, Mechanic, Plumber, AC Repair, Carpenter, Cleaner, Cook, Painter).

2. **Full-Stack Architecture with SQLite & REST API**
   - **Backend**: Python Flask REST API with SQLite database, password hashing (scrypt via Werkzeug), session authentication, and API Bearer tokens.
   - **Frontend**: Responsive single-page application (Plus Jakarta Sans, high-contrast dark/light mode, mobile-first design).
   - **Database**: Auto-migrated schema with foreign keys, index-backed lookups, ratings, reviews, and status tracking.

3. **Privacy First & Trust Engine**
   - Workers' direct phone numbers are protected from public scraping and only revealed when a booking is confirmed.
   - Admin moderation queue: all new worker profiles go to an admin review before going live.
   - Verified badging and star ratings (1–5 ★) recalculated automatically upon job completion.

4. **Ready for Hackathon Demos**
   - Auto-seeded with 6 realistic certified technicians, 1 demo customer account, and 1 admin account.
   - **One-Click Quick Login** bar in the UI to instantly switch between Customer, Electrician, Mechanic, and Admin personas without typing.
   - Built-in interactive API documentation tab (`#api`) and JSON API schema (`/api/docs`).

---

## 🛠️ Quick Start

### 1. Install Dependencies
```bash
pip install -r requirements.txt
```

### 2. Run the Application
```bash
python app.py
```
Open **[http://localhost:5000](http://localhost:5000)** in your browser.

---

## 🔑 Demo Credentials (Ready-to-Use)

| Persona | Name | Mobile Number | Password | Role |
|---|---|---|---|---|
| **Admin** | KaamSetu Admin | `9876543210` | `admin123` | Platform Admin / Verification |
| **Customer** | Rohan Verma | `9811122233` | `user123` | Can book & review technicians |
| **Electrician** | Rajesh Sharma | `9822334455` | `worker123` | Verified Electrician (Delhi) |
| **Mechanic** | Vikram Singh | `9833445566` | `worker123` | Bike & Car Breakdown Specialist |
| **Plumber** | Sunil Prajapati | `9844556677` | `worker123` | Pipe & Fitting Specialist |

*(You can also click any of the persona buttons on the top demo strip in the UI to log in with 1 click).*

---

## 📡 REST API Documentation

Base URL: `http://localhost:5000`

### Headers
Pass authentication via cookies or standard authorization header:
```http
Authorization: Bearer <token>
Content-Type: application/json
```

### Endpoints Overview

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/docs` | Full JSON API specification |
| `GET` | `/api/stats` | Platform statistics (active workers, total bookings, etc.) |
| `POST` | `/api/register` | Register new customer or worker account |
| `POST` | `/api/login` | Sign in (returns user details & bearer token) |
| `GET` | `/api/me` | Current authenticated session & worker profile |
| `GET` | `/api/workers` | List active & approved workers (query by `trade`, `area`, `q`, `emergency`) |
| `GET` | `/api/workers/<id>` | Worker profile details and latest customer reviews |
| `POST` | `/api/workers/me` | Create or update worker profile |
| `POST` | `/api/workers/me/status` | Pause / reactivate worker profile |
| `GET` | `/api/requests` | List incoming and outgoing bookings |
| `POST` | `/api/requests` | Place an instant or scheduled booking |
| `POST` | `/api/requests/<id>/status` | Update status (`accepted`, `declined`, `completed`, `cancelled`) |
| `POST` | `/api/requests/<id>/review` | Submit star rating (1–5) and review |
| `GET` | `/api/admin/workers` | Admin queue of all profiles |
| `POST` | `/api/admin/workers/<id>/review` | Admin review decision (`approved`, `rejected`) |

---

## 🧪 Testing

Run the automated test suite:
```bash
python test_app.py
```
Tests auth, worker discovery, bookings, job completion, ratings, cancellation, and admin moderation.
