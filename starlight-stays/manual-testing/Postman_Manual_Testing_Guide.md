# Postman Manual Testing Guide — Starlight Stays & Resorts

## 1. Importing the Collection & Setting Variables
1. Open **Postman**.
2. Click **Import** (top left) and select `starlight-stays/manual-testing/Starlight_Stays_Manual_Testing.postman_collection.json`.
3. Click the collection name **Starlight Stays — Manual API Testing (11 Services)** and open the **Variables** tab.
4. Verify these variables:
   - `gatewayUrl`: `http://localhost:8080`
   - `configUrl`: `http://localhost:8888`
   - `eurekaUrl`: `http://localhost:8761`
   - `jwtToken`: *(leave blank; paste after login)*
   - `roomId`: `1`
   - `bookingId`: `1`
   - `userId`: `1`
5. Click **Save** (`Ctrl+S`).

---

## 2. Manual JWT Authentication Testing (12 Steps)
1. Open **11. USER-SERVICE** &rarr; **Register Customer** (`POST /api/users/register`), edit the JSON email/username if needed, and click **Send** &rarr; Expect `201 Created`.
2. Open **11. USER-SERVICE** &rarr; **Login (JSON)** (`POST /api/users/login/json`), enter `{"username":"admin","password":"password"}`, and click **Send**.
3. Copy the `token` value (starts with `eyJ...`) from the JSON response.
4. Open a protected API, e.g., **03. BOOKING-SERVICE** &rarr; **Get All Bookings** (`GET /api/bookings`).
5. Click the **Authorization** tab under the URL bar.
6. Set **Auth Type** to **Bearer Token**.
7. Paste the copied JWT into the **Token** field (or update `jwtToken` in Collection Variables).
8. Click **Send**.
9. Verify **`200 OK`** and the JSON array of bookings.
10. Switch **Auth Type** to **No Auth** and click **Send** &rarr; Verify **`401 Unauthorized`**.
11. Switch back to **Bearer Token**, enter `invalid.token.value`, and click **Send** &rarr; Verify **`401 Unauthorized`**.
12. Log in as a **GUEST** (`guest` / `Guest@123`), paste the Guest JWT into **11. USER-SERVICE** &rarr; **Admin: List All Users** (`GET /api/users/admin/users`), and click **Send** &rarr; Verify **`403 Forbidden`**.

---

## 3. Manual CRUD Testing (Room Service Example)
- **CREATE (`POST /api/rooms`)**: Paste Admin Bearer token, enter room JSON body, click **Send** &rarr; Note the returned `id` (e.g., `14`).
- **READ (`GET /api/rooms/14`)**: Click **Send** &rarr; Verify `200 OK` and room details. Test `GET /api/rooms/99999` &rarr; Verify `404 Not Found`.
- **UPDATE (`PUT /api/rooms/14`)**: Paste Admin Bearer token, send `{"nightlyRate": 10500}` &rarr; Verify `200 OK` and updated price.
- **DELETE (`DELETE /api/rooms/14`)**: Paste Admin Bearer token, click **Send** &rarr; Verify `200 OK` (`"Room #14 deactivated"`), then `GET /api/rooms/14` &rarr; Verify `404 Not Found`.

---

## 4. End-to-End Manual Booking Workflow (11 Steps)
1. **Login as Customer**: Send `POST /api/users/login/json` with `guest` / `Guest@123`; copy the `token`.
2. **Search Available Rooms**: Send `GET /api/rooms/availability?city=Hyderabad&checkIn=2027-06-10&checkOut=2027-06-13` &rarr; Inspect returned rooms; confirm Room #1 is listed.
3. **Retrieve Room Details**: Send `GET /api/rooms/1` &rarr; Verify `nightlyRate` and `available: true`.
4. **Create Valid Booking**: Send `POST /api/bookings` with Guest Bearer token and dates `2027-06-10` to `2027-06-13` on `roomId: 1` &rarr; Inspect `id`, `status: "CONFIRMED"`, `taxAmount`, `totalAmount`.
5. **Retrieve Booking Details**: Send `GET /api/bookings/{id}` with Guest Bearer token &rarr; Verify matching booking.
6. **Attempt Overlapping Booking**: Send `POST /api/bookings` for `roomId: 1` with `2027-06-11` to `2027-06-14`.
7. **Verify Double-Booking Prevention**: Confirm **`409 Conflict`** (`"Room is unavailable for selected dates."`).
8. **Cancel Booking**: Send `DELETE /api/bookings/{id}` with Guest Bearer token &rarr; Verify **`200 OK`**.
9. **Verify Booking Status**: Send `GET /api/bookings/{id}` &rarr; Confirm `status: "CANCELLED"`; re-run Step 2 availability search &rarr; Confirm Room #1 is available again.
10. **Process Payment (Demo)**: Send `POST /api/payments/process` with unique `transactionReference` &rarr; Confirm `201 Created` (`status: "COMPLETED"`).
11. **Verify Consistency**: Send `GET /api/payments/booking/{id}` &rarr; Confirm payment record matches booking.

---

## 5. API Gateway & 2-Instance Load Balancing Verification
1. Open **Eureka Dashboard** (`http://localhost:8761`) in your browser and show `ROOM-SERVICE` has **2 instances** (`room-service-1:8082` and `room-service-2:8082`).
2. In Postman, open **10. ROOM-SERVICE** &rarr; **Probe Load-Balanced Instance** (`GET http://localhost:8080/api/rooms/instance`).
3. Click **Send** 6 times in a row.
4. Inspect the JSON `instanceId` field and the `X-Instance-Id` response header on each click &mdash; you should observe requests alternating between `room-service-1:8082` and `room-service-2:8082`.
5. *(Optional Failover Check)* Run `docker stop room-service-2`, wait 6 seconds, click **Send** on `GET http://localhost:8080/api/rooms/1` &rarr; Verify `200 OK` continues from `room-service-1`, then run `docker start room-service-2`.

---

## 6. 12-Step Jury Demonstration Sequence
1. Show Eureka dashboard (`http://localhost:8761`) with all 11 services registered.
2. Open Postman and show the 11-folder collection.
3. Demonstrate Customer Registration (`POST /api/users/register`).
4. Demonstrate Login & JWT Generation (`POST /api/users/login/json`).
5. Access protected endpoint (`GET /api/bookings`) with and without Bearer token (`200` vs `401`).
6. Demonstrate Room CRUD (`POST` &rarr; `GET` &rarr; `PUT` &rarr; `DELETE`).
7. Search available Indian rooms by city & dates (`GET /api/rooms/availability`).
8. Create a booking (`POST /api/bookings`).
9. Attempt overlapping booking (`409 Conflict`).
10. Demonstrate Payment (`POST /api/payments/process`) and Review (`POST /api/reviews`).
11. Demonstrate `ROOM-SERVICE` Load Balancing (`GET /api/rooms/instance` hitting both instances).
12. Present the manually filled `Manual_Test_Execution_Report.md`.
