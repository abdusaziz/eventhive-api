# EventHive API

This is my EventHive backend project for Assignment 2. It is a simple event and ticket booking API where users can register, login, create events, and book tickets.

## Live Links
- Live Deployment : https://eventhive-api-tawny.vercel.app/
- GitHub Repo     : https://github.com/abdusaziz/eventhive-api.git
- Interview Video : https://drive.google.com/drive/folders/1smQf1CIXmv4jZcI8BSnr0z2M0BXeG8UM?usp=drive_link

## Project Overview
EventHive is built with Node.js, TypeScript, Express 5, and PostgreSQL (`pg` driver). I used raw SQL with parameterized queries.

Main features:
- User signup and login (JWT auth)
- Role based access (`attendee`, `organizer`)
- Public event list and event details
- Organizers can create, update, and delete their own events
- Users can book tickets, view their bookings, and cancel bookings
- Seat count is checked/updated during booking and cancel

## Tech Stack
- Node.js
- TypeScript (strict)
- Express.js 5
- PostgreSQL (`pg`)
- bcrypt-ts
- jsonwebtoken

## Setup Instructions

### 1. Clone the project
```bash
git clone https://github.com/abdusaziz/eventhive-api.git
cd eventhive-api
```

### 2. Install dependencies
```bash
npm install
```

### 3. Create `.env` file
Create a `.env` file in the root folder and add the values like `.env.example`.

### 4. Run the project
```bash
npm run dev
```

Server will run on the port from `.env` (example: `5000`).

The database tables (`users`, `events`, `bookings`) are created automatically when the server starts.

## `.env.example`
```env
DATABASE_URL=postgresql://username:password@host:5432/database_name
JWT_SECRET=your_jwt_secret
JWT_EXPIRES_IN=7d
PORT=5000
```

## API Documentation

Base URL (local): `http://localhost:5000`

For protected routes, send this header:
```http
Authorization: Bearer <JWT_TOKEN>
Content-Type: application/json
```

### Auth Routes

#### 1. Register User
- **POST** `/api/v1/auth/signup`
- Access: Public

Request body:
```json
{
  "name": "John Doe",
  "email": "john@example.com",
  "password": "password123",
  "role": "attendee"
}
```

Notes:
- `role` can be `attendee` or `organizer` (default is `attendee`)

Success response (201):
```json
{
  "success": true,
  "message": "User registered successfully",
  "data": {
    "id": 1,
    "name": "John Doe",
    "email": "john@example.com",
    "role": "attendee",
    "created_at": "2026-12-16T10:00:00.000Z",
    "updated_at": "2026-12-16T10:00:00.000Z"
  }
}
```

#### 2. Login User
- **POST** `/api/v1/auth/login`
- Access: Public

Request body:
```json
{
  "email": "john@example.com",
  "password": "password123"
}
```

Success response (200):
```json
{
  "success": true,
  "message": "Login successful",
  "data": {
    "token": "<jwt_token>",
    "user": {
      "id": 1,
      "name": "John Doe",
      "email": "john@example.com",
      "role": "attendee"
    }
  }
}
```

#### 3. Get All Users
- **GET** `/api/v1/auth/`
- Access: Public

Success response (201):
```json
{
  "success": true,
  "message": "User registered successfully",
  "data": [
    {
      "id": 1,
      "name": "John Doe",
      "email": "john@example.com",
      "role": "attendee",
      "created_at": "2026-12-16T10:00:00.000Z",
      "updated_at": "2026-12-16T10:00:00.000Z"
    }
  ]
}
```

### Event Routes

#### 4. Create Event
- **POST** `/api/v1/events/`
- Access: Private (`organizer` only)

Request body:
```json
{
  "title": "Tech Meetup 2026",
  "description": "A community meetup for developers.",
  "category": "Technology",
  "date": "2026-12-20T10:00:00.000Z",
  "location": "Dhaka",
  "total_seats": 100,
  "price": 500
}
```

Success response (201):
```json
{
  "success": true,
  "message": "Event created successfully",
  "data": {
    "id": 1,
    "title": "Tech Meetup 2026",
    "description": "A community meetup for developers.",
    "category": "Technology",
    "date": "2026-12-20T10:00:00.000Z",
    "location": "Dhaka",
    "total_seats": 100,
    "available_seats": 100,
    "price": "500.00",
    "organizer_id": 2,
    "created_at": "2026-12-16T10:00:00.000Z",
    "updated_at": "2026-12-16T10:00:00.000Z"
  }
}
```

#### 5. Get All Events
- **GET** `/api/v1/events/`
- Access: Public
- Optional query: `search`

Example:
- `/api/v1/events/?search=tech`

Success response (200):
```json
{
  "success": true,
  "message": "Events retrieved successfully",
  "data": [
    {
      "id": 1,
      "title": "Tech Meetup 2026",
      "description": "A community meetup for developers.",
      "category": "Technology",
      "date": "2026-12-20T10:00:00.000Z",
      "location": "Dhaka",
      "total_seats": 100,
      "available_seats": 100,
      "price": "500.00",
      "organizer_id": 2,
      "created_at": "2026-12-16T10:00:00.000Z",
      "updated_at": "2026-12-16T10:00:00.000Z"
    }
  ]
}
```

#### 6. Get Single Event
- **GET** `/api/v1/events/:id`
- Access: Public

Success response (200):
```json
{
  "success": true,
  "message": "Event retrieved successfully",
  "data": {
    "id": 1,
    "title": "Tech Meetup 2026",
    "description": "A community meetup for developers.",
    "category": "Technology",
    "date": "2026-12-20T10:00:00.000Z",
    "location": "Dhaka",
    "total_seats": 100,
    "available_seats": 100,
    "price": "500.00",
    "organizer_id": 2,
    "created_at": "2026-12-16T10:00:00.000Z",
    "updated_at": "2026-12-16T10:00:00.000Z",
    "organizer": {
      "id": 2,
      "name": "Organizer Name",
      "email": "organizer@example.com"
    }
  }
}
```

#### 7. Update Event
- **PATCH** `/api/v1/events/:id`
- Access: Private (`organizer` only, owner only)

Request body (send only the fields you want to update):
```json
{
  "title": "Updated Event Title",
  "location": "Chattogram",
  "total_seats": 120,
  "price": 600
}
```

Success response (200):
```json
{
  "success": true,
  "message": "Event updated successfully",
  "data": {
    "id": 1,
    "title": "Updated Event Title",
    "description": "A community meetup for developers.",
    "category": "Technology",
    "date": "2026-12-20T10:00:00.000Z",
    "location": "Chattogram",
    "total_seats": 120,
    "available_seats": 120,
    "price": "600.00",
    "organizer_id": 2,
    "created_at": "2026-12-16T10:00:00.000Z",
    "updated_at": "2026-12-16T11:00:00.000Z"
  }
}
```

#### 8. Delete Event
- **DELETE** `/api/v1/events/:id`
- Access: Private (`organizer` only, owner only)

Success response (200):
```json
{
  "success": true,
  "message": "Event deleted successfully",
  "data": null
}
```

### Booking Routes

#### 9. Book Event Tickets
- **POST** `/api/v1/bookings/`
- Access: Private (`attendee` or `organizer`)

Request body:
```json
{
  "event_id": 1,
  "tickets_booked": 2
}
```

Success response (201):
```json
{
  "success": true,
  "message": "Tickets booked successfully",
  "data": {
    "id": 1,
    "event_id": 1,
    "attendee_id": 5,
    "tickets_booked": 2,
    "total_price": "1000.00",
    "status": "confirmed",
    "created_at": "2026-12-16T10:30:00.000Z",
    "updated_at": "2026-12-16T10:30:00.000Z"
  }
}
```

Notes:
- Organizers cannot book their own events.
- Booking fails if seats are not enough or event already passed.

#### 10. Get My Bookings
- **GET** `/api/v1/bookings/`
- Access: Private (`attendee` or `organizer`)

Success response (200):
```json
{
  "success": true,
  "message": "Bookings retrieved successfully",
  "data": [
    {
      "id": 1,
      "event": {
        "id": 1,
        "title": "Tech Meetup 2026",
        "date": "2026-12-20T10:00:00.000Z",
        "location": "Dhaka"
      },
      "tickets_booked": 2,
      "total_price": "1000.00",
      "status": "confirmed",
      "created_at": "2026-12-16T10:30:00.000Z"
    }
  ]
}
```

#### 11. Cancel Booking
- **PATCH** `/api/v1/bookings/:id/cancel`
- Access: Private (`attendee` or `organizer`, own booking only)

Success response (200):
```json
{
  "success": true,
  "message": "Booking cancelled successfully",
  "data": {
    "id": 1,
    "event_id": 1,
    "attendee_id": 5,
    "tickets_booked": 2,
    "total_price": "1000.00",
    "status": "cancelled",
    "created_at": "2026-12-16T10:30:00.000Z",
    "updated_at": "2026-12-16T11:00:00.000Z"
  }
}
```

## Common Error Response
```json
{
  "success": false,
  "message": "Error message"
}
```

## Notes
- I used parameterized SQL queries for database operations.
- Passwords are hashed before saving.
- Booking and cancel booking use transactions.
