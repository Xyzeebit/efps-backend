# Electronic Flight Progress Strip (EFPS) System
## Backend API Routes & Data Specification

This document provides the complete RESTful and WebSocket API specification required to build the backend service for the EFPS system. It maps all frontend Zustand store actions, department workflows, and real-time state synchronization requirements.

---

## 1. Authentication & Session API (`/api/v1/auth`)

### `POST /api/v1/auth/login`
Authenticates an ATC employee terminal session.
- **Access**: Public
- **Request Body**:
  ```json
  {
    "department": "TWR" | "ATIS" | "NIMET" | "AEROCOMMS",
    "userId": "TWR01",
    "pin": "1234"
  }
  ```
- **Response `200 OK`**:
  ```json
  {
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "user": {
      "id": "TWR01",
      "name": "Alice Tan",
      "role": "Tower Controller",
      "department": "TWR",
      "initials": "AT"
    }
  }
  ```
- **Response `401 Unauthorized`**:
  ```json
  { "error": "Invalid Employee ID or Access PIN" }
  ```

### `GET /api/v1/auth/me`
Fetches current authenticated user context from token.
- **Headers**: `Authorization: Bearer <token>`
- **Response `200 OK`**: `AuthUser` object.

### `POST /api/v1/auth/logout`
Revokes active session.
- **Response `200 OK`**: `{ "message": "Session terminated successfully" }`

---

## 2. Flight Progress Strips API (`/api/v1/flights`)

### `GET /api/v1/flights`
Fetches all active flight strips across airport sectors.
- **Query Params**: `sector` (optional), `type` (`DEPARTURE` | `ARRIVAL`), `status`
- **Response `200 OK`**: Array of `FlightStripData` objects.

### `POST /api/v1/flights`
Creates a new clearance flight strip (used by ATIS Flight Planning & TWR Controllers).
- **Request Body**:
  ```json
  {
    "type": "DEPARTURE",
    "sector": "CLEARANCE",
    "callsign": "AIW305",
    "aircraft": "B737",
    "regmarking": "5N-BBA",
    "squawk": "0412",
    "from": "DNMM",
    "fromName": "LAGOS",
    "destination": "DNAA",
    "destName": "ABUJA",
    "flightlevel": 320,
    "runway": "18R",
    "passengers": 128,
    "crew": 6,
    "endurance": "03:15",
    "etd": "08:30Z",
    "remark": "VIP ONBOARD"
  }
  ```
- **Response `201 Created`**: Created `FlightStripData` object.

### `PATCH /api/v1/flights/:id/status`
Updates flight status state (e.g. `PUSH`, `TAXI`, `DEPARTED`, `ESTABLISH`).
- **Request Body**: `{ "status": "PUSH" }`
- **Response `200 OK`**: Updated strip object.

### `PATCH /api/v1/flights/:id/sector`
Transfers strip between sectors (`CLEARANCE` -> `GROUND` -> `TOWER` -> `APPROACH`).
- **Request Body**: `{ "sector": "GROUND" }`
- **Response `200 OK`**: Updated strip object.

### `DELETE /api/v1/flights/:id`
Deletes/archives a completed flight strip.
- **Response `200 OK`**: `{ "success": true }`

---

## 3. ATIS & Flight Planning API (`/api/v1/atis`)

### `POST /api/v1/atis/broadcast`
Issues an updated ATIS broadcast bulletin.
- **Request Body**:
  ```json
  {
    "atisCode": "G",
    "runway": "18R / 18L",
    "windDirection": 170,
    "windSpeed": 18,
    "temperature": 23,
    "qnh": 1013,
    "visibility": "10 KM",
    "remarks": "NOSIG. BIRD ACTIVITY REPORTED IN VICINITY OF RWY 18R."
  }
  ```
- **Response `200 OK`**: Broadcast payload & timestamp.

### `GET /api/v1/atis/latest`
Retrieves current active ATIS information letter and weather parameters.

---

## 4. NIMET Meteorology API (`/api/v1/nimet`)

### `POST /api/v1/nimet/weather`
Updates live airfield weather parameters (updates `useWeatherStore`).
- **Request Body**:
  ```json
  {
    "windDirection": 170,
    "windSpeed": 18,
    "temperature": 23,
    "dewPoint": 18,
    "qnh": 1013,
    "visibility": "10 KM",
    "cloudBase": "FEW020 CB AT FL350"
  }
  ```

### `POST /api/v1/nimet/metar`
Publishes updated standard ICAO METAR / TAF code string.
- **Request Body**: `{ "metar": "METAR DNMM 231800Z 17018KT 9999 FEW020 23/18 Q1013 NOSIG=" }`

### `POST /api/v1/nimet/sigmet`
Issues severe weather SIGMET advisory to TWR and ATIS terminals.
- **Request Body**:
  ```json
  {
    "phenomenon": "THUNDERSTORM",
    "severity": "WARNING" | "CRITICAL",
    "details": "Severe thunderstorm cell 40NM SW of airfield."
  }
  ```

---

## 5. AERO COMMS Systems API (`/api/v1/comms`)

### `GET /api/v1/comms/frequencies`
Lists all radio channels and operational status.

### `PATCH /api/v1/comms/frequencies/:id`
Updates frequency status (`ACTIVE` | `BACKUP` | `MAINTENANCE` | `INTERFERENCE`).

### `POST /api/v1/comms/frequencies`
Allocates new VHF/UHF radio frequency.

### `POST /api/v1/comms/incidents`
Logs technical equipment incident or maintenance record.

---

## 6. Inter-Department Messaging API (`/api/v1/messages`)

### `GET /api/v1/messages/threads`
Retrieves department message threads.
- **Query Params**: `tab` (`INBOX` | `SENT` | `ARCHIVED`)

### `POST /api/v1/messages/threads`
Creates new inter-department thread.
- **Request Body**:
  ```json
  {
    "recipientDept": "TWR" | "ATIS" | "NIMET" | "AEROCOMMS",
    "subject": "Runway Maintenance Update",
    "content": "Scheduled maintenance commencing at 0200Z."
  }
  ```

### `POST /api/v1/messages/threads/:id/reply`
Appends message reply to thread.

---

## 7. System Alerts & Audit Logs API (`/api/v1/logs` & `/api/v1/alerts`)

### `GET /api/v1/alerts`
Retrieves system alerts.

### `POST /api/v1/alerts`
Creates new alert.

### `GET /api/v1/logs`
Retrieves audit logs.
- **Query Params**: `category`, `level`, `startDate`, `endDate`

---

## 8. Real-Time WebSocket Gateway Specification (`ws://domain/ws/v1`)

### Gateway Handshake
Clients connect with auth bearer token:
`ws://localhost:5000/ws/v1?token=<JWT_TOKEN>`

### Event Payload Formats

1. **`FLIGHT_STRIP_UPDATED`**:
   ```json
   {
     "event": "FLIGHT_STRIP_UPDATED",
     "data": { "id": "dep-1", "status": "PUSH", "sector": "GROUND" }
   }
   ```

2. **`ATIS_BROADCAST`**:
   ```json
   {
     "event": "ATIS_BROADCAST",
     "data": { "atisCode": "G", "qnh": 1013, "windDirection": 170, "windSpeed": 18 }
   }
   ```

3. **`WEATHER_SIGMET`**:
   ```json
   {
     "event": "WEATHER_SIGMET",
     "data": { "severity": "CRITICAL", "phenomenon": "WINDSHEAR", "details": "..." }
   }
   ```

4. **`INTER_DEPT_MESSAGE`**:
   ```json
   {
     "event": "INTER_DEPT_MESSAGE",
     "data": { "threadId": "th-101", "senderDept": "NIMET", "recipientDept": "TWR" }
   }
   ```
