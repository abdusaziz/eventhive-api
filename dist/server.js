
      import { createRequire } from 'module';
      const require = createRequire(import.meta.url);
    

// src/app.ts
import express from "express";

// src/config/index.ts
import dotenv from "dotenv";
import path from "path";
dotenv.config({
  path: path.join(process.cwd(), ".env")
});
var config = {
  connection_string: process.env.DATABASE_URL,
  jwt_secret: process.env.JWT_SECRET,
  jwt_expires_in: process.env.JWT_EXPIRES_IN,
  port: process.env.PORT
};
var config_default = config;

// src/moduls/auth/auth.route.ts
import { Router } from "express";

// src/moduls/auth/auth.service.ts
import { compare, hash } from "bcrypt-ts";

// src/db/index.ts
import { Pool } from "pg";
var pool = new Pool({
  "connectionString": config_default.connection_string
});
var initDB = async () => {
  try {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS users (
        id SERIAL PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        email VARCHAR(255) UNIQUE NOT NULL,
        password VARCHAR(255) NOT NULL,
        role VARCHAR(255) NOT NULL DEFAULT 'attendee' CHECK(role in ('attendee','organizer')),
        created_at TIMESTAMP DEFAULT NOW(),
        updated_at TIMESTAMP DEFAULT NOW()
      )
    `);
    await pool.query(`
      CREATE TABLE IF NOT EXISTS events (
      id SERIAL PRIMARY KEY, 
      title TEXT NOT NULL, 
      description TEXT NOT NULL, 
      category TEXT NOT NULL,
      date TIMESTAMPTZ NOT NULL, 
      location TEXT NOT NULL,
      total_seats INTEGER NOT NULL CHECK (total_seats > 0),
      available_seats INTEGER NOT NULL CHECK (available_seats >= 0 AND available_seats <= total_seats),
      price NUMERIC(16,2) NOT NULL CHECK (price >= 0), 
      organizer_id INTEGER NOT NULL REFERENCES users(id),
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(), 
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )`);
    await pool.query(`
      CREATE TABLE IF NOT EXISTS bookings (
      id SERIAL PRIMARY KEY, 
      event_id INTEGER NOT NULL REFERENCES events(id) ON DELETE CASCADE,
      attendee_id INTEGER NOT NULL REFERENCES users(id), 
      tickets_booked INTEGER NOT NULL CHECK (tickets_booked > 0),
      total_price NUMERIC(26,2) NOT NULL CHECK (total_price >= 0),
      status TEXT NOT NULL DEFAULT 'confirmed' CHECK (status IN ('confirmed','cancelled')),
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(), 
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )`);
    console.log("Database is Connected!!");
  } catch (error) {
    console.log("Connection Failed:", error);
  }
};

// src/utils/AppError.ts
var AppError = class extends Error {
  statusCode;
  errors;
  constructor(statusCode, message, errors) {
    super(message);
    this.statusCode = statusCode;
    this.errors = errors;
    Object.setPrototypeOf(this, new.target.prototype);
    Error.captureStackTrace(this, this.constructor);
  }
};

// src/moduls/auth/auth.service.ts
import jwt from "jsonwebtoken";

// src/utils/validators.ts
var isInvalidStr = (val) => {
  if (val === void 0) return false;
  return typeof val !== "string" || val.trim().length === 0;
};
var isInvalidInt = (val) => {
  if (val === void 0) return false;
  return typeof val !== "number" || !Number.isInteger(val) || val < 1;
};
var isInvalidPrice = (val) => {
  if (val === void 0) return false;
  return typeof val !== "number" || Number.isNaN(val) || val < 0;
};
var isInvalidDate = (val) => {
  if (val === void 0) return false;
  if (typeof val !== "string" || val.trim().length === 0) return true;
  return Number.isNaN(new Date(val).getTime());
};
var isInvalidEmail = (val) => {
  const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (val === void 0) return false;
  return typeof val !== "string" || !EMAIL_REGEX.test(val?.trim());
};

// src/moduls/auth/auth.service.ts
var getAllUser = async () => {
  const result = await pool.query(
    `SELECT * FROM users`
  );
  return result;
};
var createUser = async (payload) => {
  const { name, email, password, role = "attendee" } = payload;
  try {
    const allowedRoles = ["attendee", "organizer"];
    if (!allowedRoles.includes(role)) {
      throw new Error("only 'attendee' or 'organizer' role allowed.");
    }
    if (isInvalidStr(name) || !email || email && isInvalidEmail(email) || !password || password.length < 1) {
      throw new AppError(400, "validation failure");
    }
    const hashPass = await hash(password, 10);
    const result = await pool.query(
      `
        INSERT INTO users (name, email, password, role)
        VALUES ($1,$2,$3,$4) RETURNING id, name, email, role, created_at, updated_at
        `,
      [name, email, hashPass, role]
    );
    return result;
  } catch (error) {
    if (error.code === "23505") throw new AppError(409, "Email already registered");
    throw error;
  }
};
var loginUser = async (payload) => {
  const { email, password } = payload;
  if (!email || isInvalidEmail(email) || !password || isInvalidStr(password)) {
    throw new AppError(400, "validation failure");
  }
  const user = await pool.query(
    `SELECT id,name,email,role,password FROM users WHERE email = $1`,
    [email]
  );
  if (user.rowCount === 0) {
    throw new AppError(401, "invalid email or password");
  }
  const matchPassword = await compare(password, user.rows[0].password);
  if (!matchPassword) {
    throw new AppError(401, "invalid email or password");
  }
  const jwt_payload = {
    id: user.rows[0].id,
    role: user.rows[0].role
  };
  const token = jwt.sign(jwt_payload, config_default.jwt_secret, { expiresIn: config_default.jwt_expires_in });
  delete user.rows[0].password;
  return { token, user: user.rows[0] };
};
var authService = {
  createUser,
  getAllUser,
  loginUser
};

// src/moduls/auth/auth.controller.ts
var getAllUser2 = async (req, res) => {
  try {
    const result = await authService.getAllUser();
    res.status(201).json({
      "success": true,
      "message": "User registered successfully",
      "data": result.rows
    });
  } catch (error) {
    const errCode = error.statusCode ? error.statusCode : 500;
    res.status(errCode).json({
      success: false,
      message: error?.message,
      error
    });
  }
};
var createUser2 = async (req, res) => {
  try {
    const result = await authService.createUser(req.body);
    res.status(201).json({
      "success": true,
      "message": "User registered successfully",
      "data": result.rows[0]
    });
  } catch (error) {
    const errCode = error.statusCode ? error.statusCode : 500;
    res.status(errCode).json({
      success: false,
      message: error?.message
    });
  }
};
var loginUser2 = async (req, res) => {
  try {
    const result = await authService.loginUser(req.body);
    res.status(200).json({
      "success": true,
      "message": "Login successful",
      "data": result
    });
  } catch (error) {
    console.log(error);
    const error_code = error.statusCode ? error.statusCode : 500;
    res.status(error_code).json({
      success: false,
      message: error?.message
    });
  }
};
var authController = {
  getAllUser: getAllUser2,
  createUser: createUser2,
  loginUser: loginUser2
};

// src/moduls/auth/auth.route.ts
var router = Router();
router.get("/", authController.getAllUser);
router.post("/signup", authController.createUser);
router.post("/login", authController.loginUser);
var authRoute = router;

// src/moduls/events/events.route.ts
import { Router as Router2 } from "express";

// src/moduls/events/events.service.ts
var create = async (user, payload) => {
  const { title, description, category, date, location, total_seats, price } = payload;
  if (isInvalidStr(title) || isInvalidStr(description) || isInvalidStr(category) || isInvalidDate(date) || !location || (!total_seats || total_seats < 1) || !(price >= 0)) {
    throw new AppError(400, "validation failure");
  }
  const organizer_id = user.id;
  const result = await pool.query(
    `
        INSERT INTO events (title, description, category,date,location,total_seats,available_seats,price,organizer_id)
        VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) 
        RETURNING id, title, description, category,date,location,total_seats,available_seats,price,organizer_id, created_at, updated_at
        `,
    [title, description, category, date, location, total_seats, total_seats, price, organizer_id]
  );
  return result;
};
var getAll = async (search) => {
  let result;
  if (search === void 0) {
    console.log(`Type of Search is: ${typeof search}`);
    result = await pool.query("SELECT * FROM events ORDER BY created_at DESC, id DESC");
  } else {
    result = await pool.query(
      "SELECT * FROM events WHERE title ILIKE $1 OR description ILIKE $1 ORDER BY created_at DESC, id DESC",
      [`%${search}%`]
    );
  }
  return result.rows;
};
var getSingle = async (id) => {
  const numericId = Number(id);
  if (!id || !Number.isInteger(numericId) || numericId <= 0) {
    throw new AppError(400, "invalid id");
  }
  const result = await pool.query(`SELECT e.*, json_build_object('id', u.id, 'name', u.name,'email', u.email) AS organizer FROM events e 
    LEFT JOIN users u ON u.id = e.organizer_id WHERE e.id = $1`, [numericId]);
  if (result.rowCount === 0) {
    throw new AppError(404, "event not found");
  }
  return result.rows[0];
};
var update = async (eventId, user, payload) => {
  if (!payload || typeof payload !== "object") {
    throw new AppError(400, "Request body cannot be empty");
  }
  const { title, description, category, date, location, total_seats, price } = payload;
  if (title === void 0 && description === void 0 && category === void 0 && date === void 0 && location === void 0 && total_seats === void 0 && price === void 0) {
    throw new AppError(400, "At least one valid updatable field is required");
  }
  console.log(isInvalidInt(eventId));
  if (isInvalidStr(title) || isInvalidStr(description) || isInvalidStr(category) || isInvalidStr(location) || isInvalidDate(date) || isInvalidInt(total_seats) || isInvalidPrice(price)) {
    throw new AppError(400, "Validation failure");
  }
  const eventRes = await pool.query(
    `SELECT id, organizer_id FROM events WHERE id = $1`,
    [eventId]
  );
  if (eventRes.rowCount === 0) {
    throw new AppError(404, "Event not found");
  }
  if (eventRes.rows[0].organizer_id !== user.id) {
    throw new AppError(403, "not the owner");
  }
  let newAvailableSeats = null;
  if (total_seats !== void 0) {
    const soldRes = await pool.query(
      `SELECT COALESCE(SUM(tickets_booked), 0)::int AS sold 
       FROM bookings 
       WHERE event_id = $1 AND status = 'confirmed'`,
      [eventId]
    );
    const soldTickets = soldRes.rows[0].sold;
    newAvailableSeats = total_seats - soldTickets;
    if (newAvailableSeats < 0) {
      throw new AppError(400, "total_seats cannot be less than confirmed tickets already sold");
    }
  }
  const result = await pool.query(
    `
    UPDATE events SET 
      title = COALESCE($1, title), 
      description = COALESCE($2, description), 
      category = COALESCE($3, category),
      date = COALESCE($4, date),
      location = COALESCE($5, location),
      total_seats = COALESCE($6, total_seats),
      available_seats = COALESCE($7, available_seats),
      price = COALESCE($8, price),
      updated_at = NOW()
    WHERE id = $9 AND organizer_id = $10
    RETURNING id, title, description, category, date, location, total_seats, available_seats, price, organizer_id, created_at, updated_at
    `,
    [
      title ?? null,
      description ?? null,
      category ?? null,
      date ?? null,
      location ?? null,
      total_seats ?? null,
      newAvailableSeats ?? null,
      price ?? null,
      eventId,
      user.id
    ]
  );
  return result.rows[0];
};
var remove = async (eventId, user) => {
  const eventRes = await pool.query(
    `SELECT id, organizer_id FROM events WHERE id = $1`,
    [eventId]
  );
  if (eventRes.rowCount === 0) {
    throw new AppError(404, "Event not found");
  }
  if (eventRes.rows[0].organizer_id !== user.id) {
    throw new AppError(403, "Not the owner");
  }
  const confirmedRes = await pool.query(
    `SELECT 1 FROM bookings WHERE event_id = $1 AND status = 'confirmed' LIMIT 1`,
    [eventId]
  );
  if (confirmedRes.rowCount && confirmedRes.rowCount > 0) {
    throw new AppError(400, "Event have confirmed booking");
  }
  await pool.query(
    `DELETE FROM events WHERE id = $1 AND organizer_id = $2`,
    [eventId, user.id]
  );
  return null;
};
var eventsService = {
  create,
  getAll,
  getSingle,
  update,
  remove
};

// src/moduls/events/events.controller.ts
var create2 = async (req, res) => {
  try {
    const result = await eventsService.create(req.user, req.body);
    res.status(201).json({
      "success": true,
      "message": "Event created successfully",
      "data": result.rows[0]
    });
  } catch (error) {
    const errCode = error.statusCode ? error.statusCode : 500;
    res.status(errCode).json({
      success: false,
      message: error?.message
    });
  }
};
var getAll2 = async (req, res) => {
  const search = typeof req.query.search === "string" ? req.query.search : void 0;
  try {
    const result = await eventsService.getAll(search);
    res.status(200).json({
      "success": true,
      "message": "Events retrieved successfully",
      "data": result
    });
  } catch (error) {
    const errCode = error.statusCode ? error.statusCode : 500;
    res.status(errCode).json({
      success: false,
      message: error?.message
    });
  }
};
var getSingle2 = async (req, res) => {
  try {
    const { id } = req.params;
    const result = await eventsService.getSingle(id);
    res.status(200).json({
      "success": true,
      "message": "Event retrieved successfully",
      "data": result
    });
  } catch (error) {
    const errCode = error.statusCode ? error.statusCode : 400;
    res.status(errCode).json({
      success: false,
      message: error?.message ? error?.message : "invalid id"
    });
  }
};
var update2 = async (req, res) => {
  try {
    const eventId = Number(req.params.id);
    if (!eventId || !Number.isInteger(eventId) || eventId <= 0) {
      throw new AppError(400, "validation failure");
    }
    const result = await eventsService.update(eventId, req.user, req.body);
    res.status(200).json({
      "success": true,
      "message": "Event updated successfully",
      "data": result
    });
  } catch (error) {
    const errCode = error.statusCode ? error.statusCode : 500;
    res.status(errCode).json({
      success: false,
      message: error?.message
    });
  }
};
var remove2 = async (req, res) => {
  try {
    const eventId = Number(req.params.id);
    if (!eventId || !Number.isInteger(eventId) || eventId <= 0) {
      throw new AppError(400, "validation failure");
    }
    const result = await eventsService.remove(eventId, req.user);
    res.status(200).json({
      "success": true,
      "message": "Event deleted successfully",
      "data": result
    });
  } catch (error) {
    const errCode = error.statusCode ? error.statusCode : 500;
    res.status(errCode).json({
      success: false,
      message: error?.message
    });
  }
};
var eventsController = {
  create: create2,
  getAll: getAll2,
  getSingle: getSingle2,
  update: update2,
  remove: remove2
};

// src/middleware/auth.middleware.ts
import "express";
import jwt2 from "jsonwebtoken";
var authMiddleware = (...roles) => {
  return async (req, res, next) => {
    try {
      const authHeader = req.headers.authorization;
      if (!authHeader) {
        throw new AppError(401, "Unauthorized: Missing / Invalid token");
      }
      const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : authHeader.trim();
      if (!token) {
        throw new AppError(401, "Unauthorized: Missing / Invalid token");
      }
      let decoded;
      try {
        decoded = jwt2.verify(token, config_default.jwt_secret);
      } catch {
        throw new AppError(401, "Unauthorized: Invalid Token");
      }
      if (!decoded?.id) {
        throw new AppError(401, "Unauthorized");
      }
      const userResult = await pool.query(
        "SELECT id, name, email, role FROM users WHERE id = $1",
        [decoded.id]
      );
      if (userResult.rowCount === 0) {
        throw new AppError(401, "Unauthorized: User not found.");
      }
      const currentUser = userResult.rows[0];
      if (roles.length > 0 && !roles.includes(currentUser.role)) {
        throw new AppError(403, "Forbidden: Role not matched.");
      }
      req.user = {
        id: currentUser.id,
        role: currentUser.role
      };
      next();
    } catch (error) {
      next(error);
    }
  };
};
var auth_middleware_default = authMiddleware;

// src/types/index.ts
var USER_ROLE = {
  attendee: "attendee",
  organizer: "organizer"
};

// src/moduls/events/events.route.ts
var router2 = Router2();
router2.post("/", auth_middleware_default(USER_ROLE.organizer), eventsController.create);
router2.get("/", eventsController.getAll);
router2.get("/:id", eventsController.getSingle);
router2.patch("/:id", auth_middleware_default(USER_ROLE.organizer), eventsController.update);
router2.delete("/:id", auth_middleware_default(USER_ROLE.organizer), eventsController.remove);
var eventsRoute = router2;

// src/middleware/logger.middleware.ts
import fs from "fs";
var logger = function(req, res, next) {
  const request_log = `
Method: ${req.method} | URL: ${req.url} | Time: ${Date.now()}`;
  fs.appendFile("logger.txt", request_log, (err) => {
  });
  next();
};
var logger_middleware_default = logger;

// src/middleware/globalErrorHandler.middleware.ts
var globalErrorHandler = (err, req, res, next) => {
  const errCode = err.statusCode ? err.statusCode : 500;
  res.status(errCode).json({
    success: false,
    message: err.message || "Internal Server Error"
  });
};
var globalErrorHandler_middleware_default = globalErrorHandler;

// src/moduls/bookings/bookings.route.ts
import { Router as Router3 } from "express";

// src/moduls/bookings/booking.service.ts
var bookEvent = async (userId, payload) => {
  if (!payload || typeof payload !== "object") {
    throw new AppError(400, "Validation failure");
  }
  const { event_id, tickets_booked } = payload;
  if (isInvalidInt(event_id) || isInvalidInt(tickets_booked)) {
    throw new AppError(400, "Validation failure");
  }
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const eventRes = await client.query(
      `SELECT id, organizer_id, date, available_seats, price 
       FROM events 
       WHERE id = $1 
       FOR UPDATE`,
      [event_id]
    );
    if (eventRes.rowCount === 0) {
      throw new AppError(404, "Event not found");
    }
    const event = eventRes.rows[0];
    if (event.organizer_id === userId) {
      throw new AppError(403, "Organizers cannot book their own events");
    }
    if (new Date(event.date).getTime() <= Date.now()) {
      throw new AppError(400, "Event has already passed");
    }
    if (event.available_seats < tickets_booked) {
      throw new AppError(400, "Insufficient seats");
    }
    const totalPrice = (Number(event.price) * tickets_booked).toFixed(2);
    await client.query(
      `UPDATE events 
       SET available_seats = available_seats - $1, updated_at = NOW() 
       WHERE id = $2`,
      [tickets_booked, event_id]
    );
    const bookingRes = await client.query(
      `INSERT INTO bookings (event_id, attendee_id, tickets_booked, total_price, status)
       VALUES ($1, $2, $3, $4, 'confirmed')
       RETURNING id, event_id, attendee_id, tickets_booked, total_price, status, created_at, updated_at`,
      [event_id, userId, tickets_booked, totalPrice]
    );
    await client.query("COMMIT");
    return bookingRes.rows[0];
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
};
var getUserBookings = async (userId) => {
  const result = await pool.query(
    `SELECT 
       b.id,
       b.tickets_booked,
       b.total_price,
       b.status,
       b.created_at,
       e.id AS event_id,
       e.title AS event_title,
       e.date AS event_date,
       e.location AS event_location
     FROM bookings b
     JOIN events e ON b.event_id = e.id
     WHERE b.attendee_id = $1
     ORDER BY b.created_at DESC`,
    [userId]
  );
  return result.rows.map((row) => ({
    id: row.id,
    event: {
      id: row.event_id,
      title: row.event_title,
      date: row.event_date,
      location: row.event_location
    },
    tickets_booked: row.tickets_booked,
    total_price: row.total_price,
    status: row.status,
    created_at: row.created_at
  }));
};
var cancelBooking = async (userId, bookingId) => {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const bookingRes = await client.query(
      `SELECT 
         b.id,
         b.event_id,
         b.attendee_id,
         b.tickets_booked,
         b.status,
         e.date AS event_date
       FROM bookings b
       JOIN events e ON b.event_id = e.id
       WHERE b.id = $1
       FOR UPDATE OF b`,
      [bookingId]
    );
    if (bookingRes.rowCount === 0) {
      throw new AppError(404, "Booking not found");
    }
    const booking = bookingRes.rows[0];
    if (booking.attendee_id !== userId) {
      throw new AppError(403, "Booking belongs to another user");
    }
    if (booking.status === "cancelled") {
      throw new AppError(409, "Booking is already cancelled", [{ field: "aaa", message: "bbb" }]);
    }
    if (new Date(booking.event_date).getTime() <= Date.now()) {
      throw new AppError(400, "Event has already started or passed");
    }
    const updatedBookingRes = await client.query(
      `UPDATE bookings
       SET status = 'cancelled', updated_at = NOW()
       WHERE id = $1
       RETURNING id, event_id, attendee_id, tickets_booked, total_price, status, created_at, updated_at`,
      [bookingId]
    );
    await client.query(
      `UPDATE events
       SET available_seats = available_seats + $1, updated_at = NOW()
       WHERE id = $2`,
      [booking.tickets_booked, booking.event_id]
    );
    await client.query("COMMIT");
    return updatedBookingRes.rows[0];
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
};
var bookingService = {
  bookEvent,
  getUserBookings,
  cancelBooking
};

// src/moduls/bookings/bookings.controller.ts
var bookEvent2 = async (req, res) => {
  try {
    const userId = Number(req.user?.id);
    if (!userId || !Number.isInteger(userId) || userId <= 0) {
      throw new AppError(401, "Unauthorized");
    }
    const result = await bookingService.bookEvent(userId, req.body);
    res.status(201).json({
      success: true,
      message: "Tickets booked successfully",
      data: result
    });
  } catch (error) {
    const errCode = error.statusCode ? error.statusCode : 500;
    res.status(errCode).json({
      success: false,
      message: error?.message || "Internal server error"
    });
  }
};
var getUserBookings2 = async (req, res) => {
  try {
    const userId = Number(req.user?.id);
    if (!userId || !Number.isInteger(userId) || userId <= 0) {
      throw new AppError(401, "Unauthorized");
    }
    const result = await bookingService.getUserBookings(userId);
    res.status(200).json({
      success: true,
      message: "Bookings retrieved successfully",
      data: result
    });
  } catch (error) {
    const errCode = error.statusCode ? error.statusCode : 500;
    res.status(errCode).json({
      success: false,
      message: error?.message || "Internal server error"
    });
  }
};
var cancelBooking2 = async (req, res) => {
  try {
    const userId = Number(req.user?.id);
    if (!userId || !Number.isInteger(userId) || userId <= 0) {
      throw new AppError(401, "Unauthorized");
    }
    const bookingId = Number(req.params.id);
    if (!bookingId || !Number.isInteger(bookingId) || bookingId <= 0) {
      throw new AppError(400, "Invalid booking id");
    }
    const result = await bookingService.cancelBooking(userId, bookingId);
    res.status(200).json({
      success: true,
      message: "Booking cancelled successfully",
      data: result
    });
  } catch (error) {
    const errCode = error.statusCode ? error.statusCode : 500;
    res.status(errCode).json({
      success: false,
      message: error?.message || "Internal server error"
    });
  }
};
var bookingController = {
  bookEvent: bookEvent2,
  getUserBookings: getUserBookings2,
  cancelBooking: cancelBooking2
};

// src/moduls/bookings/bookings.route.ts
var router3 = Router3();
router3.post("/", auth_middleware_default(USER_ROLE.organizer, USER_ROLE.attendee), bookingController.bookEvent);
router3.get("/", auth_middleware_default(USER_ROLE.organizer, USER_ROLE.attendee), bookingController.getUserBookings);
router3.patch("/:id/cancel", auth_middleware_default(USER_ROLE.organizer, USER_ROLE.attendee), bookingController.cancelBooking);
var bookingRoute = router3;

// src/app.ts
var app = express();
var port = config_default.port;
app.use(express.json());
app.use(express.text());
app.use(express.urlencoded({ extended: true }));
app.use(logger_middleware_default);
app.use("/api/v1/auth/", authRoute);
app.use("/api/v1/events/", eventsRoute);
app.use("/api/v1/bookings/", bookingRoute);
app.get("/", (req, res) => {
  res.status(200).json({
    success: true,
    message: "this is a test api"
    // data:{user_name,email}
  });
});
app.use(globalErrorHandler_middleware_default);
var app_default = app;

// src/server.ts
var main = async () => {
  initDB();
  app_default.listen(config_default.port, () => {
    console.log(`Example app listening on port ${config_default.port}`);
  });
};
main();
//# sourceMappingURL=server.js.map