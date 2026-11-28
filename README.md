# 🌟 Starlight Stays & Resorts — Microservices Hotel Reservation Platform

> **University Technical Jury Edition**  
> Cloud-Native Luxury Hospitality Platform built with **Spring Boot 3**, **Spring Cloud Gateway**, **Netflix Eureka**, **Spring Cloud LoadBalancer**, **PostgreSQL**, **Redis**, **RabbitMQ**, and **Vite SPA**.

---

## 1. Project Overview & Problem Statement

Traditional monolithic hotel booking platforms suffer from tight coupling, double-booking race conditions during peak seasons, stale room availability, and single points of failure. **Starlight Stays & Resorts** solves these challenges using a **Service-Oriented Microservices Architecture** with:

- **Zero Double-Booking**: Serializable date-range conflict validation (`HTTP 409 Conflict`) at the database and service layer.
- **Real-Time Date Availability**: Dynamic filtering of available suites based on check-in/check-out dates.
- **Role-Based JWT Security**: BCrypt password hashing + signed JWT tokens with 8 granular roles (`SUPER_ADMIN`, `HOTEL_MANAGER`, `RECEPTIONIST`, `GUEST`, `HOUSEKEEPING_STAFF`, `ACCOUNTANT`, `RESTAURANT_STAFF`, `MAINTENANCE_STAFF`).
- **Dynamic Service Discovery & Load Balancing**: Multiple `ROOM-SERVICE` instances (`room-service:8082`, `room-service-2:8092`) registered with Eureka and load-balanced through the API Gateway.

---

## 2. System Architecture

```mermaid
graph TD
    Client["Vite SPA Frontend (Port 5173)"] -->|HTTP / REST + JWT| GW["Spring Cloud API Gateway (Port 8080)"]
    GW -->|Service Discovery| Eureka["Netflix Eureka Server (Port 8761)"]
    GW -->|Route: /api/users/**| US["User Service (Port 8081)"]
    GW -->|LoadBalanced: /api/rooms/**| RS1["Room Service #1 (Port 8082)"]
    GW -->|LoadBalanced: /api/rooms/**| RS2["Room Service #2 (Port 8092)"]
    GW -->|Route: /api/bookings/**| BS["Booking Service (Port 8083)"]
    GW -->|Route: /api/payments/**| PS["Payment Service (Port 8084)"]

    BS -->|OpenFeign / LoadBalanced| RS1
    BS -->|AMQP: booking-events| RMQ["RabbitMQ Broker (Port 5672)"]
    RMQ -->|Payment & Rollback Saga| PS

    US --> DB_U[(PostgreSQL: starlight_users)]
    RS1 & RS2 --> DB_R[(PostgreSQL: starlight_rooms)]
    RS1 & RS2 <--> Redis[(Redis Cache: 6379)]
    BS --> DB_B[(PostgreSQL: starlight_bookings)]
    PS --> DB_P[(PostgreSQL: starlight_payments)]
```

---

## 3. Core Microservices & APIs

| Microservice | Port(s) | Database | Key Endpoints |
| :--- | :---: | :--- | :--- |
| **API Gateway** | `8080` | Redis Rate Limiter | Single entry point, JWT filter, LoadBalancer routing, Resilience4j fallback |
| **Eureka Discovery** | `8761` | In-Memory Registry | Dynamic service registration & health heartbeats (`http://localhost:8761`) |
| **User Service** | `8081` | `starlight_users` | `POST /api/users/register`, `POST /api/users/login`, `GET /api/users/profile`, `PUT /api/users/profile`, `GET /api/users/{id}` |
| **Room Service (x2)** | `8082`, `8092` | `starlight_rooms` + Redis | `POST /api/rooms`, `GET /api/rooms`, `GET /api/rooms/{id}`, `PUT /api/rooms/{id}`, `DELETE /api/rooms/{id}`, `GET /api/rooms/availability`, `GET /api/rooms/instance` |
| **Booking Service** | `8083` | `starlight_bookings` | `POST /api/bookings`, `GET /api/bookings/{id}`, `GET /api/bookings/user/{userId}`, `PUT /api/bookings/{id}`, `DELETE /api/bookings/{id}` |
| **Payment Service** | `8084` | `starlight_payments` | `POST /api/payments/process`, `GET /api/payments`, `GET /api/payments/reports`, `POST /api/invoices` |
| **Extended Services** | `8085–8089` | Isolated DBs | Notification/OpenPDF (`8085`), Reviews (`8086`), AI Concierge (`8087`), Live Chat (`8088`), Addons/Restaurant (`8089`) |

---

## 4. JWT Authentication & Security Workflow

1. Customer registers via `POST /api/users/register` (password hashed with **BCrypt**).
2. User logs in via `POST /api/users/login` or `POST /api/users/login/json`.
3. `user-service` validates credentials and signs a **HS256 JWT** containing `sub`, `userId`, `role`, and `permissions`.
4. Frontend sends `Authorization: Bearer <token>` on protected requests.
5. `JwtGlobalAuthenticationFilter` strips client-spoofed `X-User-*` headers, verifies signature/expiry, and forwards verified identity headers downstream.
6. Unauthenticated requests return **`HTTP 401`**; unauthorized role access returns **`HTTP 403`**.

---

## 5. Design Thinking (5 Stages)

1. **Empathize (Persona: Rahul Kumar)**: Business & leisure travelers fear double bookings, inaccurate room availability, slow checkout, and opaque cancellations.
2. **Define**: Eliminate stale inventory, prevent overlapping reservations, secure guest data, and decouple peak-season booking traffic.
3. **Ideate**: Decompose into autonomous Spring Boot microservices (`user`, `room`, `booking`, `payment`), fronted by an API Gateway, Eureka Discovery, Redis caching, and RabbitMQ sagas.
4. **Prototype**: Built 10+ microservices, 8-role RBAC matrix, 2-instance `room-service` load balancing, and a minimalist Vite SPA dashboard.
5. **Test**: Verified with 3 automated suites (`comprehensive-system-test.sh`, `rbac-workflow-test.sh`, `jury-demo-test.sh`) and a 7-folder Postman collection.

---

## 6. Setup, Docker & Testing Instructions

### Launch Platform
```bash
./start-all.sh
```
*(Or manually: `cd starlight-stays && mvn package -DskipTests && docker compose up -d --build` and `cd frontend && npm run dev -- --host --port 5173`)*

### Run Automated Verification Suites
```bash
bash starlight-stays/comprehensive-system-test.sh   # 30 E2E System Tests
bash starlight-stays/rbac-workflow-test.sh          # 27 RBAC & Workflow Tests
bash starlight-stays/jury-demo-test.sh              # 11 Jury Demo & Load Balancing Tests -> JURY_TEST_REPORT.md
```

### Postman Collection
Import [Starlight_Stays_Jury_Demo.postman_collection.json](file:///home/nsg/Projects/soa%20project/starlight-stays/Starlight_Stays_Jury_Demo.postman_collection.json) into Postman.

---

## 7. 10-Step Jury Demonstration Runbook

1. **System Overview**: Open Eureka ([http://localhost:8761](http://localhost:8761)) showing all services & 2 `ROOM-SERVICE` instances.
2. **Customer Registration**: Register a new customer in the UI (`Register Guest` tab) or `POST /api/users/register`.
3. **JWT Authentication**: Log in (`admin` / `password` or `guest` / `Guest@123`); show `401` without token and `200` with Bearer JWT.
4. **Room Management**: Create, update rate, and delete/deactivate a room as Admin (`Rooms & Pricing`).
5. **Room Search**: Enter Check-In and Check-Out dates in `Browse Suites` &rarr; `Check Availability`.
6. **Booking**: Reserve a suite and show Booking ID + 12% tax calculation.
7. **Double-Booking Prevention**: Attempt overlapping dates on the same room &rarr; rejected with `HTTP 409 Conflict`.
8. **Cancellation**: Cancel the booking (`DELETE /api/bookings/{id}`) and verify the room reappears in date availability.
9. **Load Balancing**: Call `GET /api/rooms/instance` repeatedly (hits `room-service-1` and `room-service-2`); stop `room-service-2` (`docker stop room-service-2`) and confirm zero-downtime failover.
10. **System Review**: Show Grafana ([http://localhost:3030](http://localhost:3030)), Zipkin ([http://localhost:9411](http://localhost:9411)), and `JURY_TEST_REPORT.md`.

---

## 8. Development Test Credentials

| Role | Username | Password |
| :--- | :--- | :--- |
| `SUPER_ADMIN` | `admin` | `password` |
| `HOTEL_MANAGER` | `manager` | `Manager@123` |
| `RECEPTIONIST` | `receptionist` | `Reception@123` |
| `GUEST` | `guest` | `Guest@123` |
| `HOUSEKEEPING_STAFF` | `housekeeping` | `House@123` |
| `ACCOUNTANT` | `accountant` | `Account@123` |
| `RESTAURANT_STAFF` | `restaurant` | `Chef@123` |
| `MAINTENANCE_STAFF` | `maintenance` | `Fix@123` |

---

## 9. Known Limitations & Future Enhancements
- **Database-per-Service FKs**: Cross-service references use logical IDs + REST/OpenFeign validation rather than cross-DB SQL foreign keys.
- **Future Enhancements**: Dynamic seasonal yield pricing, payment gateway webhook integration (Stripe/Razorpay), and multi-property tenant isolation.
