import os
import json
import unittest
import tempfile
import sqlite3

# Point to temporary or test DB for tests
test_db_fd, test_db_path = tempfile.mkstemp()
os.environ["KAAMSETU_DB"] = test_db_path
os.environ["KAAMSETU_SECRET"] = "test-secret-key-123"

from app import app, init_db, get_db

class KaamSetuTestCase(unittest.TestCase):
    def setUp(self):
        app.config['TESTING'] = True
        self.client = app.test_client()
        with app.app_context():
            init_db()

    def tearDown(self):
        pass

    def test_01_index_and_docs(self):
        # Index route
        res = self.client.get("/")
        self.assertEqual(res.status_code, 200)
        self.assertIn(b"KaamSetu", res.data)

        # API Docs
        res = self.client.get("/api/docs")
        self.assertEqual(res.status_code, 200)
        data = res.get_json()
        self.assertEqual(data["version"], "1.0.0")
        self.assertTrue(len(data["endpoints"]) >= 10)

        # Stats
        res = self.client.get("/api/stats")
        self.assertEqual(res.status_code, 200)
        stats = res.get_json()
        self.assertTrue(stats["activeWorkers"] >= 6)

    def test_02_seeded_workers(self):
        res = self.client.get("/api/workers")
        self.assertEqual(res.status_code, 200)
        workers = res.get_json()
        self.assertTrue(len(workers) >= 6)
        
        # Check trades
        trades = {w["trade"] for w in workers}
        self.assertIn("Electrician", trades)
        self.assertIn("Mechanic", trades)
        self.assertIn("Plumber", trades)

        # Test filter by trade
        res_elec = self.client.get("/api/workers?trade=Electrician")
        elec_workers = res_elec.get_json()
        self.assertTrue(len(elec_workers) >= 1)
        self.assertTrue(all(w["trade"] == "Electrician" for w in elec_workers))

        # Test single worker view
        w_id = workers[0]["id"]
        res_single = self.client.get(f"/api/workers/{w_id}")
        self.assertEqual(res_single.status_code, 200)
        self.assertEqual(res_single.get_json()["name"], workers[0]["name"])

    def test_03_auth_flow(self):
        # Register new user
        reg_res = self.client.post("/api/register", json={
            "name": "Arjun Sharma",
            "phone": "9998887777",
            "password": "pass1234"
        })
        self.assertEqual(reg_res.status_code, 200)
        reg_data = reg_res.get_json()
        self.assertIn("token", reg_data)
        token = reg_data["token"]

        # Check /api/me with token
        me_res = self.client.get("/api/me", headers={"Authorization": f"Bearer {token}"})
        self.assertEqual(me_res.status_code, 200)
        self.assertEqual(me_res.get_json()["user"]["name"], "Arjun Sharma")

        # Test Login
        login_res = self.client.post("/api/login", json={
            "phone": "9998887777",
            "password": "pass1234"
        })
        self.assertEqual(login_res.status_code, 200)
        self.assertIn("token", login_res.get_json())

        # Bad login
        bad_login = self.client.post("/api/login", json={
            "phone": "9998887777",
            "password": "wrong"
        })
        self.assertEqual(bad_login.status_code, 401)

    def test_04_booking_lifecycle_and_rating(self):
        # Login as customer Rohan (9811122233 / user123)
        cust_login = self.client.post("/api/login", json={
            "phone": "9811122233",
            "password": "user123"
        })
        cust_token = cust_login.get_json()["token"]

        # Find Electrician Rajesh (phone 9822334455)
        workers = self.client.get("/api/workers?trade=Electrician").get_json()
        rajesh = next(w for w in workers if "Rajesh" in w["name"])
        rajesh_id = rajesh["id"]

        # Verify customer cannot see rajesh's phone before request acceptance
        self.assertEqual(rajesh["phone"], "")

        # Create booking request
        book_res = self.client.post("/api/requests", 
            headers={"Authorization": f"Bearer {cust_token}"},
            json={
                "workerId": rajesh_id,
                "customerName": "Rohan Verma",
                "customerPhone": "9811122233",
                "area": "Noida Sector 62",
                "details": "Spark in switchboard, urgent repair",
                "startDate": "2026-11-27",
                "bookingType": "instant",
                "days": 1
            }
        )
        self.assertEqual(book_res.status_code, 200)
        req_id = book_res.get_json()["id"]

        # Login as Rajesh (worker)
        work_login = self.client.post("/api/login", json={
            "phone": "9822334455",
            "password": "worker123"
        })
        work_token = work_login.get_json()["token"]

        # Worker accepts request
        accept_res = self.client.post(f"/api/requests/{req_id}/status",
            headers={"Authorization": f"Bearer {work_token}"},
            json={"status": "accepted"}
        )
        self.assertEqual(accept_res.status_code, 200)

        # Customer checks requests and can now see worker phone
        cust_reqs = self.client.get("/api/requests", headers={"Authorization": f"Bearer {cust_token}"}).get_json()
        my_req = next(r for r in cust_reqs if r["id"] == str(req_id))
        self.assertEqual(my_req["status"], "accepted")
        self.assertEqual(my_req["workerPhone"], "9822334455")

        # Mark completed
        comp_res = self.client.post(f"/api/requests/{req_id}/status",
            headers={"Authorization": f"Bearer {work_token}"},
            json={"status": "completed"}
        )
        self.assertEqual(comp_res.status_code, 200)

        # Customer leaves 5 star review
        rev_res = self.client.post(f"/api/requests/{req_id}/review",
            headers={"Authorization": f"Bearer {cust_token}"},
            json={"rating": 5, "review": "Fixed the switchboard within 20 mins! Excellent work."}
        )
        self.assertEqual(rev_res.status_code, 200)

    def test_05_cancellation_flow(self):
        # Login as customer
        cust_login = self.client.post("/api/login", json={
            "phone": "9811122233",
            "password": "user123"
        })
        cust_token = cust_login.get_json()["token"]

        # Find Vikram (Mechanic)
        workers = self.client.get("/api/workers?trade=Mechanic").get_json()
        vikram = workers[0]

        # Book
        book_res = self.client.post("/api/requests", 
            headers={"Authorization": f"Bearer {cust_token}"},
            json={
                "workerId": vikram["id"],
                "customerName": "Rohan Verma",
                "customerPhone": "9811122233",
                "area": "Indirapuram",
                "details": "Car battery jumpstart",
                "startDate": "2026-11-27",
                "bookingType": "instant",
                "days": 1
            }
        )
        self.assertEqual(book_res.status_code, 200)
        req_id = book_res.get_json()["id"]

        # Customer cancels
        cancel_res = self.client.post(f"/api/requests/{req_id}/status",
            headers={"Authorization": f"Bearer {cust_token}"},
            json={"status": "cancelled", "reason": "Friend gave jumpstart"}
        )
        self.assertEqual(cancel_res.status_code, 200)

        # Verify status is cancelled with reason
        reqs = self.client.get("/api/requests", headers={"Authorization": f"Bearer {cust_token}"}).get_json()
        canceled_req = next(r for r in reqs if r["id"] == str(req_id))
        self.assertEqual(canceled_req["status"], "cancelled")
        self.assertEqual(canceled_req["cancelReason"], "Friend gave jumpstart")

    def test_06_admin_moderation(self):
        # Login as Admin (9876543210 / admin123)
        admin_login = self.client.post("/api/login", json={
            "phone": "9876543210",
            "password": "admin123"
        })
        admin_token = admin_login.get_json()["token"]

        # List all workers as admin
        admin_workers = self.client.get("/api/admin/workers", headers={"Authorization": f"Bearer {admin_token}"}).get_json()
        self.assertTrue(len(admin_workers) >= 6)

        # Register a new worker who starts in pending state
        new_w_login = self.client.post("/api/register", json={
            "name": "Karan Painter",
            "phone": "9911223344",
            "password": "pass1234"
        })
        w_token = new_w_login.get_json()["token"]

        save_w = self.client.post("/api/workers/me",
            headers={"Authorization": f"Bearer {w_token}"},
            json={
                "name": "Karan Painter",
                "phone": "9911223344",
                "trade": "Painter",
                "area": "Rohini Sector 7",
                "experience": 4,
                "skill": "skilled",
                "rate": 600,
                "about": "Wall putty, emulsion painting and waterproofing"
            }
        )
        self.assertEqual(save_w.status_code, 200)
        w_data = save_w.get_json()["worker"]
        self.assertEqual(w_data["approvalStatus"], "pending")

        # Admin approves the new worker
        review_res = self.client.post(f"/api/admin/workers/{w_data['id']}/review",
            headers={"Authorization": f"Bearer {admin_token}"},
            json={"decision": "approved", "verified": 1, "note": "Verified painting portfolio"}
        )
        self.assertEqual(review_res.status_code, 200)
        self.assertEqual(review_res.get_json()["worker"]["approvalStatus"], "approved")

if __name__ == "__main__":
    unittest.main()
