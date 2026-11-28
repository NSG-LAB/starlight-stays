# Starlight Stays & Resorts — Manual Test Execution Report

**Tester Name**: Automated Postman/API Runner  
**Date of Execution**: 28-11-2026 23:59:27 IST  
**Environment**: Docker Compose (`http://localhost:8080` & `http://localhost:8888`)  
**Summary**: **54 Passed / 0 Failed** (Total: 54 Test Cases)

| Test Case ID | Service | Endpoint & Method | Expected HTTP Status | Actual HTTP Status | Actual Response (Summary) | Status (`PASS`/`FAIL`/`BLOCKED`) | Tester Remarks | Date of Execution |
| :--- | :--- | :--- | :---: | :---: | :--- | :---: | :--- | :---: |
| TC-USR-01 | USER-SERVICE | `POST /api/users/register` | `201` | `201` | `{"token":"eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiJyYWh1bF8xNzk1ODkwNTYxIiwidXNlcklkIjoyMCwicm9sZSI6IkdVRVNUIiwicGVybWl` | **PASS** | Verified against live mesh | 28-11-2026 |
| TC-USR-02 | USER-SERVICE | `POST /api/users/register` (Duplicate) | `409` | `409` | `{"error":"Username already exists"}` | **PASS** | Verified against live mesh | 28-11-2026 |
| TC-USR-03 | USER-SERVICE | `POST /api/users/register` (Invalid) | `400` | `400` | `{"error":"Username and password (min 6 chars) are required"}` | **PASS** | Verified against live mesh | 28-11-2026 |
| TC-USR-04 | USER-SERVICE | `POST /api/users/login/json` (Valid) | `200` | `200` | `{"token":"eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiJhZG1pbiIsInVzZXJJZCI6MSwicm9sZSI6IlNVUEVSX0FETUlOIiwicGVybWlzc2lvbnM` | **PASS** | Verified against live mesh | 28-11-2026 |
| TC-USR-05 | USER-SERVICE | `POST /api/users/login/json` (Wrong Pass) | `401` | `401` | `{"error":"Invalid username/email or password"}` | **PASS** | Verified against live mesh | 28-11-2026 |
| TC-USR-06 | USER-SERVICE | `GET /api/users/profile` (Valid JWT) | `200` | `200` | `{"userId":20,"username":"rahul_1795890561","fullName":"Rahul Kumar","email":"rahul.1795890561@example.in","pho` | **PASS** | Verified against live mesh | 28-11-2026 |
| TC-USR-07 | USER-SERVICE | `GET /api/users/profile` (No JWT) | `401` | `401` | `` | **PASS** | Verified against live mesh | 28-11-2026 |
| TC-USR-08 | USER-SERVICE | `PUT /api/users/profile` | `200` | `200` | `{"message":"Profile updated successfully"}` | **PASS** | Verified against live mesh | 28-11-2026 |
| TC-USR-09 | USER-SERVICE | `GET /api/users/1` (Guest Role) | `403` | `403` | `{"error":"Guests can only view their own user record"}` | **PASS** | Verified against live mesh | 28-11-2026 |
| TC-USR-10 | USER-SERVICE | `GET /api/users/admin/users` (Admin) | `200` | `200` | `[{"id":1,"username":"admin","fullName":"Alexander Vance","email":"admin@starlightstays.luxury","phone":"+1-555` | **PASS** | Verified against live mesh | 28-11-2026 |
| TC-USR-11 | USER-SERVICE | `GET /api/users/admin/users` (Guest) | `403` | `403` | `{"error":"Access denied: insufficient role or permissions","requiredRole":"SUPER_ADMIN,HOTEL_MANAGER,RECEPTION` | **PASS** | Verified against live mesh | 28-11-2026 |
| TC-USR-12 | USER-SERVICE | `POST /api/users/logout` | `200` | `200` | `{"message":"Logged out securely"}` | **PASS** | Verified against live mesh | 28-11-2026 |
| TC-RM-01 | ROOM-SERVICE | `GET /api/rooms` | `200` | `200` | `[{"id":2,"propertyName":"Starlight Calangute Cove (Demo)","roomType":"Premium Room","nightlyRate":7800.00,"roo` | **PASS** | Verified against live mesh | 28-11-2026 |
| TC-RM-02 | ROOM-SERVICE | `GET /api/rooms/1` | `200` | `200` | `{"id":1,"propertyName":"Starlight Banjara Crest (Demo)","roomType":"Suite","nightlyRate":11500.00,"roomNumber"` | **PASS** | Verified against live mesh | 28-11-2026 |
| TC-RM-03 | ROOM-SERVICE | `GET /api/rooms/99999` | `404` | `404` | `{"timestamp":"2026-11-28T18:29:25.157+00:00","status":404,"error":"Not Found","path":"/api/rooms/99999"}` | **PASS** | Verified against live mesh | 28-11-2026 |
| TC-RM-04 | ROOM-SERVICE | `POST /api/rooms` (Admin) | `200` | `200` | `{"id":20,"propertyName":"Starlight Jubilee 1795890561 (Demo)","roomType":"Suite","nightlyRate":9500,"roomNumbe` | **PASS** | Verified against live mesh | 28-11-2026 |
| TC-RM-05 | ROOM-SERVICE | `POST /api/rooms` (Guest) | `403` | `403` | `{"error":"Access denied for role: GUEST"}` | **PASS** | Verified against live mesh | 28-11-2026 |
| TC-RM-06 | ROOM-SERVICE | `PUT /api/rooms/{roomId}` (Admin) | `200` | `200` | `{"id":20,"propertyName":"Starlight Jubilee 1795890561 (Demo)","roomType":"Suite","nightlyRate":10500,"roomNumb` | **PASS** | Verified against live mesh | 28-11-2026 |
| TC-RM-07 | ROOM-SERVICE | `DELETE /api/rooms/{roomId}` (Admin) | `200` | `200` | `{"message":"Room #20 deactivated","id":20}` | **PASS** | Verified against live mesh | 28-11-2026 |
| TC-RM-08 | ROOM-SERVICE | `GET /api/rooms/availability` (Valid) | `200` | `200` | `[{"id":4,"propertyName":"Starlight HITEC Executive (Demo)","roomType":"Executive Room","nightlyRate":4200.00,"` | **PASS** | Verified against live mesh | 28-11-2026 |
| TC-RM-09 | ROOM-SERVICE | `GET /api/rooms/availability` (Invalid Dates) | `400` | `400` | `{"error":"Check-out date must be after check-in date"}` | **PASS** | Verified against live mesh | 28-11-2026 |
| TC-RM-10 | ROOM-SERVICE | `GET /api/rooms/instance` (Load Balancing) | `200` | `200` | `Instances hit: ['room-service-1:8082', 'room-service-2:8082']` | **PASS** | Verified against live mesh | 28-11-2026 |
| TC-BK-01 | BOOKING-SERVICE | `POST /api/bookings` (Valid) | `201` | `201` | `{"id":97,"roomId":1,"guestId":20,"guestName":"rahul_1795890561","guestCount":2,"checkInDate":"2028-04-10","che` | **PASS** | Verified against live mesh | 28-11-2026 |
| TC-BK-02 | BOOKING-SERVICE | `POST /api/bookings` (Overlap) | `409` | `409` | `Room is unavailable for selected dates.` | **PASS** | Verified against live mesh | 28-11-2026 |
| TC-BK-03 | BOOKING-SERVICE | `POST /api/bookings` (Invalid Dates) | `400` | `400` | `{"error":"Check-out date must be later than check-in date."}` | **PASS** | Verified against live mesh | 28-11-2026 |
| TC-BK-04 | BOOKING-SERVICE | `POST /api/bookings` (Bad Room ID) | `404` | `404` | `Room does not exist or is currently unavailable.` | **PASS** | Verified against live mesh | 28-11-2026 |
| TC-BK-05 | BOOKING-SERVICE | `GET /api/bookings/{bookingId}` | `200` | `200` | `{"id":97,"roomId":1,"guestId":20,"guestName":"rahul_1795890561","guestCount":2,"checkInDate":"2028-04-10","che` | **PASS** | Verified against live mesh | 28-11-2026 |
| TC-BK-06 | BOOKING-SERVICE | `GET /api/bookings/user/{userId}` | `200` | `200` | `[{"id":97,"roomId":1,"guestId":20,"guestName":"rahul_1795890561","guestCount":2,"checkInDate":"2028-04-10","ch` | **PASS** | Verified against live mesh | 28-11-2026 |
| TC-BK-07 | BOOKING-SERVICE | `DELETE /api/bookings/{bookingId}` | `200` | `200` | `Booking #97 cancelled successfully.` | **PASS** | Verified against live mesh | 28-11-2026 |
| TC-BK-08 | BOOKING-SERVICE | `DELETE /api/bookings/99999` | `404` | `404` | `Booking not found` | **PASS** | Verified against live mesh | 28-11-2026 |
| TC-PAY-01 | PAYMENT-SERVICE | `POST /api/payments/process` (Valid) | `201` | `201` | `{"amount":4130.0,"bookingId":1,"bookingReference":"BK-1","id":109,"paymentMethod":"UPI_DEMO","processedAt":"20` | **PASS** | Verified against live mesh | 28-11-2026 |
| TC-PAY-02 | PAYMENT-SERVICE | `POST /api/payments/process` (Duplicate) | `409` | `409` | `{"error":"Duplicate payment detected for transaction reference: TX-PM-1795890561"}` | **PASS** | Verified against live mesh | 28-11-2026 |
| TC-PAY-03 | PAYMENT-SERVICE | `POST /api/payments/process` (Negative) | `400` | `400` | `{"error":"Payment amount must be positive"}` | **PASS** | Verified against live mesh | 28-11-2026 |
| TC-PAY-04 | PAYMENT-SERVICE | `GET /api/payments/reports` (Admin/Acc) | `200` | `200` | `{"totalRevenue":27953.199999999997,"dailyRevenue":22253.199999999997,"weeklyRevenue":22253.199999999997,"month` | **PASS** | Verified against live mesh | 28-11-2026 |
| TC-PAY-05 | PAYMENT-SERVICE | `GET /api/payments/reports` (HK/Guest) | `403` | `403` | `{"error":"Access denied for role: HOUSEKEEPING_STAFF"}` | **PASS** | Verified against live mesh | 28-11-2026 |
| TC-PAY-06 | PAYMENT-SERVICE | `POST /api/invoices` | `201` | `201` | `{"bookingId":1,"discountAmount":0,"invoiceId":8,"invoiceNumber":"INV-SL-C4FB2671","invoiceStatus":"ISSUED","is` | **PASS** | Verified against live mesh | 28-11-2026 |
| TC-REV-01 | REVIEW-SERVICE | `GET /api/reviews` | `200` | `200` | `[{"id":29,"roomId":1,"guestName":"Rahul Kumar","rating":5,"comment":"Excellent hospitality and clean rooms!","` | **PASS** | Verified against live mesh | 28-11-2026 |
| TC-REV-02 | REVIEW-SERVICE | `POST /api/reviews` (Valid) | `201` | `201` | `{"id":30,"roomId":1,"guestName":"Rahul Kumar","rating":5,"comment":"Excellent hospitality and clean rooms!","c` | **PASS** | Verified against live mesh | 28-11-2026 |
| TC-REV-03 | REVIEW-SERVICE | `POST /api/reviews` (Rating 6) | `400` | `400` | `Rating must be between 1 and 5 stars.` | **PASS** | Verified against live mesh | 28-11-2026 |
| TC-NOT-01 | NOTIFICATION-SERVICE | `GET /api/notifications` | `200` | `200` | `[{"id":74,"bookingId":97,"guestName":"rahul_1795890561","voucherCode":"VCHR-STARLIGHT-97","roomName":null,"tot` | **PASS** | Verified against live mesh | 28-11-2026 |
| TC-NOT-02 | NOTIFICATION-SERVICE | `GET /api/notifications/pdf/1` | `200` | `200` | `[binary 2569B application/pdf]` | **PASS** | Verified against live mesh | 28-11-2026 |
| TC-NOT-03 | NOTIFICATION-SERVICE | `GET /api/notifications/99999` | `404` | `404` | `` | **PASS** | Verified against live mesh | 28-11-2026 |
| TC-ADD-01 | ADDON-SERVICE | `GET /api/addons` | `200` | `200` | `[{"id":5,"code":"SPA_RITUAL","title":"Celestial En-Suite Hot Stone Spa","category":"Wellness","price":220.0,"d` | **PASS** | Verified against live mesh | 28-11-2026 |
| TC-ADD-02 | ADDON-SERVICE | `POST /api/addons/attach` (Valid) | `201` | `201` | `{"id":19,"bookingId":1,"addonCode":"HELI_TRANSFER","addonTitle":"Heli-Pad VIP Airport Transfer","price":850.0,` | **PASS** | Verified against live mesh | 28-11-2026 |
| TC-ADD-03 | ADDON-SERVICE | `POST /api/addons/attach` (Invalid Code) | `404` | `404` | `Experience add-on not found for code: INVALID_CODE` | **PASS** | Verified against live mesh | 28-11-2026 |
| TC-CHT-01 | CHAT-SERVICE | `POST /api/chat/send` | `200` | `200` | `{"id":53,"channelId":"manual-test-1795890561","sender":"Rahul","senderRole":"GUEST","content":"Can you arrange` | **PASS** | Verified against live mesh | 28-11-2026 |
| TC-CHT-02 | CHAT-SERVICE | `GET /api/chat/history/manual-test-1` | `200` | `200` | `[{"id":53,"channelId":"manual-test-1795890561","sender":"Rahul","senderRole":"GUEST","content":"Can you arrang` | **PASS** | Verified against live mesh | 28-11-2026 |
| TC-CON-01 | CONCIERGE-SERVICE | `GET /api/concierge/styles` | `200` | `200` | `[{"id":"CELESTIAL","description":"Observatory domes, heated plunge pools, and personal butler service.","name"` | **PASS** | Verified against live mesh | 28-11-2026 |
| TC-CON-02 | CONCIERGE-SERVICE | `POST /api/concierge/recommend` | `200` | `200` | `{"roomId":5,"suiteName":"Oceanic Horizon Overwater Villa","suiteType":"Water Villa","nightlyRate":850.0,"confi` | **PASS** | Verified against live mesh | 28-11-2026 |
| TC-GW-01 | API-GATEWAY | `GET /actuator/health` | `200` | `200` | `{"status":"UP"}` | **PASS** | Verified against live mesh | 28-11-2026 |
| TC-GW-02 | API-GATEWAY | `GET /api/invalid-route` | `404` | `404` | `{"timestamp":"2026-11-28T18:29:27.590+00:00","path":"/api/invalid-route","status":404,"error":"Not Found","req` | **PASS** | Verified against live mesh | 28-11-2026 |
| TC-GW-03 | API-GATEWAY | `POST /fallback/bookings` | `503` | `503` | `{"error": "The Booking Service is temporarily offline. Please try again shortly."}` | **PASS** | Verified against live mesh | 28-11-2026 |
| TC-CFG-01 | CONFIG-SERVER | `GET /booking-service/default` | `200` | `200` | `{"name":"booking-service","profiles":["default"],"label":null,"version":null,"state":null,"propertySources":[{` | **PASS** | Verified against live mesh | 28-11-2026 |
| TC-CFG-02 | CONFIG-SERVER | `GET /actuator/health` | `200` | `200` | `{"name":"actuator","profiles":["health"],"label":null,"version":null,"state":null,"propertySources":[{"name":"` | **PASS** | Verified against live mesh | 28-11-2026 |
