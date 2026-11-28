# Starlight Stays & Resorts — Automated Jury Test Report

**Execution Timestamp**: 2026-11-28T20:57:15+05:30  
**Summary**: **11 Passed / 0 Failed**

| Test ID | Description | Expected Result | Actual Result | Status |
| :--- | :--- | :--- | :--- | :---: |
| TC-01 | Eureka Discovery & 2 ROOM-SERVICE instances registered | >= 2 instances | 2 instances | **PASS** |
| TC-02 | Gateway LoadBalancer distributes requests across instances | Both room-service-1 & 2 hit | inst1=1, inst2=1 | **PASS** |
| TC-03 | Customer Registration (POST /api/users/register) | HTTP 201 + JWT | HTTP 201 | **PASS** |
| TC-04 | GET /api/users/{id} returns own user record | HTTP 200 | HTTP 200 | **PASS** |
| TC-05 | Unauthenticated request returns 401; Guest accessing user #1 returns 403 | 401 & 403 | 401 & 403 | **PASS** |
| TC-06 | Full Room CRUD (POST -> PUT -> DELETE) | PUT 200 & DELETE 200 | PUT 200 & DELETE 200 | **PASS** |
| TC-07 | Create Reservation (POST /api/bookings) | HTTP 201 | HTTP 201 (ID #79) | **PASS** |
| TC-08 | Booked room #1 excluded from date availability search | Room #1 excluded (0) | count=0 | **PASS** |
| TC-09 | Double-Booking overlapping dates rejected | HTTP 409 | HTTP 409 | **PASS** |
| TC-10 | Cancellation (DELETE) frees room #1 for dates | DELETE 200 & Room #1 available | DEL 200 & count=1 | **PASS** |
| TC-11 | LoadBalancer Failover when room-service-2 stops | HTTP 200 from instance 1 | HTTP 200 | **PASS** |
