# Football Ticketing Backend

A high-concurrency ticket reservation and booking system designed to simulate real-world challenges such as race conditions, idempotency, distributed workflows, and eventual consistency.

Built with a focus on scalability, fault tolerance, and data integrity.

---

## Overview

This project models the lifecycle of buying football match tickets:

- Users reserve seats (with temporary holds)  
- Payments are processed  
- Bookings are finalized asynchronously  
- Notifications are generated  

The system ensures:

- No double booking  
- Safe concurrent access  
- Reliable event-driven workflows  

---

## Architecture

### Core Components

- API Layer → Express.js  
- Database → PostgreSQL  
- Caching / Locking → Redis  
- Event Streaming → Apache Kafka  

### High-Level Flow

```
Client → Reservation API → Redis (seat hold)
                      ↓
                 PostgreSQL
                      ↓
               Payment API
                      ↓
                Kafka Event
                      ↓
            Booking Worker
                      ↓
         Notification Worker
```

---

## Key Features

### Seat Reservation with Distributed Locking

- Uses Redis `SET NX + TTL` for temporary seat holds  
- Prevents race conditions in concurrent requests  
- Automatic release via expiration worker  

### Idempotency Support

Ensures safe retries for:

- Payments  
- Booking finalization  

Implementation:

- Stores request hash and response in database  
- Prevents duplicate processing  

### Event-Driven Architecture

- Payment success triggers Kafka event  
- Booking handled asynchronously via worker  
- Notifications generated from booking events  

### Reservation Expiration

- Reservations expire after configurable TTL (default: 10 minutes)  

Background worker:

- Marks reservations as `EXPIRED`  
- Releases Redis locks  

### Payment Simulation

Supports:

- `SUCCEEDED`  
- `FAILED`  

Only successful payments trigger booking flow  

### Booking Finalization

- Fully transactional process  
- Validates payment  
- Confirms reservation  
- Marks seats as booked  
- Emits `booking.confirmed` event  

### Notifications

- Event-driven notification system  
- Stores messages in database  
- Fully decoupled from core flow  

---

## Concurrency and Consistency

### Problems Solved

- Double booking  
- Race conditions on seat selection  
- Duplicate payments and bookings  
- Inconsistent state across services  

### Techniques Used

- Redis distributed locks (seat holds)  
- Database transactions  
- Idempotency keys  
- Unique constraints  
- Event-driven consistency  

---

## Testing

Includes:

- Unit tests  
- Integration tests  
- Concurrency simulation  

### Concurrency Test

Simulates multiple users attempting to reserve the same seat:

```bash
npm run test:concurrency
```

Expected result:

- Only one successful reservation  
- Others fail with conflict  

---

## Setup

### 1. Clone repository
```bash
git clone <your-repo-url>
cd football-ticketing-backend
```

### 2. Install dependencies
```bash
npm install
```

### 3. Create `.env` file

Copy the example file:

```bash
cp .env.example .env
```

Or create it manually:

```
PORT=3000
NODE_ENV=development

DB_HOST=localhost
DB_PORT=5432
DB_NAME=football_ticketing
DB_USER=postgres
DB_PASSWORD=postgres

REDIS_HOST=localhost
REDIS_PORT=6379

KAFKA_BROKERS=localhost:9092
KAFKA_CLIENT_ID=football-ticketing-backend
KAFKA_GROUP_ID_BOOKING=booking-worker-group
```

---

### 4. Start infrastructure
```bash
docker-compose up -d
```

Starts:

- PostgreSQL  
- Redis  
- Kafka and Zookeeper  

---

### 5. Setup database

```bash
psql -U postgres -d football_ticketing -f src/infrastructure/db/schema.sql
```

---

### 6. Start application
```bash
npm run dev
```

---

### 7. Start workers
```bash
npm run booking:worker
npm run notification:worker
npm run expire:run
```

---

### 8. Run tests
```bash
npm test
```

---

### 9. Run concurrency test
```bash
npm run test:concurrency
```

---

## API Endpoints

### Matches
```
POST /api/matches
GET  /api/matches
```

### Seats
```
POST /api/matches/:id/seats/generate
GET  /api/matches/:id/seats
```

### Reservations
```
POST /api/reservations
GET  /api/reservations/:id
```

### Payments
```
POST /api/payments
GET  /api/payments/:id
```

### Bookings
```
POST /api/bookings/finalize
GET  /api/bookings/:id
```

---

## Project Structure

```
src/
 ├── infrastructure/   # DB, Redis, Kafka
 ├── modules/
 │    ├── matches/
 │    ├── reservations/
 │    ├── payments/
 │    ├── bookings/
 │    ├── notifications/
 │    └── idempotency/
 ├── workers/          # background processors
 ├── shared/           # utils, middleware, errors
```

---

## What This Project Demonstrates

- Designing high-concurrency systems  
- Handling distributed state  
- Implementing event-driven architecture  
- Applying idempotency patterns  
- Using Redis as a locking mechanism  
- Building resilient backend systems  

---

## Possible Improvements

- Add authentication and user accounts  
- Integrate real payment gateway  
- Add seat selection UI  
- Introduce rate limiting  
- Add monitoring (Prometheus, Grafana)  
- Enable horizontal scaling with multiple workers  

---

## Summary

This project simulates a real-world ticketing system under heavy load, focusing on:

- Correctness over convenience  
- Reliability under concurrency  
- Clean separation of concerns  