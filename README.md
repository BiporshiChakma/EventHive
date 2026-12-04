# 🎉 EventHive – Event & Ticket Booking Platform

A scalable RESTful backend application for managing community events and ticket bookings. EventHive allows users to register, authenticate, explore events, organize events, book tickets, and manage their bookings through a secure role-based API.

---

## 1. Project Overview

**EventHive** is an event management and ticket booking platform built with Node.js, Express.js, TypeScript, and PostgreSQL.

The application provides two user roles:

- **Attendee:** Can register, log in, browse events, book tickets, view booking history, and cancel bookings.
- **Organizer:** Can perform attendee activities (except booking their own events) and create, update, and delete their own events.

The backend follows a modular, layered architecture to maintain clean, scalable, and maintainable code.

## 2. Features

### Authentication & Authorization
- User registration and login.
- Secure password hashing using bcrypt.
- JWT-based authentication.
- Role-based access control (RBAC).
- Support for both Bearer and direct JWT Authorization headers.

### Event Management
- Create events (organizer only).
- Retrieve all available events.
- Search events by title or description.
- Retrieve event details by ID.
- Update events with ownership verification.
- Delete events with booking validation.

### Ticket Booking
- Book tickets for upcoming events.
- Automatic ticket price calculation.
- Real-time available seat validation.
- Prevent organizers from booking their own events.
- View personal booking history.
- Cancel bookings and restore available seats.

### Security & Data Integrity
- Parameterized SQL queries to prevent SQL injection.
- PostgreSQL database transactions for booking operations.
- Centralized error handling.
- Input validation.
- Protected routes and resource ownership verification.

## 3. Technology Stack

| Technology | Purpose |
|---|---|
| Node.js (22.x / 24.x) | JavaScript runtime |
| TypeScript | Type safety |
| Express.js 5.x | Backend framework |
| PostgreSQL | Relational database |
| pg (node-postgres) | Database connectivity |
| bcryptjs / bcrypt | Password hashing |
| jsonwebtoken | JWT authentication |
| Zod (optional) | Request validation |
| dotenv | Environment configuration |

**Architecture:** Modular, layered architecture (Routes → Controllers → Services → Repository).

## 4. Live Deployment URL

**Backend API Base URL:**

`https://YOUR-DEPLOYED-BACKEND-URL`

**API Base Path:**

`https://YOUR-DEPLOYED-BACKEND-URL/api/v1`

> Replace the placeholder with your actual deployed backend URL.

## 5. Installation & Setup Instructions

### Prerequisites

Make sure you have installed:

- Node.js 22.x or later
- npm
- PostgreSQL database
- Git

### Step 1: Clone the repository

```bash
git clone YOUR_GITHUB_REPOSITORY_URL
```

### Step 2: Navigate to the project directory

```bash
cd EventHive
```

### Step 3: Install dependencies

```bash
npm install
```

### Step 4: Configure environment variables

Create a `.env` file in the root directory.

```env
PORT=5000
DATABASE_URL=your_postgresql_connection_string
JWT_SECRET=your_secure_jwt_secret
JWT_EXPIRES_IN=7d
```

### Step 5: Set up the database

Create a PostgreSQL database and configure the database connection using `DATABASE_URL`.

Run your database schema or SQL initialization scripts to create the required tables:

- users
- events
- bookings

### Step 6: Run the development server

```bash
npm run dev
```

### Step 7: Build the project

```bash
npm run build
```

### Step 8: Run the production server

```bash
npm start
```

> Make sure the scripts in `package.json` match these commands.

## 6. Environment Variables (`.env.example`)

Create a `.env.example` file in the project root:

```env
PORT=5000

DATABASE_URL=postgresql://username:password@host:5432/database_name

JWT_SECRET=your_jwt_secret
JWT_EXPIRES_IN=7d
```

**Environment variable descriptions:**

| Variable | Description |
|---|---|
| PORT | Server port number |
| DATABASE_URL | PostgreSQL connection string |
| JWT_SECRET | Secret key used to sign and verify JWT tokens |
| JWT_EXPIRES_IN | JWT expiration duration |

**Security Note:** Never commit your actual `.env` file or expose database credentials and JWT secrets in a public repository.

---

# 7. API Documentation

## Base URL

```text
/api/v1
```

### Authentication Header

All protected endpoints require a valid JWT token in the `Authorization` header.

Both formats are supported:

```http
Authorization: Bearer <JWT_TOKEN>
```

Or:

```http
Authorization: <JWT_TOKEN>
```

### User Roles

| Role | Permissions |
|---|---|
| attendee | Browse events, book tickets, view and cancel own bookings |
| organizer | All attendee permissions except booking own events; manage own events |

---

## 7.1 Authentication APIs

### 1. User Registration

**Endpoint:** `POST /api/v1/auth/signup`

**Access:** Public

**Request Body:**

```json
{
  "name": "Sarah Connor",
  "email": "sarah@eventhive.com",
  "password": "securePassword123",
  "role": "organizer"
}
```

**Note:** The `role` field is optional. If omitted, the default role is `attendee`. Only `attendee` and `organizer` are accepted.

**Success Response:** `201 Created`

```json
{
  "success": true,
  "message": "User registered successfully",
  "data": {
    "id": 1,
    "name": "Sarah Connor",
    "email": "sarah@eventhive.com",
    "role": "organizer",
    "created_at": "2026-11-15T09:00:00.000Z",
    "updated_at": "2026-11-15T09:00:00.000Z"
  }
}
```

**Error Responses:**
- `400` – Validation failure.
- `409` – Email already registered.

### 2. User Login

**Endpoint:** `POST /api/v1/auth/login`

**Access:** Public

**Request Body:**

```json
{
  "email": "sarah@eventhive.com",
  "password": "securePassword123"
}
```

**Success Response:** `200 OK`

```json
{
  "success": true,
  "message": "Login successful",
  "data": {
    "token": "YOUR_JWT_TOKEN",
    "user": {
      "id": 1,
      "name": "Sarah Connor",
      "email": "sarah@eventhive.com",
      "role": "organizer"
    }
  }
}
```

**Error Responses:**
- `400` – Validation failure.
- `401` – Invalid email or password.

---

## 7.2 User APIs

User account management is handled through the Authentication APIs.

| Method | Endpoint | Access | Description |
|---|---|---|---|
| POST | `/api/v1/auth/signup` | Public | Register a new user |
| POST | `/api/v1/auth/login` | Public | Authenticate a user |

**Note:** The assignment specification does not define a separate user profile, user listing, or user update endpoint.

---

## 7.3 Events APIs

### 3. Create Event

**Endpoint:** `POST /api/v1/events`

**Access:** Protected – Organizer only.

**Headers:**

```http
Authorization: Bearer <JWT_TOKEN>
Content-Type: application/json
```

**Request Body:**

```json
{
  "title": "TypeScript Advanced Architecture",
  "description": "Deep dive into enterprise TS patterns and modular design.",
  "category": "tech",
  "date": "2026-12-10T10:00:00.000Z",
  "location": "Dhaka Tech Hub",
  "total_seats": 50,
  "price": 1500.00
}
```

**Success Response:** `201 Created`

```json
{
  "success": true,
  "message": "Event created successfully",
  "data": {
    "id": 1,
    "title": "TypeScript Advanced Architecture",
    "description": "Deep dive into enterprise TS patterns and modular design.",
    "category": "tech",
    "date": "2026-12-10T10:00:00.000Z",
    "location": "Dhaka Tech Hub",
    "total_seats": 50,
    "available_seats": 50,
    "price": "1500.00",
    "organizer_id": 1,
    "created_at": "2026-11-15T10:30:00.000Z",
    "updated_at": "2026-11-15T10:30:00.000Z"
  }
}
```

**Error Responses:**
- `400` – Validation failure.
- `401` – Missing or invalid token.
- `403` – User is not an organizer.

### 4. Get All Events

**Endpoint:** `GET /api/v1/events`

**Access:** Public.

**Optional Query Parameter:**

```http
GET /api/v1/events?search=TypeScript
```

Search matches the event title or description using case-insensitive partial matching.

**Success Response:** `200 OK`

```json
{
  "success": true,
  "message": "Events retrieved successfully",
  "data": [
    {
      "id": 1,
      "title": "TypeScript Advanced Architecture",
      "description": "Deep dive into enterprise TS patterns and modular design.",
      "category": "tech",
      "date": "2026-12-10T10:00:00.000Z",
      "location": "Dhaka Tech Hub",
      "total_seats": 50,
      "available_seats": 50,
      "price": "1500.00",
      "organizer_id": 1,
      "created_at": "2026-11-15T10:30:00.000Z",
      "updated_at": "2026-11-15T10:30:00.000Z"
    }
  ]
}
```

If no events are found, return an empty array:

```json
{
  "success": true,
  "message": "Events retrieved successfully",
  "data": []
}
```

### 5. Get Single Event by ID

**Endpoint:** `GET /api/v1/events/:id`

**Access:** Public.

**Example:**

```http
GET /api/v1/events/1
```

**Success Response:** `200 OK`

```json
{
  "success": true,
  "message": "Event retrieved successfully",
  "data": {
    "id": 1,
    "title": "TypeScript Advanced Architecture",
    "description": "Deep dive into enterprise TS patterns and modular design.",
    "category": "tech",
    "date": "2026-12-10T10:00:00.000Z",
    "location": "Dhaka Tech Hub",
    "total_seats": 50,
    "available_seats": 50,
    "price": "1500.00",
    "organizer_id": 1,
    "organizer": {
      "id": 1,
      "name": "Sarah Connor",
      "email": "sarah@eventhive.com"
    },
    "created_at": "2026-11-15T10:30:00.000Z",
    "updated_at": "2026-11-15T10:30:00.000Z"
  }
}
```

**Error Responses:**
- `400` – Invalid event ID.
- `404` – Event not found.

### 6. Update Event

**Endpoint:** `PATCH /api/v1/events/:id`

**Access:** Protected – Only the organizer who created the event.

**Headers:**

```http
Authorization: Bearer <JWT_TOKEN>
Content-Type: application/json
```

**Request Body:**

```json
{
  "title": "TypeScript Masterclass",
  "total_seats": 60
}
```

**Updatable Fields:**
- `title`
- `description`
- `category`
- `date`
- `location`
- `total_seats`
- `price`

At least one field is required.

**Business Rules:**
- Only provided fields should be updated.
- When `total_seats` changes, recalculate `available_seats` by subtracting confirmed tickets already sold.
- The new total seat capacity cannot be less than the number of confirmed tickets.
- Changing the event price affects future bookings only.

**Success Response:** `200 OK`

```json
{
  "success": true,
  "message": "Event updated successfully",
  "data": {
    "id": 1,
    "title": "TypeScript Masterclass",
    "description": "Deep dive into enterprise TS patterns and modular design.",
    "category": "tech",
    "date": "2026-12-10T10:00:00.000Z",
    "location": "Dhaka Tech Hub",
    "total_seats": 60,
    "available_seats": 60,
    "price": "1500.00",
    "organizer_id": 1,
    "created_at": "2026-11-15T10:30:00.000Z",
    "updated_at": "2026-11-15T11:00:00.000Z"
  }
}
```

**Error Responses:**
- `400` – Validation failure, empty body, or total seats below confirmed tickets.
- `401` – Missing or invalid token.
- `403` – Not the event owner.
- `404` – Event not found.

### 7. Delete Event

**Endpoint:** `DELETE /api/v1/events/:id`

**Access:** Protected – Only the organizer who created the event.

**Headers:**

```http
Authorization: Bearer <JWT_TOKEN>
```

**Business Rules:**
- An event cannot be deleted if it has confirmed bookings.
- Events without confirmed bookings can be deleted.
- Remaining cancelled bookings are removed through cascade deletion.

**Success Response:** `200 OK`

```json
{
  "success": true,
  "message": "Event deleted successfully",
  "data": null
}
```

**Error Responses:**
- `400` – Event has confirmed bookings.
- `401` – Missing or invalid token.
- `403` – Not the event owner.
- `404` – Event not found.

---

## 7.4 Booking APIs

### 8. Book Event Tickets

**Endpoint:** `POST /api/v1/bookings`

**Access:** Protected – Attendee or Organizer.

**Headers:**

```http
Authorization: Bearer <JWT_TOKEN>
Content-Type: application/json
```

**Request Body:**

```json
{
  "event_id": 1,
  "tickets_booked": 2
}
```

**Business Rules:**
1. The event must exist.
2. Organizers cannot book their own events.
3. The event date must not have passed.
4. Sufficient available seats must exist.
5. Total price is calculated automatically: `event.price * tickets_booked`.
6. Available seats are decreased after successful booking.
7. The booking status is initially `confirmed`.

**Success Response:** `201 Created`

```json
{
  "success": true,
  "message": "Tickets booked successfully",
  "data": {
    "id": 1,
    "event_id": 1,
    "attendee_id": 2,
    "tickets_booked": 2,
    "total_price": "3000.00",
    "status": "confirmed",
    "created_at": "2026-11-15T11:15:00.000Z",
    "updated_at": "2026-11-15T11:15:00.000Z"
  }
}
```

**Error Responses:**
- `400` – Validation failure, insufficient seats, or event already passed.
- `401` – Missing or invalid token.
- `403` – Organizer attempting to book their own event.
- `404` – Event not found.

### 9. Get User Bookings

**Endpoint:** `GET /api/v1/bookings`

**Access:** Protected – Any authenticated user.

**Headers:**

```http
Authorization: Bearer <JWT_TOKEN>
```

Returns only the authenticated user's bookings, ordered by newest first.

**Success Response:** `200 OK`

```json
{
  "success": true,
  "message": "Bookings retrieved successfully",
  "data": [
    {
      "id": 1,
      "event": {
        "id": 1,
        "title": "TypeScript Masterclass",
        "date": "2026-12-10T10:00:00.000Z",
        "location": "Dhaka Tech Hub"
      },
      "tickets_booked": 2,
      "total_price": "3000.00",
      "status": "confirmed",
      "created_at": "2026-11-15T11:15:00.000Z"
    }
  ]
}
```

If the user has no bookings:

```json
{
  "success": true,
  "message": "Bookings retrieved successfully",
  "data": []
}
```

**Error Responses:**
- `401` – Missing or invalid token.

### 10. Cancel Booking

**Endpoint:** `PATCH /api/v1/bookings/:id/cancel`

**Access:** Protected – The authenticated user who owns the booking.

**Headers:**

```http
Authorization: Bearer <JWT_TOKEN>
```

**Example:**

```http
PATCH /api/v1/bookings/1/cancel
```

**Business Rules:**
1. The booking must exist.
2. The authenticated user must own the booking.
3. An already cancelled booking cannot be cancelled again.
4. A booking cannot be cancelled after the event has started.
5. Booking status changes to `cancelled`.
6. Cancelled tickets are returned to the event's available seat count.

**Success Response:** `200 OK`

```json
{
  "success": true,
  "message": "Booking cancelled successfully",
  "data": {
    "id": 1,
    "event_id": 1,
    "attendee_id": 2,
    "tickets_booked": 2,
    "total_price": "3000.00",
    "status": "cancelled",
    "created_at": "2026-11-15T11:15:00.000Z",
    "updated_at": "2026-11-15T12:00:00.000Z"
  }
}
```

**Error Responses:**
- `400` – Invalid ID or event already passed.
- `401` – Missing or invalid token.
- `403` – Booking belongs to another user.
- `404` – Booking not found.
- `409` – Booking already cancelled.

---

## 8. Request & Response Examples

### Example: Register an Organizer

**Request:**

```http
POST /api/v1/auth/signup
Content-Type: application/json
```

```json
{
  "name": "Sarah Connor",
  "email": "sarah@eventhive.com",
  "password": "securePassword123",
  "role": "organizer"
}
```

### Example: Login

**Request:**

```http
POST /api/v1/auth/login
Content-Type: application/json
```

```json
{
  "email": "sarah@eventhive.com",
  "password": "securePassword123"
}
```

Copy the returned JWT token for authenticated requests.

### Example: Create an Event

**Request:**

```http
POST /api/v1/events
Authorization: Bearer <JWT_TOKEN>
Content-Type: application/json
```

```json
{
  "title": "TypeScript Masterclass",
  "description": "Learn advanced TypeScript concepts.",
  "category": "tech",
  "date": "2026-12-10T10:00:00.000Z",
  "location": "Dhaka Tech Hub",
  "total_seats": 50,
  "price": 1500
}
```

### Example: Book Tickets

**Request:**

```http
POST /api/v1/bookings
Authorization: Bearer <JWT_TOKEN>
Content-Type: application/json
```

```json
{
  "event_id": 1,
  "tickets_booked": 2
}
```

### Example: Retrieve Booking History

**Request:**

```http
GET /api/v1/bookings
Authorization: Bearer <JWT_TOKEN>
```

---

## 9. Error Responses

All API errors follow a consistent response structure.

**Standard Error Response:**

```json
{
  "success": false,
  "message": "Validation Error",
  "errors": [
    {
      "field": "tickets_booked",
      "message": "Must be at least 1"
    }
  ]
}
```

The `errors` array is optional for business-rule errors.

### HTTP Status Codes

| Status Code | Description |
|---|---|
| 200 | Request successful |
| 201 | Resource created successfully |
| 400 | Bad request or validation failure |
| 401 | Unauthorized – Missing or invalid JWT |
| 403 | Forbidden – Insufficient permissions |
| 404 | Requested resource not found |
| 409 | Conflict – Duplicate email or conflicting state |
| 500 | Internal server error |

**Security:** Internal stack traces, database errors, and sensitive server information should never be exposed in API responses.

---

## 10. Technical Interview Video

As part of the assignment submission, I will explain any two of the following technical topics:

1. **JWT Authentication Flow:** How JSON Web Tokens work for stateless authentication and how they are securely verified in Express middleware.
2. **Role-Based Authorization:** How role-based access control restricts event creation to organizer accounts.
3. **SQL Injection & Parameterized Queries:** How parameterized queries (`$1`, `$2`) prevent SQL injection.
4. **Database Connection Pooling:** What `pg.Pool` is and why connection pooling is important.
5. **Centralized Error Handling:** How Express error-handling middleware handles errors across the application.

**Interview Video Link:**

[Add your Google Drive or YouTube (Unlisted) interview video URL here]

---

## Project Reference

Assignment Specification: [Apollo Level 2 Web Development – B8A2](https://github.com/Apollo-Level2-Web-Dev/B8A2)

---

## Author

**EventHive – Event & Ticket Booking Platform**

GitHub Repository: [Add Your GitHub Repository URL]

Live Backend: [Add Your Deployment URL]

Interview Video: [Add Your Interview Video URL]

---

⭐ If you find this project useful, feel free to explore the repository and its implementation.

