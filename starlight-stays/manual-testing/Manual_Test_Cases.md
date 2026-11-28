# Starlight Stays & Resorts — Complete Manual API Test Cases (All 11 Services)

> **Instructions**: Execute each test case manually in **Postman** via the API Gateway (`http://localhost:8080`) or direct service port as specified. Leave **Actual Result** and **Status** blank until you execute the request and observe the real response.

---

## 1. USER-SERVICE (`http://localhost:8080/api/users/...` | Direct: `8081`)

| Test Case ID | Service | API Endpoint | HTTP Method | Test Scenario | Preconditions | Request Headers | Request Body | Manual Steps | Expected Result | Actual Result | Status |
| :--- | :--- | :--- | :---: | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :---: |
| **TC-USR-01** | USER-SERVICE | `/api/users/register` | `POST` | Positive: Valid customer registration | User Service & Gateway running | `Content-Type: application/json` | `{"username":"rahul_manual","fullName":"Rahul Kumar","email":"rahul.manual@example.in","phone":"+91 9876543210","password":"Password@123"}` | 1. Select `POST`.<br>2. Enter URL.<br>3. Paste JSON in Body -> raw.<br>4. Click **Send**. | `201 Created` with `token`, `userId`, `role: "GUEST"` | | |
| **TC-USR-02** | USER-SERVICE | `/api/users/register` | `POST` | Negative: Duplicate username/email registration | `rahul_manual` already registered | `Content-Type: application/json` | Same JSON as `TC-USR-01` | 1. Re-send `TC-USR-01` request.<br>2. Click **Send**. | `409 Conflict` with `"Username already exists"` or `"Email already registered"` | | |
| **TC-USR-03** | USER-SERVICE | `/api/users/register` | `POST` | Negative: Missing/short password (< 6 chars) | Gateway running | `Content-Type: application/json` | `{"username":"baduser","email":"bad@example.in","password":"123"}` | 1. Paste body.<br>2. Click **Send**. | `400 Bad Request` with validation error | | |
| **TC-USR-04** | USER-SERVICE | `/api/users/login/json` | `POST` | Positive: Valid login (Admin or Guest) | Seeded `admin` or registered user exists | `Content-Type: application/json` | `{"username":"admin","password":"password"}` | 1. Enter URL.<br>2. Paste credentials.<br>3. Click **Send**. | `200 OK` with `token`, `role: "SUPER_ADMIN"`, `permissions` array | | |
| **TC-USR-05** | USER-SERVICE | `/api/users/login/json` | `POST` | Negative: Incorrect password | User `admin` exists | `Content-Type: application/json` | `{"username":"admin","password":"wrongpassword"}` | 1. Enter wrong password.<br>2. Click **Send**. | `401 Unauthorized` with `"Invalid username/email or password"` | | |
| **TC-USR-06** | USER-SERVICE | `/api/users/profile` | `GET` | Positive: Retrieve own profile with Bearer JWT | Valid JWT copied from login | `Authorization: Bearer <token>` | None | 1. Go to **Authorization** -> **Bearer Token**.<br>2. Paste token.<br>3. Click **Send**. | `200 OK` with user profile JSON | | |
| **TC-USR-07** | USER-SERVICE | `/api/users/profile` | `GET` | Negative: Missing JWT token | None | None | None | 1. Set Authorization to **No Auth**.<br>2. Click **Send**. | `401 Unauthorized` | | |
| **TC-USR-08** | USER-SERVICE | `/api/users/profile` | `PUT` | Positive: Update own profile (fullName & phone) | Valid JWT | `Authorization: Bearer <token>`, `Content-Type: application/json` | `{"fullName":"Rahul Kumar Updated","phone":"+91 9988776655"}` | 1. Select `PUT`.<br>2. Paste JSON.<br>3. Click **Send**. | `200 OK` with `"Profile updated successfully"` | | |
| **TC-USR-09** | USER-SERVICE | `/api/users/1` | `GET` | Negative: Guest tries to view Admin user #1 | Logged in as `GUEST` | `Authorization: Bearer <guest_token>` | None | 1. Paste Guest token.<br>2. Send `GET /api/users/1`. | `403 Forbidden` with `"Guests can only view their own user record"` | | |
| **TC-USR-10** | USER-SERVICE | `/api/users/admin/users` | `GET` | Positive: Admin lists all users | Logged in as `SUPER_ADMIN` | `Authorization: Bearer <admin_token>` | None | 1. Paste Admin token.<br>2. Click **Send**. | `200 OK` with array of seeded & registered users | | |
| **TC-USR-11** | USER-SERVICE | `/api/users/admin/users` | `GET` | Negative: Guest accesses Admin user list | Logged in as `GUEST` | `Authorization: Bearer <guest_token>` | None | 1. Paste Guest token.<br>2. Click **Send**. | `403 Forbidden` | | |
| **TC-USR-12** | USER-SERVICE | `/api/users/logout` | `POST` | Positive: Secure logout & audit record | Valid JWT | `Authorization: Bearer <token>` | None | 1. Send `POST /api/users/logout`. | `200 OK` with `"Logged out securely"` | | |

---

## 2. ROOM-SERVICE (`http://localhost:8080/api/rooms/...` | Direct: `8082` & `8092`)

| Test Case ID | Service | API Endpoint | HTTP Method | Test Scenario | Preconditions | Request Headers | Request Body | Manual Steps | Expected Result | Actual Result | Status |
| :--- | :--- | :--- | :---: | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :---: |
| **TC-RM-01** | ROOM-SERVICE | `/api/rooms` | `GET` | Positive: List all rooms (public read) | Room Service running | None | None | 1. Select `GET /api/rooms`.<br>2. Click **Send**. | `200 OK` with array of Indian demo rooms | | |
| **TC-RM-02** | ROOM-SERVICE | `/api/rooms/1` | `GET` | Positive: Get single room details | Room ID `1` exists | None | None | 1. Send `GET /api/rooms/1`. | `200 OK` with Room #1 details | | |
| **TC-RM-03** | ROOM-SERVICE | `/api/rooms/99999` | `GET` | Negative: Non-existing room ID | Room `99999` does not exist | None | None | 1. Send `GET /api/rooms/99999`. | `404 Not Found` | | |
| **TC-RM-04** | ROOM-SERVICE | `/api/rooms` | `POST` | Positive: Create new room as Admin | Logged in as `SUPER_ADMIN` | `Authorization: Bearer <admin_token>`, `Content-Type: application/json` | `{"propertyName":"Starlight Jubilee Suite (Demo)","roomNumber":"707","roomType":"Suite","nightlyRate":9500,"city":"Hyderabad","state":"Telangana","pinCode":"500033","hotelCategory":"Luxury Hotels","available":true}` | 1. Paste Admin token & JSON.<br>2. Click **Send**. | `200 OK` with created room & generated `id` | | |
| **TC-RM-05** | ROOM-SERVICE | `/api/rooms` | `POST` | Negative: Guest tries to create a room | Logged in as `GUEST` | `Authorization: Bearer <guest_token>`, `Content-Type: application/json` | Same JSON as `TC-RM-04` | 1. Paste Guest token.<br>2. Click **Send**. | `403 Forbidden` | | |
| **TC-RM-06** | ROOM-SERVICE | `/api/rooms/{roomId}` | `PUT` | Positive: Update room rate & status as Admin | Room created in `TC-RM-04` | `Authorization: Bearer <admin_token>`, `Content-Type: application/json` | `{"nightlyRate":10500,"available":true}` | 1. Replace `{roomId}`.<br>2. Send `PUT`. | `200 OK` with updated `nightlyRate: 10500` | | |
| **TC-RM-07** | ROOM-SERVICE | `/api/rooms/{roomId}` | `DELETE` | Positive: Soft-delete / deactivate room as Admin | Room created in `TC-RM-04` | `Authorization: Bearer <admin_token>` | None | 1. Replace `{roomId}`.<br>2. Send `DELETE`. | `200 OK` with `"Room #<id> deactivated"` | | |
| **TC-RM-08** | ROOM-SERVICE | `/api/rooms/availability?city=Hyderabad&checkIn=2027-03-10&checkOut=2027-03-15` | `GET` | Positive: Search available rooms by city & dates | Valid future dates | None | None | 1. Enter query params.<br>2. Click **Send**. | `200 OK` with matching available Hyderabad rooms | | |
| **TC-RM-09** | ROOM-SERVICE | `/api/rooms/availability?checkIn=2027-03-15&checkOut=2027-03-10` | `GET` | Negative: Check-out date before check-in date | None | None | None | 1. Send `GET` with reversed dates. | `400 Bad Request` with `"Check-out date must be after check-in date"` | | |
| **TC-RM-10** | ROOM-SERVICE | `/api/rooms/instance` | `GET` | Positive: Verify Load Balancing across 2 instances | `room-service` & `room-service-2` UP | None | None | 1. Click **Send** 6 times.<br>2. Inspect `instanceId` & `X-Instance-Id` header. | `200 OK` alternating between `room-service-1:8082` and `room-service-2:8082` | | |

---

## 3. BOOKING-SERVICE (`http://localhost:8080/api/bookings/...` | Direct: `8083`)

| Test Case ID | Service | API Endpoint | HTTP Method | Test Scenario | Preconditions | Request Headers | Request Body | Manual Steps | Expected Result | Actual Result | Status |
| :--- | :--- | :--- | :---: | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :---: |
| **TC-BK-01** | BOOKING-SERVICE | `/api/bookings` | `POST` | Positive: Create valid booking | Valid JWT & available Room #1 | `Authorization: Bearer <token>`, `Content-Type: application/json` | `{"roomId":1,"guestName":"Rahul Kumar","checkInDate":"2027-04-10","checkOutDate":"2027-04-13","guestCount":2}` | 1. Paste token & JSON.<br>2. Click **Send**. | `201 Created` with `id`, `status: "CONFIRMED"`, `taxAmount`, `totalAmount` | | |
| **TC-BK-02** | BOOKING-SERVICE | `/api/bookings` | `POST` | Negative: Overlapping dates (Double Booking) | `TC-BK-01` created for `2027-04-10` to `2027-04-13` | `Authorization: Bearer <token>`, `Content-Type: application/json` | `{"roomId":1,"guestName":"Another Guest","checkInDate":"2027-04-11","checkOutDate":"2027-04-14","guestCount":1}` | 1. Send overlapping dates for Room #1. | `409 Conflict` with `"Room is unavailable for selected dates."` | | |
| **TC-BK-03** | BOOKING-SERVICE | `/api/bookings` | `POST` | Negative: Invalid dates (Check-out <= Check-in) | Valid JWT | `Authorization: Bearer <token>`, `Content-Type: application/json` | `{"roomId":1,"guestName":"Rahul","checkInDate":"2027-05-10","checkOutDate":"2027-05-08","guestCount":2}` | 1. Send reversed dates. | `400 Bad Request` with `"Check-out date must be later than check-in date."` | | |
| **TC-BK-04** | BOOKING-SERVICE | `/api/bookings` | `POST` | Negative: Non-existing Room ID `99999` | Valid JWT | `Authorization: Bearer <token>`, `Content-Type: application/json` | `{"roomId":99999,"guestName":"Rahul","checkInDate":"2027-05-10","checkOutDate":"2027-05-12","guestCount":1}` | 1. Send `roomId: 99999`. | `404 Not Found` with `"Room does not exist or is currently unavailable."` | | |
| **TC-BK-05** | BOOKING-SERVICE | `/api/bookings/{bookingId}` | `GET` | Positive: Retrieve booking details by ID | Booking ID from `TC-BK-01` | `Authorization: Bearer <token>` | None | 1. Replace `{bookingId}`.<br>2. Click **Send**. | `200 OK` with booking JSON | | |
| **TC-BK-06** | BOOKING-SERVICE | `/api/bookings/user/{userId}` | `GET` | Positive: Retrieve customer booking history | Customer has bookings | `Authorization: Bearer <token>` | None | 1. Enter username or userId.<br>2. Click **Send**. | `200 OK` with list of bookings | | |
| **TC-BK-07** | BOOKING-SERVICE | `/api/bookings/{bookingId}` | `DELETE` | Positive: Cancel booking | Booking `CONFIRMED` | `Authorization: Bearer <token>` | None | 1. Send `DELETE /api/bookings/{bookingId}`. | `200 OK` with `"Booking #<id> cancelled successfully."` | | |
| **TC-BK-08** | BOOKING-SERVICE | `/api/bookings/99999` | `DELETE` | Negative: Cancel non-existing booking | Booking `99999` does not exist | `Authorization: Bearer <token>` | None | 1. Send `DELETE /api/bookings/99999`. | `404 Not Found` | | |

---

## 4. PAYMENT-SERVICE (`http://localhost:8080/api/payments/...` & `/api/invoices/...` | Direct: `8084`)

| Test Case ID | Service | API Endpoint | HTTP Method | Test Scenario | Preconditions | Request Headers | Request Body | Manual Steps | Expected Result | Actual Result | Status |
| :--- | :--- | :--- | :---: | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :---: |
| **TC-PAY-01** | PAYMENT-SERVICE | `/api/payments/process` | `POST` | Positive: Process valid payment | Valid JWT & Booking ID | `Authorization: Bearer <token>`, `Content-Type: application/json` | `{"bookingId":1,"amount":4130,"paymentMethod":"UPI_DEMO","transactionReference":"TX-MANUAL-001"}` | 1. Send `POST`. | `201 Created` with `status: "COMPLETED"` | | |
| **TC-PAY-02** | PAYMENT-SERVICE | `/api/payments/process` | `POST` | Negative: Duplicate transaction reference | `TX-MANUAL-001` already used | `Authorization: Bearer <token>`, `Content-Type: application/json` | Same body as `TC-PAY-01` | 1. Re-send `TC-PAY-01`. | `409 Conflict` with `"Duplicate payment detected"` | | |
| **TC-PAY-03** | PAYMENT-SERVICE | `/api/payments/process` | `POST` | Negative: Invalid/negative amount | Valid JWT | `Authorization: Bearer <token>`, `Content-Type: application/json` | `{"bookingId":1,"amount":-500,"paymentMethod":"CARD"}` | 1. Send negative amount. | `400 Bad Request` with `"Payment amount must be positive"` | | |
| **TC-PAY-04** | PAYMENT-SERVICE | `/api/payments/reports` | `GET` | Positive: Accountant/Admin views financial reports | `ACCOUNTANT` or `SUPER_ADMIN` JWT | `Authorization: Bearer <token>` | None | 1. Send `GET /api/payments/reports`. | `200 OK` with daily, weekly, monthly revenue | | |
| **TC-PAY-05** | PAYMENT-SERVICE | `/api/payments/reports` | `GET` | Negative: Housekeeping/Guest accesses reports | `HOUSEKEEPING_STAFF` or `GUEST` JWT | `Authorization: Bearer <hk_token>` | None | 1. Send `GET` with non-finance token. | `403 Forbidden` | | |
| **TC-PAY-06** | PAYMENT-SERVICE | `/api/invoices` | `POST` | Positive: Generate invoice for booking | `RECEPTIONIST` / `ACCOUNTANT` / `ADMIN` JWT | `Authorization: Bearer <token>`, `Content-Type: application/json` | `{"bookingId":1,"subtotalAmount":3500,"taxAmount":630,"discountAmount":0,"totalAmount":4130}` | 1. Send `POST /api/invoices`. | `201 Created` with `invoiceNumber: "INV-SL-..."` | | |

---

## 5. REVIEW-SERVICE (`http://localhost:8080/api/reviews/...` | Direct: `8086`)

| Test Case ID | Service | API Endpoint | HTTP Method | Test Scenario | Preconditions | Request Headers | Request Body | Manual Steps | Expected Result | Actual Result | Status |
| :--- | :--- | :--- | :---: | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :---: |
| **TC-REV-01** | REVIEW-SERVICE | `/api/reviews` | `GET` | Positive: View all guest reviews | Review Service running | None | None | 1. Send `GET /api/reviews`. | `200 OK` with array of reviews | | |
| **TC-REV-02** | REVIEW-SERVICE | `/api/reviews` | `POST` | Positive: Submit valid 5-star review | Valid JWT | `Authorization: Bearer <token>`, `Content-Type: application/json` | `{"roomId":1,"guestName":"Rahul Kumar","rating":5,"comment":"Excellent hospitality and clean rooms!"}` | 1. Send `POST /api/reviews`. | `201 Created` with saved review | | |
| **TC-REV-03** | REVIEW-SERVICE | `/api/reviews` | `POST` | Negative: Invalid rating (`6` stars) or empty comment | Valid JWT | `Authorization: Bearer <token>`, `Content-Type: application/json` | `{"roomId":1,"guestName":"Rahul","rating":6,"comment":""}` | 1. Send invalid rating. | `400 Bad Request` with `"Rating must be between 1 and 5 stars."` | | |

---

## 6. NOTIFICATION-SERVICE (`http://localhost:8080/api/notifications/...` | Direct: `8085`)

| Test Case ID | Service | API Endpoint | HTTP Method | Test Scenario | Preconditions | Request Headers | Request Body | Manual Steps | Expected Result | Actual Result | Status |
| :--- | :--- | :--- | :---: | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :---: |
| **TC-NOT-01** | NOTIFICATION-SERVICE | `/api/notifications` | `GET` | Positive: List issued VIP vouchers | Valid JWT | `Authorization: Bearer <token>` | None | 1. Send `GET /api/notifications`. | `200 OK` with notification & voucher list | | |
| **TC-NOT-02** | NOTIFICATION-SERVICE | `/api/notifications/pdf/1` | `GET` | Positive: Download PDF booking voucher | Notification Service running | None | None | 1. Send `GET /api/notifications/pdf/1`.<br>2. Check `Content-Type` header. | `200 OK` with `Content-Type: application/pdf` | | |
| **TC-NOT-03** | NOTIFICATION-SERVICE | `/api/notifications/99999` | `GET` | Negative: Non-existing notification ID | Valid JWT | `Authorization: Bearer <token>` | None | 1. Send `GET /api/notifications/99999`. | `404 Not Found` | | |

---

## 7. ADDON-SERVICE (`http://localhost:8080/api/addons/...` & `/api/restaurant/...` | Direct: `8089`)

| Test Case ID | Service | API Endpoint | HTTP Method | Test Scenario | Preconditions | Request Headers | Request Body | Manual Steps | Expected Result | Actual Result | Status |
| :--- | :--- | :--- | :---: | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :---: |
| **TC-ADD-01** | ADDON-SERVICE | `/api/addons` | `GET` | Positive: List luxury add-on catalog | Addon Service running | None | None | 1. Send `GET /api/addons`. | `200 OK` with add-on catalog | | |
| **TC-ADD-02** | ADDON-SERVICE | `/api/addons/attach` | `POST` | Positive: Attach add-on to booking | Valid JWT & `HELI_TRANSFER` exists | `Authorization: Bearer <token>`, `Content-Type: application/json` | `{"bookingId":1,"addonCode":"HELI_TRANSFER","quantity":1,"specialRequests":"VIP Arrival"}` | 1. Send `POST /api/addons/attach`. | `201 Created` with add-on order | | |
| **TC-ADD-03** | ADDON-SERVICE | `/api/addons/attach` | `POST` | Negative: Invalid `addonCode` | Valid JWT | `Authorization: Bearer <token>`, `Content-Type: application/json` | `{"bookingId":1,"addonCode":"INVALID_CODE"}` | 1. Send invalid code. | `404 Not Found` with `"Experience add-on not found"` | | |

---

## 8. CHAT-SERVICE (`http://localhost:8080/api/chat/...` | Direct: `8088`)

| Test Case ID | Service | API Endpoint | HTTP Method | Test Scenario | Preconditions | Request Headers | Request Body | Manual Steps | Expected Result | Actual Result | Status |
| :--- | :--- | :--- | :---: | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :---: |
| **TC-CHT-01** | CHAT-SERVICE | `/api/chat/send` | `POST` | Positive: Send guest message to concierge | Chat Service running | `Content-Type: application/json` | `{"channelId":"manual-test-1","sender":"Rahul","senderRole":"GUEST","content":"Can you arrange airport pickup?"}` | 1. Send `POST /api/chat/send`. | `200 OK` with saved message | | |
| **TC-CHT-02** | CHAT-SERVICE | `/api/chat/history/manual-test-1` | `GET` | Positive: Retrieve chat history & Butler reply | `TC-CHT-01` executed 1s prior | None | None | 1. Wait 1 second.<br>2. Send `GET`. | `200 OK` with guest message + `BUTLER_BOT` reply | | |

---

## 9. CONCIERGE-SERVICE (`http://localhost:8080/api/concierge/...` | Direct: `8087`)

| Test Case ID | Service | API Endpoint | HTTP Method | Test Scenario | Preconditions | Request Headers | Request Body | Manual Steps | Expected Result | Actual Result | Status |
| :--- | :--- | :--- | :---: | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :---: |
| **TC-CON-01** | CONCIERGE-SERVICE | `/api/concierge/styles` | `GET` | Positive: List curated travel styles | Concierge Service running | None | None | 1. Send `GET /api/concierge/styles`. | `200 OK` with 6 travel style options | | |
| **TC-CON-02** | CONCIERGE-SERVICE | `/api/concierge/recommend` | `POST` | Positive: Generate suite recommendation | Concierge Service running | `Content-Type: application/json` | `{"travelStyle":"OCEANIC","guestCount":2,"budgetPreference":"PREMIUM"}` | 1. Send `POST /api/concierge/recommend`. | `200 OK` with `confidenceScore` & `curatedThreeDayItinerary` | | |

---

## 10. API-GATEWAY (`http://localhost:8080`)

| Test Case ID | Service | API Endpoint | HTTP Method | Test Scenario | Preconditions | Request Headers | Request Body | Manual Steps | Expected Result | Actual Result | Status |
| :--- | :--- | :--- | :---: | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :---: |
| **TC-GW-01** | API-GATEWAY | `/actuator/health` | `GET` | Positive: Gateway health check | API Gateway running | None | None | 1. Send `GET /actuator/health`. | `200 OK` with `{"status":"UP"}` | | |
| **TC-GW-02** | API-GATEWAY | `/api/invalid-route` | `GET` | Negative: Invalid route handling | Valid JWT | `Authorization: Bearer <token>` | None | 1. Send `GET /api/invalid-route`. | `404 Not Found` | | |
| **TC-GW-03** | API-GATEWAY | `/fallback/bookings` | `POST` | Positive: Circuit breaker fallback response | API Gateway running | None | None | 1. Send `POST /fallback/bookings`. | `503 Service Unavailable` with graceful JSON error | | |

---

## 11. CONFIG-SERVER (`http://localhost:8888`)

| Test Case ID | Service | API Endpoint | HTTP Method | Test Scenario | Preconditions | Request Headers | Request Body | Manual Steps | Expected Result | Actual Result | Status |
| :--- | :--- | :--- | :---: | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :---: |
| **TC-CFG-01** | CONFIG-SERVER | `/booking-service/default` | `GET` | Positive: Fetch centralized config for booking-service | Config Server running on `8888` | None | None | 1. Send `GET http://localhost:8888/booking-service/default`. | `200 OK` with `"name":"booking-service"` and `propertySources` | | |
| **TC-CFG-02** | CONFIG-SERVER | `/actuator/health` | `GET` | Positive: Config Server health check | Config Server running | None | None | 1. Send `GET http://localhost:8888/actuator/health`. | `200 OK` with `{"status":"UP"}` | | |
