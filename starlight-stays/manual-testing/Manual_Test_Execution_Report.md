# Starlight Stays & Resorts — Manual Test Execution Report

**Tester Name**: __________________________  
**Date of Execution**: __________________________  
**Environment**: Postman Desktop + Docker Compose (`http://localhost:8080`)  

> **Note**: Fill in **Actual HTTP Status**, **Actual Response**, **Status (PASS / FAIL / BLOCKED)**, and **Tester Remarks** only after manually executing each request in Postman.

| Test Case ID | Service | Endpoint & Method | Expected HTTP Status | Actual HTTP Status | Actual Response (Summary) | Status (`PASS`/`FAIL`/`BLOCKED`) | Tester Remarks | Date of Execution |
| :--- | :--- | :--- | :---: | :---: | :--- | :---: | :--- | :---: |
| TC-USR-01 | USER-SERVICE | `POST /api/users/register` | `201` | | | | | |
| TC-USR-02 | USER-SERVICE | `POST /api/users/register` (Duplicate) | `409` | | | | | |
| TC-USR-03 | USER-SERVICE | `POST /api/users/register` (Invalid) | `400` | | | | | |
| TC-USR-04 | USER-SERVICE | `POST /api/users/login/json` (Valid) | `200` | | | | | |
| TC-USR-05 | USER-SERVICE | `POST /api/users/login/json` (Wrong Pass) | `401` | | | | | |
| TC-USR-06 | USER-SERVICE | `GET /api/users/profile` (Valid JWT) | `200` | | | | | |
| TC-USR-07 | USER-SERVICE | `GET /api/users/profile` (No JWT) | `401` | | | | | |
| TC-USR-08 | USER-SERVICE | `PUT /api/users/profile` | `200` | | | | | |
| TC-USR-09 | USER-SERVICE | `GET /api/users/1` (Guest Role) | `403` | | | | | |
| TC-USR-10 | USER-SERVICE | `GET /api/users/admin/users` (Admin) | `200` | | | | | |
| TC-USR-11 | USER-SERVICE | `GET /api/users/admin/users` (Guest) | `403` | | | | | |
| TC-USR-12 | USER-SERVICE | `POST /api/users/logout` | `200` | | | | | |
| TC-RM-01 | ROOM-SERVICE | `GET /api/rooms` | `200` | | | | | |
| TC-RM-02 | ROOM-SERVICE | `GET /api/rooms/1` | `200` | | | | | |
| TC-RM-03 | ROOM-SERVICE | `GET /api/rooms/99999` | `404` | | | | | |
| TC-RM-04 | ROOM-SERVICE | `POST /api/rooms` (Admin) | `200` | | | | | |
| TC-RM-05 | ROOM-SERVICE | `POST /api/rooms` (Guest) | `403` | | | | | |
| TC-RM-06 | ROOM-SERVICE | `PUT /api/rooms/{roomId}` (Admin) | `200` | | | | | |
| TC-RM-07 | ROOM-SERVICE | `DELETE /api/rooms/{roomId}` (Admin) | `200` | | | | | |
| TC-RM-08 | ROOM-SERVICE | `GET /api/rooms/availability` (Valid) | `200` | | | | | |
| TC-RM-09 | ROOM-SERVICE | `GET /api/rooms/availability` (Invalid Dates) | `400` | | | | | |
| TC-RM-10 | ROOM-SERVICE | `GET /api/rooms/instance` (Load Balancing) | `200` | | | | | |
| TC-BK-01 | BOOKING-SERVICE | `POST /api/bookings` (Valid) | `201` | | | | | |
| TC-BK-02 | BOOKING-SERVICE | `POST /api/bookings` (Overlap) | `409` | | | | | |
| TC-BK-03 | BOOKING-SERVICE | `POST /api/bookings` (Invalid Dates) | `400` | | | | | |
| TC-BK-04 | BOOKING-SERVICE | `POST /api/bookings` (Bad Room ID) | `404` | | | | | |
| TC-BK-05 | BOOKING-SERVICE | `GET /api/bookings/{bookingId}` | `200` | | | | | |
| TC-BK-06 | BOOKING-SERVICE | `GET /api/bookings/user/{userId}` | `200` | | | | | |
| TC-BK-07 | BOOKING-SERVICE | `DELETE /api/bookings/{bookingId}` | `200` | | | | | |
| TC-BK-08 | BOOKING-SERVICE | `DELETE /api/bookings/99999` | `404` | | | | | |
| TC-PAY-01 | PAYMENT-SERVICE | `POST /api/payments/process` (Valid) | `201` | | | | | |
| TC-PAY-02 | PAYMENT-SERVICE | `POST /api/payments/process` (Duplicate) | `409` | | | | | |
| TC-PAY-03 | PAYMENT-SERVICE | `POST /api/payments/process` (Negative) | `400` | | | | | |
| TC-PAY-04 | PAYMENT-SERVICE | `GET /api/payments/reports` (Admin/Acc) | `200` | | | | | |
| TC-PAY-05 | PAYMENT-SERVICE | `GET /api/payments/reports` (HK/Guest) | `403` | | | | | |
| TC-PAY-06 | PAYMENT-SERVICE | `POST /api/invoices` | `201` | | | | | |
| TC-REV-01 | REVIEW-SERVICE | `GET /api/reviews` | `200` | | | | | |
| TC-REV-02 | REVIEW-SERVICE | `POST /api/reviews` (Valid) | `201` | | | | | |
| TC-REV-03 | REVIEW-SERVICE | `POST /api/reviews` (Rating 6) | `400` | | | | | |
| TC-NOT-01 | NOTIFICATION-SERVICE | `GET /api/notifications` | `200` | | | | | |
| TC-NOT-02 | NOTIFICATION-SERVICE | `GET /api/notifications/pdf/1` | `200` | | | | | |
| TC-NOT-03 | NOTIFICATION-SERVICE | `GET /api/notifications/99999` | `404` | | | | | |
| TC-ADD-01 | ADDON-SERVICE | `GET /api/addons` | `200` | | | | | |
| TC-ADD-02 | ADDON-SERVICE | `POST /api/addons/attach` (Valid) | `201` | | | | | |
| TC-ADD-03 | ADDON-SERVICE | `POST /api/addons/attach` (Invalid Code) | `404` | | | | | |
| TC-CHT-01 | CHAT-SERVICE | `POST /api/chat/send` | `200` | | | | | |
| TC-CHT-02 | CHAT-SERVICE | `GET /api/chat/history/manual-test-1` | `200` | | | | | |
| TC-CON-01 | CONCIERGE-SERVICE | `GET /api/concierge/styles` | `200` | | | | | |
| TC-CON-02 | CONCIERGE-SERVICE | `POST /api/concierge/recommend` | `200` | | | | | |
| TC-GW-01 | API-GATEWAY | `GET /actuator/health` | `200` | | | | | |
| TC-GW-02 | API-GATEWAY | `GET /api/invalid-route` | `404` | | | | | |
| TC-GW-03 | API-GATEWAY | `POST /fallback/bookings` | `503` | | | | | |
| TC-CFG-01 | CONFIG-SERVER | `GET /booking-service/default` | `200` | | | | | |
| TC-CFG-02 | CONFIG-SERVER | `GET /actuator/health` | `200` | | | | | |
