import os
import re
import sqlite3
import time
import secrets
from functools import wraps
from flask import Flask, g, jsonify, render_template, request, session
from werkzeug.security import check_password_hash, generate_password_hash

app = Flask(__name__)
app.secret_key = os.environ.get("KAAMSETU_SECRET", "kaamsetu-dev-secret-change-in-prod-2026")
DB_PATH = os.environ.get("KAAMSETU_DB", os.path.join(os.path.dirname(__file__), "kaamsetu.db"))

TRADES = [
    "Electrician", "Mechanic", "Plumber", "AC & appliance repair", "Carpenter",
    "Painter", "Cook", "House cleaner", "Mason / construction", "Gardener",
    "Welder / fabricator", "Driver", "Tailor", "Security guard",
    "Loader / helper", "Other"
]
SKILLS = {"skilled", "semi", "unskilled"}
EDUS = {"none", "p8", "p10", "p12", "iti", "grad", "pg"}
AVAILS = {"now", "week", "wknd", "busy"}

# In-memory token store for API Bearer tokens
API_TOKENS = {}  # token -> user_id


# -------------------- CORS & Error Handlers --------------------

@app.after_request
def add_cors_headers(response):
    response.headers["Access-Control-Allow-Origin"] = "*"
    response.headers["Access-Control-Allow-Headers"] = "Content-Type, Authorization"
    response.headers["Access-Control-Allow-Methods"] = "GET, POST, PUT, DELETE, OPTIONS"
    return response


@app.errorhandler(404)
def not_found(e):
    if request.path.startswith("/api/"):
        return jsonify({"error": "API route not found", "path": request.path}), 404
    return render_template("index.html"), 200


@app.errorhandler(500)
def server_error(e):
    if request.path.startswith("/api/"):
        return jsonify({"error": "Internal server error"}), 500
    return "Internal Server Error", 500


# -------------------- Database Setup --------------------

def get_db():
    if "db" not in g:
        g.db = sqlite3.connect(DB_PATH)
        g.db.row_factory = sqlite3.Row
        g.db.execute("PRAGMA foreign_keys = ON")
    return g.db


@app.teardown_appcontext
def close_db(exc):
    db = g.pop("db", None)
    if db is not None:
        db.close()


def init_db():
    db = sqlite3.connect(DB_PATH)
    db.row_factory = sqlite3.Row
    db.executescript("""
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        phone TEXT NOT NULL UNIQUE,
        password_hash TEXT NOT NULL,
        is_admin INTEGER NOT NULL DEFAULT 0,
        api_token TEXT DEFAULT '',
        created_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS workers (
        user_id INTEGER PRIMARY KEY,
        name TEXT NOT NULL,
        phone TEXT NOT NULL,
        trade TEXT NOT NULL,
        trade_other TEXT NOT NULL DEFAULT '',
        area TEXT NOT NULL,
        experience INTEGER NOT NULL DEFAULT 0,
        skill TEXT NOT NULL,
        education TEXT NOT NULL,
        credential TEXT NOT NULL DEFAULT '',
        show_cert INTEGER NOT NULL DEFAULT 0,
        tools INTEGER NOT NULL DEFAULT 0,
        rate INTEGER NOT NULL,
        avail TEXT NOT NULL DEFAULT 'now',
        emergency_service INTEGER NOT NULL DEFAULT 1,
        about TEXT NOT NULL DEFAULT '',
        verified INTEGER NOT NULL DEFAULT 0,
        rating REAL NOT NULL DEFAULT 5.0,
        total_reviews INTEGER NOT NULL DEFAULT 0,
        approval_status TEXT NOT NULL DEFAULT 'approved',
        is_active INTEGER NOT NULL DEFAULT 1,
        admin_note TEXT NOT NULL DEFAULT '',
        created_at INTEGER NOT NULL,
        updated_at INTEGER NOT NULL,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS requests (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        worker_id INTEGER NOT NULL,
        worker_name TEXT NOT NULL,
        customer_id INTEGER NOT NULL,
        customer_name TEXT NOT NULL,
        customer_phone TEXT NOT NULL DEFAULT '',
        area TEXT NOT NULL,
        details TEXT NOT NULL,
        booking_type TEXT NOT NULL DEFAULT 'standard',
        start_date TEXT NOT NULL,
        days INTEGER NOT NULL DEFAULT 1,
        status TEXT NOT NULL DEFAULT 'pending',
        cancel_reason TEXT NOT NULL DEFAULT '',
        completed_at INTEGER DEFAULT 0,
        rating INTEGER DEFAULT 0,
        review_text TEXT DEFAULT '',
        created_at INTEGER NOT NULL,
        updated_at INTEGER NOT NULL,
        FOREIGN KEY (worker_id) REFERENCES users(id) ON DELETE CASCADE,
        FOREIGN KEY (customer_id) REFERENCES users(id) ON DELETE CASCADE
    );
    """)

    # Safe column migrations
    wcols = {r[1] for r in db.execute("PRAGMA table_info(workers)").fetchall()}
    if "is_active" not in wcols:
        db.execute("ALTER TABLE workers ADD COLUMN is_active INTEGER NOT NULL DEFAULT 1")
    if "approval_status" not in wcols:
        db.execute("ALTER TABLE workers ADD COLUMN approval_status TEXT NOT NULL DEFAULT 'approved'")
    if "admin_note" not in wcols:
        db.execute("ALTER TABLE workers ADD COLUMN admin_note TEXT NOT NULL DEFAULT ''")
    if "emergency_service" not in wcols:
        db.execute("ALTER TABLE workers ADD COLUMN emergency_service INTEGER NOT NULL DEFAULT 1")
    if "rating" not in wcols:
        db.execute("ALTER TABLE workers ADD COLUMN rating REAL NOT NULL DEFAULT 5.0")
    if "total_reviews" not in wcols:
        db.execute("ALTER TABLE workers ADD COLUMN total_reviews INTEGER NOT NULL DEFAULT 0")

    rcols = {r[1] for r in db.execute("PRAGMA table_info(requests)").fetchall()}
    if "cancel_reason" not in rcols:
        db.execute("ALTER TABLE requests ADD COLUMN cancel_reason TEXT NOT NULL DEFAULT ''")
    if "booking_type" not in rcols:
        db.execute("ALTER TABLE requests ADD COLUMN booking_type TEXT NOT NULL DEFAULT 'standard'")
    if "completed_at" not in rcols:
        db.execute("ALTER TABLE requests ADD COLUMN completed_at INTEGER DEFAULT 0")
    if "rating" not in rcols:
        db.execute("ALTER TABLE requests ADD COLUMN rating INTEGER DEFAULT 0")
    if "review_text" not in rcols:
        db.execute("ALTER TABLE requests ADD COLUMN review_text TEXT DEFAULT ''")

    db.commit()
    db.close()


# -------------------- Helpers --------------------

def now_ms():
    return int(time.time() * 1000)


def clean_phone(v):
    d = re.sub(r"\D", "", str(v or ""))
    if len(d) == 12 and d.startswith("91"):
        d = d[2:]
    elif len(d) == 11 and d.startswith("0"):
        d = d[1:]
    return d


def phone_ok(d):
    return bool(re.match(r"^[6-9]\d{9}$", d))


def current_user():
    # 1. Bearer Token
    auth_header = request.headers.get("Authorization", "")
    if auth_header.startswith("Bearer "):
        token = auth_header.split(" ", 1)[1].strip()
        uid = API_TOKENS.get(token)
        if uid:
            row = get_db().execute(
                "SELECT id, name, phone, is_admin FROM users WHERE id = ?", (uid,)
            ).fetchone()
            if row:
                return dict(row)

    # 2. Session Cookie
    uid = session.get("user_id")
    if not uid:
        return None
    row = get_db().execute(
        "SELECT id, name, phone, is_admin FROM users WHERE id = ?", (uid,)
    ).fetchone()
    return dict(row) if row else None


def login_required(fn):
    @wraps(fn)
    def wrapper(*args, **kwargs):
        u = current_user()
        if not u:
            return jsonify({"error": "Please sign in first."}), 401
        g.user = u
        return fn(*args, **kwargs)
    return wrapper


def admin_required(fn):
    @wraps(fn)
    def wrapper(*args, **kwargs):
        u = current_user()
        if not u or not u["is_admin"]:
            return jsonify({"error": "Admin access required."}), 403
        g.user = u
        return fn(*args, **kwargs)
    return wrapper


def serialize_worker(row, viewer):
    w = dict(row)
    is_owner = viewer and viewer["id"] == w["user_id"]
    is_admin = viewer and bool(viewer["is_admin"])

    can_see_phone = bool(is_owner or is_admin)
    if viewer and not can_see_phone:
        acc = get_db().execute(
            "SELECT 1 FROM requests WHERE worker_id = ? AND customer_id = ? AND status IN ('accepted', 'completed') LIMIT 1",
            (w["user_id"], viewer["id"])
        ).fetchone()
        if acc:
            can_see_phone = True

    return {
        "id": str(w["user_id"]),
        "name": w["name"],
        "phone": w["phone"] if can_see_phone else "",
        "trade": w["trade"],
        "tradeOther": w["trade_other"],
        "area": w["area"],
        "experience": w["experience"],
        "skill": w["skill"],
        "education": w["education"],
        "credential": w["credential"],
        "showCert": bool(w["show_cert"]),
        "tools": bool(w["tools"]),
        "rate": w["rate"],
        "avail": w["avail"],
        "emergencyService": bool(w.get("emergency_service", 1)),
        "about": w["about"],
        "verified": bool(w["verified"]),
        "rating": round(float(w.get("rating") or 5.0), 1),
        "totalReviews": int(w.get("total_reviews") or 0),
        "approvalStatus": w["approval_status"],
        "isActive": bool(w["is_active"]),
        "adminNote": w["admin_note"] if (is_owner or is_admin) else "",
        "createdAt": w["created_at"],
        "updatedAt": w["updated_at"],
    }


# -------------------- Routes --------------------

@app.route("/")
def index():
    return render_template("index.html")


@app.route("/api/docs", methods=["GET"])
def api_docs():
    api_spec = {
        "title": "KaamSetu On-Demand Services API",
        "version": "1.0.0",
        "description": "On-demand home service platform API. Allows listing and filtering mechanics, electricians, plumbers, creating booking requests, managing status, ratings, and authentication.",
        "authentication": "Pass 'Authorization: Bearer <token>' header or use browser cookie session.",
        "endpoints": [
            {"path": "/api/me", "method": "GET", "description": "Get current signed-in user and worker profile"},
            {"path": "/api/register", "method": "POST", "description": "Register user account (first user becomes Admin)", "body": {"name": "String", "phone": "10-digit mobile", "password": "Password"}},
            {"path": "/api/login", "method": "POST", "description": "Sign in with phone and password", "body": {"phone": "10-digit mobile", "password": "Password"}},
            {"path": "/api/logout", "method": "POST", "description": "Sign out and invalidate session"},
            {"path": "/api/workers", "method": "GET", "description": "List approved & active workers (supports ?trade=...&area=...&q=...&emergency=1)"},
            {"path": "/api/workers/<id>", "method": "GET", "description": "Get worker profile and past reviews"},
            {"path": "/api/workers/me", "method": "POST", "description": "Create or update worker profile"},
            {"path": "/api/workers/me/status", "method": "POST", "description": "Toggle active / pause worker profile"},
            {"path": "/api/requests", "method": "GET", "description": "List all bookings for current user"},
            {"path": "/api/requests", "method": "POST", "description": "Create a new booking request"},
            {"path": "/api/requests/<id>/status", "method": "POST", "description": "Update request status (accepted, declined, completed, cancelled)"},
            {"path": "/api/requests/<id>/review", "method": "POST", "description": "Add star rating (1-5) and review"},
            {"path": "/api/stats", "method": "GET", "description": "Get platform-wide statistics"}
        ]
    }
    return jsonify(api_spec)


@app.route("/api/stats", methods=["GET"])
def api_stats():
    db = get_db()
    total_workers = db.execute("SELECT COUNT(*) FROM workers WHERE is_active = 1 AND approval_status = 'approved'").fetchone()[0]
    total_requests = db.execute("SELECT COUNT(*) FROM requests").fetchone()[0]
    completed_jobs = db.execute("SELECT COUNT(*) FROM requests WHERE status = 'completed'").fetchone()[0]
    return jsonify({
        "activeWorkers": total_workers,
        "totalBookings": total_requests,
        "completedJobs": completed_jobs,
        "tradesAvailable": len(TRADES)
    })


# -------------------- Auth Endpoints --------------------

@app.route("/api/me", methods=["GET"])
def api_me():
    u = current_user()
    if not u:
        return jsonify({"user": None, "worker": None})
    w = get_db().execute("SELECT * FROM workers WHERE user_id = ?", (u["id"],)).fetchone()
    return jsonify({
        "user": u,
        "worker": serialize_worker(w, u) if w else None
    })


@app.route("/api/register", methods=["POST"])
def api_register():
    data = request.get_json(silent=True) or {}
    name = str(data.get("name", "")).strip()[:60]
    phone = clean_phone(data.get("phone"))
    password = str(data.get("password", ""))

    if not name:
        return jsonify({"error": "Enter your full name."}), 400
    if not phone_ok(phone):
        return jsonify({"error": "Enter a valid 10-digit Indian mobile number."}), 400
    if len(password) < 4:
        return jsonify({"error": "Password must be at least 4 characters."}), 400

    db = get_db()
    if db.execute("SELECT 1 FROM users WHERE phone = ?", (phone,)).fetchone():
        return jsonify({"error": "This mobile number is already registered. Please sign in."}), 409

    # First registered user automatically becomes Admin
    user_count = db.execute("SELECT COUNT(*) FROM users").fetchone()[0]
    is_admin = 1 if user_count == 0 else 0

    token = secrets.token_hex(20)
    cur = db.execute(
        "INSERT INTO users (name, phone, password_hash, is_admin, api_token, created_at) VALUES (?, ?, ?, ?, ?, ?)",
        (name, phone, generate_password_hash(password), is_admin, token, now_ms())
    )
    db.commit()
    uid = cur.lastrowid
    session["user_id"] = uid
    API_TOKENS[token] = uid

    return jsonify({
        "user": {"id": uid, "name": name, "phone": phone, "is_admin": is_admin},
        "token": token
    })


@app.route("/api/login", methods=["POST"])
def api_login():
    data = request.get_json(silent=True) or {}
    phone = clean_phone(data.get("phone"))
    password = str(data.get("password", ""))

    row = get_db().execute("SELECT * FROM users WHERE phone = ?", (phone,)).fetchone()
    if not row or not check_password_hash(row["password_hash"], password):
        return jsonify({"error": "Incorrect mobile number or password."}), 401

    session["user_id"] = row["id"]
    token = row["api_token"] or secrets.token_hex(20)
    if not row["api_token"]:
        get_db().execute("UPDATE users SET api_token = ? WHERE id = ?", (token, row["id"]))
        get_db().commit()
    API_TOKENS[token] = row["id"]

    return jsonify({
        "user": {"id": row["id"], "name": row["name"], "phone": row["phone"], "is_admin": row["is_admin"]},
        "token": token
    })


@app.route("/api/logout", methods=["POST"])
def api_logout():
    session.clear()
    return jsonify({"ok": True})


# -------------------- Worker Profiles --------------------

@app.route("/api/workers", methods=["GET"])
def api_list_workers():
    viewer = current_user()
    db = get_db()
    
    trade = request.args.get("trade", "").strip()
    area = request.args.get("area", "").strip()
    query = request.args.get("q", "").strip()
    emergency_only = request.args.get("emergency", "").strip()

    sql = "SELECT * FROM workers WHERE approval_status = 'approved' AND is_active = 1"
    params = []

    if trade:
        sql += " AND trade = ?"
        params.append(trade)
    if emergency_only in ("1", "true"):
        sql += " AND emergency_service = 1"
    if area:
        sql += " AND area LIKE ?"
        params.append(f"%{area}%")
    if query:
        sql += " AND (name LIKE ? OR about LIKE ? OR area LIKE ? OR trade LIKE ?)"
        q = f"%{query}%"
        params.extend([q, q, q, q])

    sql += " ORDER BY updated_at DESC"
    rows = db.execute(sql, params).fetchall()
    return jsonify([serialize_worker(r, viewer) for r in rows])


@app.route("/api/workers/<int:worker_id>", methods=["GET"])
def api_get_worker_details(worker_id):
    viewer = current_user()
    db = get_db()
    row = db.execute("SELECT * FROM workers WHERE user_id = ?", (worker_id,)).fetchone()
    if not row:
        return jsonify({"error": "Worker not found"}), 404

    reviews = db.execute("""
        SELECT r.customer_name, r.rating, r.review_text, r.completed_at
        FROM requests r
        WHERE r.worker_id = ? AND r.rating > 0
        ORDER BY r.completed_at DESC LIMIT 10
    """, (worker_id,)).fetchall()

    worker_data = serialize_worker(row, viewer)
    worker_data["reviews"] = [dict(rev) for rev in reviews]
    return jsonify(worker_data)


@app.route("/api/workers/me", methods=["POST"])
@login_required
def api_save_worker():
    data = request.get_json(silent=True) or {}
    name = str(data.get("name", "")).strip()[:60]
    phone = clean_phone(data.get("phone"))
    trade = str(data.get("trade", "")).strip()
    trade_other = str(data.get("tradeOther", "")).strip()[:40]
    area = str(data.get("area", "")).strip()[:60]
    skill = str(data.get("skill", "skilled")).strip()
    education = str(data.get("education", "none")).strip()
    credential = str(data.get("credential", "")).strip()[:100]
    show_cert = 1 if data.get("showCert") else 0
    tools = 1 if data.get("tools") else 0
    avail = str(data.get("avail", "now")).strip()
    emergency_service = 1 if data.get("emergencyService", True) else 0
    about = str(data.get("about", "")).strip()[:400]

    try:
        experience = int(data.get("experience", 0))
        rate = int(data.get("rate", 500))
    except (TypeError, ValueError):
        return jsonify({"error": "Experience and rate must be numbers."}), 400

    if not name:
        return jsonify({"error": "Add your name."}), 400
    if not phone_ok(phone):
        return jsonify({"error": "Enter a 10-digit mobile number."}), 400
    if trade not in TRADES:
        return jsonify({"error": "Choose a valid trade."}), 400
    if trade == "Other" and not trade_other:
        return jsonify({"error": "Name your trade."}), 400
    if not area:
        return jsonify({"error": "Add the area you work in."}), 400
    if experience < 0 or experience > 60:
        return jsonify({"error": "Enter years of experience between 0 and 60."}), 400
    if skill not in SKILLS:
        skill = "skilled"
    if education not in EDUS:
        education = "none"
    if rate < 100 or rate > 20000:
        return jsonify({"error": "Daily rate must be between ₹100 and ₹20,000."}), 400
    if avail not in AVAILS:
        avail = "now"

    db = get_db()
    uid = g.user["id"]
    prev = db.execute("SELECT * FROM workers WHERE user_id = ?", (uid,)).fetchone()
    ts = now_ms()

    # Automatically approve user-added workers so they appear instantly
    new_status = "approved"

    if prev:
        db.execute("""
            UPDATE workers SET
                name=?, phone=?, trade=?, trade_other=?, area=?, experience=?,
                skill=?, education=?, credential=?, show_cert=?, tools=?, rate=?,
                avail=?, emergency_service=?, about=?, approval_status=?, updated_at=?
            WHERE user_id=?
        """, (
            name, phone, trade, trade_other if trade == "Other" else "", area,
            experience, skill, education, credential, show_cert, tools, rate,
            avail, emergency_service, about, new_status, ts, uid
        ))
    else:
        db.execute("""
            INSERT INTO workers (
                user_id, name, phone, trade, trade_other, area, experience,
                skill, education, credential, show_cert, tools, rate, avail,
                emergency_service, about, verified, rating, total_reviews,
                approval_status, is_active, admin_note, created_at, updated_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, 5.0, 0, ?, 1, '', ?, ?)
        """, (
            uid, name, phone, trade, trade_other if trade == "Other" else "", area,
            experience, skill, education, credential, show_cert, tools, rate,
            avail, emergency_service, about, new_status, ts, ts
        ))

    db.commit()
    row = db.execute("SELECT * FROM workers WHERE user_id = ?", (uid,)).fetchone()
    return jsonify({"worker": serialize_worker(row, g.user)})


@app.route("/api/workers/me/status", methods=["POST"])
@login_required
def api_toggle_worker_active():
    data = request.get_json(silent=True) or {}
    is_active = 1 if data.get("isActive") else 0
    db = get_db()
    uid = g.user["id"]
    prev = db.execute("SELECT * FROM workers WHERE user_id = ?", (uid,)).fetchone()
    if not prev:
        return jsonify({"error": "No worker profile found."}), 404

    db.execute(
        "UPDATE workers SET is_active = ?, updated_at = ? WHERE user_id = ?",
        (is_active, now_ms(), uid)
    )
    db.commit()
    row = db.execute("SELECT * FROM workers WHERE user_id = ?", (uid,)).fetchone()
    return jsonify({"worker": serialize_worker(row, g.user)})


@app.route("/api/workers/me", methods=["DELETE"])
@login_required
def api_delete_worker():
    db = get_db()
    db.execute("DELETE FROM workers WHERE user_id = ?", (g.user["id"],))
    db.commit()
    return jsonify({"ok": True})


# -------------------- Admin Moderation --------------------

@app.route("/api/admin/workers", methods=["GET"])
@admin_required
def api_admin_workers():
    rows = get_db().execute("SELECT * FROM workers ORDER BY updated_at DESC").fetchall()
    return jsonify([serialize_worker(r, g.user) for r in rows])


@app.route("/api/admin/workers/<int:worker_id>/review", methods=["POST"])
@admin_required
def api_admin_review_worker(worker_id):
    data = request.get_json(silent=True) or {}
    decision = str(data.get("decision", "")).strip()
    note = str(data.get("note", "")).strip()[:200]
    verified = 1 if data.get("verified") else 0

    if decision not in {"approved", "rejected", "pending"}:
        return jsonify({"error": "Invalid decision."}), 400

    db = get_db()
    row = db.execute("SELECT * FROM workers WHERE user_id = ?", (worker_id,)).fetchone()
    if not row:
        return jsonify({"error": "Worker profile not found."}), 404

    db.execute(
        "UPDATE workers SET approval_status = ?, verified = ?, admin_note = ?, updated_at = ? WHERE user_id = ?",
        (decision, verified if decision == "approved" else 0, note, now_ms(), worker_id)
    )
    db.commit()
    updated = db.execute("SELECT * FROM workers WHERE user_id = ?", (worker_id,)).fetchone()
    return jsonify({"worker": serialize_worker(updated, g.user)})


# -------------------- Hire Requests --------------------

@app.route("/api/requests", methods=["GET"])
@login_required
def api_list_requests():
    uid = g.user["id"]
    rows = get_db().execute("""
        SELECT r.*, w.phone AS worker_phone
        FROM requests r
        LEFT JOIN workers w ON w.user_id = r.worker_id
        WHERE r.worker_id = ? OR r.customer_id = ?
        ORDER BY r.created_at DESC
    """, (uid, uid)).fetchall()

    out = []
    for r in rows:
        d = dict(r)
        show_worker_phone = (d["worker_id"] == uid) or (d["customer_id"] == uid and d["status"] in ('accepted', 'completed'))
        out.append({
            "id": str(d["id"]),
            "workerId": str(d["worker_id"]),
            "workerName": d["worker_name"],
            "workerPhone": (d["worker_phone"] or "") if show_worker_phone else "",
            "customerId": str(d["customer_id"]),
            "customerName": d["customer_name"],
            "customerPhone": d["customer_phone"],
            "area": d["area"],
            "details": d["details"],
            "bookingType": d.get("booking_type", "standard"),
            "startDate": d["start_date"],
            "days": d["days"],
            "status": d["status"],
            "cancelReason": d["cancel_reason"] or "",
            "completedAt": d.get("completed_at", 0),
            "rating": d.get("rating", 0),
            "reviewText": d.get("review_text", ""),
            "createdAt": d["created_at"],
            "updatedAt": d["updated_at"],
        })
    return jsonify(out)


@app.route("/api/requests", methods=["POST"])
@login_required
def api_create_request():
    data = request.get_json(silent=True) or {}
    try:
        worker_id = int(data.get("workerId"))
        days = int(data.get("days") or 1)
    except (TypeError, ValueError):
        return jsonify({"error": "Invalid worker or days count."}), 400

    customer_name = str(data.get("customerName", "")).strip()[:60]
    customer_phone = clean_phone(data.get("customerPhone"))
    area = str(data.get("area", "")).strip()[:100]
    details = str(data.get("details", "")).strip()[:400]
    start_date = str(data.get("startDate", "")).strip()[:20]
    booking_type = str(data.get("bookingType", "standard")).strip()

    uid = g.user["id"]
    if worker_id == uid:
        return jsonify({"error": "You cannot book or send a hire request to yourself."}), 400
    if not customer_name:
        return jsonify({"error": "Please enter your name."}), 400
    if data.get("customerPhone") and not phone_ok(customer_phone):
        return jsonify({"error": "Enter a valid 10-digit mobile number."}), 400
    if not area:
        return jsonify({"error": "Please specify the work location / address."}), 400
    if len(details) < 5:
        return jsonify({"error": "Describe the job in at least a few words."}), 400
    if not start_date:
        return jsonify({"error": "Please pick a start date."}), 400
    if days < 1 or days > 90:
        return jsonify({"error": "Days needed must be between 1 and 90."}), 400

    db = get_db()
    worker = db.execute(
        "SELECT * FROM workers WHERE user_id = ? AND approval_status = 'approved' AND is_active = 1",
        (worker_id,)
    ).fetchone()
    if not worker:
        return jsonify({"error": "This worker is currently unavailable."}), 404

    dup = db.execute(
        "SELECT 1 FROM requests WHERE customer_id = ? AND worker_id = ? AND status IN ('pending', 'accepted')",
        (uid, worker_id)
    ).fetchone()
    if dup:
        return jsonify({"error": f"You already have an active request with {worker['name']}."}), 409

    ts = now_ms()
    cur = db.execute("""
        INSERT INTO requests (
            worker_id, worker_name, customer_id, customer_name, customer_phone,
            area, details, booking_type, start_date, days, status, cancel_reason,
            completed_at, rating, review_text, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', '', 0, 0, '', ?, ?)
    """, (worker_id, worker["name"], uid, customer_name, customer_phone, area, details, booking_type, start_date, days, ts, ts))
    db.commit()
    return jsonify({"id": str(cur.lastrowid), "message": "Booking request sent successfully."})


@app.route("/api/requests/<int:req_id>/status", methods=["POST"])
@login_required
def api_update_request_status(req_id):
    data = request.get_json(silent=True) or {}
    new_status = str(data.get("status", "")).strip()
    cancel_reason = str(data.get("reason", "")).strip()[:200]

    db = get_db()
    req = db.execute("SELECT * FROM requests WHERE id = ?", (req_id,)).fetchone()
    if not req:
        return jsonify({"error": "Request not found."}), 404

    uid = g.user["id"]
    completed_at = req["completed_at"]

    if req["worker_id"] == uid:
        if new_status in {"accepted", "declined"}:
            if req["status"] != "pending":
                return jsonify({"error": "You can only accept or decline pending requests."}), 400
        elif new_status == "completed":
            if req["status"] != "accepted":
                return jsonify({"error": "Only accepted jobs can be marked as completed."}), 400
            completed_at = now_ms()
        else:
            return jsonify({"error": "Invalid status transition for worker."}), 400

    elif req["customer_id"] == uid:
        if new_status == "cancelled":
            if req["status"] not in {"pending", "accepted"}:
                return jsonify({"error": "Only pending or accepted requests can be cancelled."}), 400
        elif new_status == "completed":
            if req["status"] != "accepted":
                return jsonify({"error": "Only accepted jobs can be marked as completed."}), 400
            completed_at = now_ms()
        else:
            return jsonify({"error": "Customer can only cancel or mark completed."}), 400
    else:
        return jsonify({"error": "Not authorized for this request."}), 403

    db.execute("""
        UPDATE requests SET
            status = ?,
            cancel_reason = ?,
            completed_at = ?,
            updated_at = ?
        WHERE id = ?
    """, (
        new_status,
        cancel_reason if new_status == "cancelled" else req["cancel_reason"],
        completed_at,
        now_ms(),
        req_id
    ))
    db.commit()
    return jsonify({"ok": True, "status": new_status})


@app.route("/api/requests/<int:req_id>/review", methods=["POST"])
@login_required
def api_review_request(req_id):
    data = request.get_json(silent=True) or {}
    try:
        stars = int(data.get("rating", 5))
    except (TypeError, ValueError):
        return jsonify({"error": "Rating must be a number between 1 and 5."}), 400

    if stars < 1 or stars > 5:
        return jsonify({"error": "Rating must be between 1 and 5."}), 400

    review_text = str(data.get("review", "")).strip()[:300]

    db = get_db()
    req = db.execute("SELECT * FROM requests WHERE id = ?", (req_id,)).fetchone()
    if not req:
        return jsonify({"error": "Request not found."}), 404

    uid = g.user["id"]
    if req["customer_id"] != uid:
        return jsonify({"error": "Only the booking customer can leave a review."}), 403
    if req["status"] != "completed":
        return jsonify({"error": "You can only review completed jobs."}), 400
    if req["rating"] > 0:
        return jsonify({"error": "You have already reviewed this service."}), 400

    db.execute("""
        UPDATE requests SET rating = ?, review_text = ?, updated_at = ? WHERE id = ?
    """, (stars, review_text, now_ms(), req_id))

    worker_id = req["worker_id"]
    stats = db.execute("""
        SELECT AVG(rating) as avg_rating, COUNT(*) as cnt
        FROM requests
        WHERE worker_id = ? AND rating > 0
    """, (worker_id,)).fetchone()

    new_rating = round(stats["avg_rating"], 1) if stats["cnt"] > 0 else 5.0
    db.execute("""
        UPDATE workers SET rating = ?, total_reviews = total_reviews + 1 WHERE user_id = ?
    """, (new_rating, worker_id))

    db.commit()
    return jsonify({"ok": True, "workerRating": new_rating})


init_db()

if __name__ == "__main__":
    port = int(os.environ.get("PORT", 5000))
    app.run(host="0.0.0.0", port=port, debug=True)
