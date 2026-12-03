
      import { createRequire } from 'module';
      const require = createRequire(import.meta.url);
    
"use strict";
var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));

// src/server.ts
var import_dotenv2 = __toESM(require("dotenv"), 1);

// src/app.ts
var import_express4 = __toESM(require("express"), 1);

// src/config/db.ts
var import_pg = require("pg");

// src/config/env.ts
var import_dotenv = __toESM(require("dotenv"), 1);
var import_path = __toESM(require("path"), 1);
import_dotenv.default.config({
  path: import_path.default.join(process.cwd(), ".env")
});
var config = {
  port: process.env.PORT,
  connection_string: process.env.DATABASE_URL,
  jwt_secret: process.env.JWT_SECRET,
  jwt_expires: process.env.JWT_EXPIRES_IN || "7d"
};
var env_default = config;

// src/config/db.ts
var pool = new import_pg.Pool({
  connectionString: env_default.connection_string
});
var initDB = async () => {
  try {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS users (
        id SERIAL PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        email VARCHAR(255) UNIQUE NOT NULL,
        password VARCHAR(255) NOT NULL,
        role VARCHAR(20) NOT NULL DEFAULT 'attendee'
          CHECK (role IN ('attendee', 'organizer')),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);
    await pool.query(`
      CREATE TABLE IF NOT EXISTS events (
        id SERIAL PRIMARY KEY,
        title VARCHAR(255) NOT NULL,
        description TEXT NOT NULL,
        category VARCHAR(100) NOT NULL,
        date TIMESTAMPTZ NOT NULL,
        location TEXT NOT NULL,
        total_seats INTEGER NOT NULL CHECK (total_seats > 0),
        available_seats INTEGER NOT NULL,
        price NUMERIC(10, 2) NOT NULL CHECK (price >= 0),
        organizer_id INTEGER NOT NULL REFERENCES users(id),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

        CONSTRAINT valid_available_seats
          CHECK (
            available_seats >= 0
            AND available_seats <= total_seats
          )
      );
    `);
    await pool.query(`
      CREATE TABLE IF NOT EXISTS bookings (
        id SERIAL PRIMARY KEY,
        event_id INTEGER NOT NULL
          REFERENCES events(id) ON DELETE CASCADE,
        attendee_id INTEGER NOT NULL REFERENCES users(id),
        tickets_booked INTEGER NOT NULL CHECK (tickets_booked > 0),
        total_price NUMERIC(10, 2) NOT NULL CHECK (total_price >= 0),
        status VARCHAR(20) NOT NULL DEFAULT 'confirmed'
          CHECK (status IN ('confirmed', 'cancelled')),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);
    console.log("Database connected successfully!");
  } catch (error) {
    console.error("Database initialization failed:", error);
    throw error;
  }
};

// src/modules/auth/auth.route.ts
var import_express = require("express");

// src/modules/auth/auth.service.ts
var import_jsonwebtoken = __toESM(require("jsonwebtoken"), 1);
var import_bcryptjs = __toESM(require("bcryptjs"), 1);
var signup = async (payload) => {
  const { name, email, password, role } = payload;
  const existingUser = await pool.query(
    "SELECT id FROM users WHERE email = $1",
    [email]
  );
  if (existingUser.rows.length > 0) {
    throw new Error("EMAIL_ALREADY_EXISTS");
  }
  const hashedPassword = await import_bcryptjs.default.hash(password, 10);
  const result = await pool.query(
    `INSERT INTO users (name, email, password, role)
     VALUES ($1, $2, $3, $4)
     RETURNING id, name, email, role, created_at, updated_at`,
    [name, email, hashedPassword, role]
  );
  return result.rows[0];
};
var loginUser = async ({ email, password }) => {
  const result = await pool.query(
    `SELECT id, name, email, password, role
     FROM users
     WHERE email = $1`,
    [email]
  );
  const user = result.rows[0];
  if (!user) {
    throw new Error("Invalid email or password");
  }
  const isPasswordValid = await import_bcryptjs.default.compare(
    password,
    user.password
  );
  if (!isPasswordValid) {
    throw new Error("Invalid email or password");
  }
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error("JWT_SECRET is not configured");
  }
  const token = import_jsonwebtoken.default.sign(
    {
      id: user.id,
      email: user.email,
      role: user.role
    },
    secret,
    {
      expiresIn: env_default.jwt_expires
    }
  );
  return {
    token,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role
    }
  };
};
var authService = {
  signup,
  loginUser
};

// src/utlis/sendResponse.ts
var sendResponse = (res, data) => {
  res.status(data.statusCode).json({
    success: data.success,
    message: data.message,
    data: data.data,
    error: data.error
  });
};

// src/modules/auth/auth.controller.ts
var signup2 = async (req, res) => {
  try {
    const { name, email, password, role } = req.body;
    if (!name || !email || !password) {
      return sendResponse(res, {
        statusCode: 400,
        success: false,
        message: "Name, email and password are required"
      });
    }
    const userRole = role || "attendee";
    if (!["attendee", "organizer"].includes(userRole)) {
      return sendResponse(res, {
        statusCode: 400,
        success: false,
        message: "Invalid role"
      });
    }
    const result = await authService.signup({
      name,
      email,
      password,
      role: userRole
    });
    return sendResponse(res, {
      statusCode: 201,
      success: true,
      message: "User registered successfully",
      data: result
    });
  } catch (error) {
    console.error("Signup error:", error);
    if (error instanceof Error && error.message === "EMAIL_ALREADY_EXISTS") {
      return res.status(409).json({
        success: false,
        message: "Email already registered"
      });
    }
    return sendResponse(res, {
      statusCode: 500,
      success: false,
      message: "Internal Server Error"
    });
  }
};
var login = async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return sendResponse(res, {
        statusCode: 400,
        success: false,
        message: "Email and password are required"
      });
    }
    const result = await authService.loginUser({ email, password });
    return sendResponse(res, {
      statusCode: 200,
      success: true,
      message: "User created successfully",
      data: result
    });
  } catch (error) {
    console.error("Login error:", error);
    if (error instanceof Error && error.message === "Invalid email or password") {
      return sendResponse(res, {
        statusCode: 401,
        success: true,
        message: "Invalid email or password"
      });
    }
    sendResponse(res, {
      statusCode: 500,
      success: false,
      message: "Internal server error"
    });
  }
};
var authController = {
  signup: signup2,
  login
};

// src/modules/auth/auth.route.ts
var router = (0, import_express.Router)();
router.post("/signup", authController.signup);
router.get("/login", authController.login);
var authRoute = router;

// src/modules/event/event.route.ts
var import_express2 = require("express");

// src/modules/event/event.service.ts
var createEvent = async (payload, organizerId) => {
  const {
    title,
    description,
    category,
    date,
    location,
    total_seats,
    price
  } = payload;
  const result = await pool.query(
    `INSERT INTO events (
      title,
      description,
      category,
      date,
      location,
      total_seats,
      available_seats,
      price,
      organizer_id
    )
    VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)
    RETURNING *`,
    [
      title,
      description,
      category,
      date,
      location,
      total_seats,
      total_seats,
      price,
      organizerId
    ]
  );
  return result.rows[0];
};
var getAllEventsFromDB = async (search) => {
  let query = `
    SELECT *
    FROM events
  `;
  const values = [];
  if (search && search.trim() !== "") {
    query += `
      WHERE title ILIKE $1
      OR description ILIKE $1
    `;
    values.push(`%${search.trim()}%`);
  }
  query += ` ORDER BY created_at DESC`;
  const result = await pool.query(query, values);
  return result.rows;
};
var getSingleEventFromDB = async (id) => {
  const query = `
    SELECT
      events.*,
      json_build_object(
        'id', users.id,
        'name', users.name,
        'email', users.email
      ) AS organizer
    FROM events
    LEFT JOIN users
      ON events.organizer_id = users.id
    WHERE events.id = $1
  `;
  const result = await pool.query(query, [id]);
  return result.rows[0];
};
var updateEventInDB = async (id, organizerId, updateData) => {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const eventResult = await client.query(
      `SELECT * FROM events WHERE id = $1 FOR UPDATE`,
      [id]
    );
    if (eventResult.rows.length === 0) {
      await client.query("ROLLBACK");
      return { status: "not_found" };
    }
    const event = eventResult.rows[0];
    if (event.organizer_id !== organizerId) {
      await client.query("ROLLBACK");
      return { status: "forbidden" };
    }
    if (updateData.total_seats !== void 0) {
      const bookingResult = await client.query(
        `SELECT COALESCE(SUM(tickets_booked), 0) AS sold
         FROM bookings
         WHERE event_id = $1 AND status = 'confirmed'`,
        [id]
      );
      const sold = Number(bookingResult.rows[0].sold);
      if (updateData.total_seats < sold) {
        await client.query("ROLLBACK");
        return {
          status: "seats_exceeded",
          sold
        };
      }
      updateData = {
        ...updateData
        // Recalculate available seats
      };
    }
    const allowedFields = {
      title: "title",
      description: "description",
      category: "category",
      date: "date",
      location: "location",
      total_seats: "total_seats",
      price: "price"
    };
    const fields = Object.keys(updateData).filter(
      (key) => allowedFields[key] !== void 0
    );
    const values = [];
    const setClauses = [];
    fields.forEach((field) => {
      values.push(updateData[field]);
      setClauses.push(
        `${allowedFields[field]} = $${values.length}`
      );
    });
    if (updateData.total_seats !== void 0) {
      const bookingResult = await client.query(
        `SELECT COALESCE(SUM(tickets_booked), 0) AS sold
         FROM bookings
         WHERE event_id = $1 AND status = 'confirmed'`,
        [id]
      );
      const sold = Number(bookingResult.rows[0].sold);
      values.push(updateData.total_seats - sold);
      setClauses.push(`available_seats = $${values.length}`);
    }
    setClauses.push("updated_at = CURRENT_TIMESTAMP");
    values.push(id);
    const updateQuery = `
      UPDATE events
      SET ${setClauses.join(", ")}
      WHERE id = $${values.length}
      RETURNING *
    `;
    const result = await client.query(updateQuery, values);
    await client.query("COMMIT");
    return {
      status: "success",
      event: result.rows[0]
    };
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
};
var deleteEventFromDB = async (id, organizerId) => {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const eventResult = await client.query(
      `SELECT id, organizer_id
       FROM events
       WHERE id = $1
       FOR UPDATE`,
      [id]
    );
    if (eventResult.rows.length === 0) {
      await client.query("ROLLBACK");
      return { status: "not_found" };
    }
    const event = eventResult.rows[0];
    if (Number(event.organizer_id) !== organizerId) {
      await client.query("ROLLBACK");
      return { status: "forbidden" };
    }
    const bookingResult = await client.query(
      `SELECT EXISTS (
         SELECT 1
         FROM bookings
         WHERE event_id = $1
         AND status = 'confirmed'
       ) AS has_confirmed_bookings`,
      [id]
    );
    if (bookingResult.rows[0].has_confirmed_bookings) {
      await client.query("ROLLBACK");
      return {
        status: "has_confirmed_bookings"
      };
    }
    await client.query(
      `DELETE FROM events WHERE id = $1`,
      [id]
    );
    await client.query("COMMIT");
    return { status: "success" };
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
};
var eventService = {
  createEvent,
  getAllEventsFromDB,
  getSingleEventFromDB,
  updateEventInDB,
  deleteEventFromDB
};

// src/modules/event/event.controller.ts
var createEventController = async (req, res) => {
  try {
    const {
      title,
      description,
      category,
      date,
      location,
      total_seats,
      price
    } = req.body;
    if (!title || !description || !category || !date || !location || total_seats === void 0 || price === void 0) {
      return sendResponse(res, {
        statusCode: 400,
        success: false,
        message: "All fields are required"
      });
    }
    if (typeof title !== "string" || typeof description !== "string" || typeof category !== "string" || typeof location !== "string" || !title.trim() || !description.trim() || !category.trim() || !location.trim() || typeof date !== "string" || !Number.isFinite(Date.parse(date)) || !Number.isInteger(total_seats) || total_seats <= 0 || typeof price !== "number" || !Number.isFinite(price) || price < 0) {
      return sendResponse(res, {
        statusCode: 400,
        success: false,
        message: "Invalid event information"
      });
    }
    const organizerId = req.User?.id;
    if (!organizerId) {
      return sendResponse(res, {
        statusCode: 401,
        success: false,
        message: "Unauthorized access"
      });
    }
    const event = await eventService.createEvent(
      {
        title: title.trim(),
        description: description.trim(),
        category: category.trim(),
        date,
        location: location.trim(),
        total_seats,
        price
      },
      organizerId
    );
    return sendResponse(res, {
      statusCode: 201,
      success: true,
      message: "Event created successfully",
      data: event
    });
  } catch (error) {
    return sendResponse(res, {
      statusCode: 500,
      success: false,
      message: "Internal server error"
    });
  }
};
var getAllEvents = async (req, res) => {
  try {
    const search = req.query.search;
    const events = await eventService.getAllEventsFromDB(search);
    return sendResponse(res, {
      statusCode: 200,
      success: true,
      message: "Events retrieved successfully",
      data: events
    });
  } catch (error) {
    return sendResponse(res, {
      statusCode: 500,
      success: false,
      message: "Failed to retrieve events"
    });
  }
};
var getSingleEvent = async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return sendResponse(res, {
        statusCode: 400,
        success: false,
        message: "Invalid event Id"
      });
    }
    const event = await eventService.getSingleEventFromDB(id);
    if (!event) {
      return sendResponse(res, {
        statusCode: 404,
        success: false,
        message: "Event not found"
      });
    }
    return sendResponse(res, {
      statusCode: 200,
      success: true,
      message: "Event retrieved successfully",
      data: event
    });
  } catch (error) {
    return sendResponse(res, {
      statusCode: 500,
      success: false,
      message: "Failed to retrieve event"
    });
  }
};
var updateEvent = async (req, res) => {
  try {
    const id = Number(req.params.id);
    const organizerId = req.User?.id;
    if (!Number.isInteger(id) || id <= 0) {
      return sendResponse(res, {
        statusCode: 400,
        success: false,
        message: "Invalid event Id"
      });
    }
    const {
      title,
      description,
      category,
      date,
      location,
      total_seats,
      price
    } = req.body;
    const updateData = {};
    const allowedFields = [
      "title",
      "description",
      "category",
      "date",
      "location",
      "total_seats",
      "price"
    ];
    if (!req.body || Object.keys(req.body).length === 0) {
      return res.status(400).json({
        success: false,
        message: "At least one field is required"
      });
    }
    const invalidFields = Object.keys(req.body).filter(
      (field) => !allowedFields.includes(field)
    );
    if (invalidFields.length > 0) {
      return res.status(400).json({
        success: false,
        message: `Invalid fields: ${invalidFields.join(", ")}`
      });
    }
    if (title !== void 0) {
      if (typeof title !== "string" || !title.trim()) {
        return res.status(400).json({
          success: false,
          message: "Title must be a non-empty string"
        });
      }
      updateData.title = title.trim();
    }
    if (description !== void 0) {
      if (typeof description !== "string" || !description.trim()) {
        return res.status(400).json({
          success: false,
          message: "Description must be a non-empty string"
        });
      }
      updateData.description = description.trim();
    }
    if (category !== void 0) {
      if (typeof category !== "string" || !category.trim()) {
        return res.status(400).json({
          success: false,
          message: "Category must be a non-empty string"
        });
      }
      updateData.category = category.trim();
    }
    if (date !== void 0) {
      if (typeof date !== "string" || !date.trim() || Number.isNaN(Date.parse(date))) {
        return res.status(400).json({
          success: false,
          message: "Invalid event date"
        });
      }
      updateData.date = date;
    }
    if (location !== void 0) {
      if (typeof location !== "string" || !location.trim()) {
        return res.status(400).json({
          success: false,
          message: "Location must be a non-empty string"
        });
      }
      updateData.location = location.trim();
    }
    if (total_seats !== void 0) {
      if (!Number.isInteger(total_seats) || total_seats <= 0) {
        return res.status(400).json({
          success: false,
          message: "Total seats must be a positive integer"
        });
      }
      updateData.total_seats = total_seats;
    }
    if (price !== void 0) {
      if (typeof price !== "number" || !Number.isFinite(price) || price < 0) {
        return res.status(400).json({
          success: false,
          message: "Price must be a non-negative number"
        });
      }
      updateData.price = price;
    }
    const result = await eventService.updateEventInDB(
      id,
      organizerId,
      updateData
    );
    if (result.status === "not_found") {
      return res.status(404).json({
        success: false,
        message: "Event not found"
      });
    }
    if (result.status === "forbidden") {
      return res.status(403).json({
        success: false,
        message: "You are not authorized to update this event"
      });
    }
    if (result.status === "seats_exceeded") {
      return res.status(400).json({
        success: false,
        message: `Total seats cannot be less than tickets already sold (${result.sold})`
      });
    }
    return res.status(200).json({
      success: true,
      message: "Event updated successfully",
      data: result.event
    });
  } catch (error) {
    console.error("Update Event Error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to update event"
    });
  }
};
var deleteEvent = async (req, res) => {
  try {
    const id = Number(req.params.id);
    const organizerId = req.User?.id;
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid event ID"
      });
    }
    const result = await eventService.deleteEventFromDB(
      id,
      organizerId
    );
    if (result.status === "not_found") {
      return res.status(404).json({
        success: false,
        message: "Event not found"
      });
    }
    if (result.status === "forbidden") {
      return res.status(403).json({
        success: false,
        message: "You are not authorized to delete this event"
      });
    }
    if (result.status === "has_confirmed_bookings") {
      return sendResponse(res, {
        statusCode: 400,
        success: false,
        message: "Cannot delete event because it has confirmed bookings"
      });
    }
    return sendResponse(res, {
      statusCode: 200,
      success: true,
      message: "Event deleted successfully"
    });
  } catch (error) {
    console.error("Delete Event Error:", error);
    return sendResponse(res, {
      statusCode: 500,
      success: false,
      message: "Failed to delete  event"
    });
  }
};
var eventController = {
  createEventController,
  getAllEvents,
  getSingleEvent,
  updateEvent,
  deleteEvent
};

// src/middleware/auth.ts
var import_jsonwebtoken2 = __toESM(require("jsonwebtoken"), 1);
var auth = (...roles) => {
  return async (req, res, next) => {
    try {
      const authHeader = req.headers.authorization;
      if (!authHeader || !authHeader.startsWith("Bearer ")) {
        return res.status(401).json({
          success: false,
          message: "Unauthorized access!"
        });
      }
      const token = authHeader.split(" ")[1];
      const decoded = import_jsonwebtoken2.default.verify(
        token,
        env_default.jwt_secret
      );
      if (typeof decoded === "string" || !decoded.email) {
        return res.status(401).json({
          success: false,
          message: "Invalid token"
        });
      }
      const result = await pool.query(
        `SELECT id, name, email, role 
         FROM users
         WHERE email = $1`,
        [decoded.email]
      );
      if (result.rows.length === 0) {
        return res.status(404).json({
          success: false,
          message: "User not found"
        });
      }
      const user = result.rows[0];
      if (roles.length > 0 && !roles.includes(user.role)) {
        return res.status(403).json({
          success: false,
          message: "You do not have permission"
        });
      }
      req.User = {
        ...decoded,
        id: user.id,
        email: user.email,
        role: user.role
      };
      next();
    } catch (error) {
      if (error instanceof import_jsonwebtoken2.default.JsonWebTokenError || error instanceof import_jsonwebtoken2.default.TokenExpiredError) {
        return res.status(401).json({
          success: false,
          message: "Invalid or expired token"
        });
      }
      console.error("Authentication error:", error);
      return res.status(500).json({
        success: false,
        message: "Internal server error"
      });
    }
  };
};
var auth_default = auth;

// src/modules/event/event.route.ts
var router2 = (0, import_express2.Router)();
router2.post("/", auth_default("organizer"), eventController.createEventController);
router2.get("/", eventController.getAllEvents);
router2.get("/:id", eventController.getSingleEvent);
router2.patch(
  "/:id",
  auth_default("organizer"),
  eventController.updateEvent
);
router2.delete(
  "/:id",
  auth_default("organizer"),
  eventController.deleteEvent
);
var eventRoute = router2;

// src/modules/booking/booking.router.ts
var import_express3 = require("express");

// src/modules/booking/booking.service.ts
var bookEventTickets = async (data) => {
  const { event_id, attendee_id, tickets_booked } = data;
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const eventResult = await client.query(
      `SELECT id, title, date, location,
              price, available_seats
       FROM events
       WHERE id = $1
       FOR UPDATE`,
      [event_id]
    );
    if (eventResult.rows.length === 0) {
      await client.query("ROLLBACK");
      return { status: "not_found" };
    }
    const event = eventResult.rows[0];
    if (new Date(event.date).getTime() <= Date.now()) {
      await client.query("ROLLBACK");
      return { status: "event_passed" };
    }
    if (Number(event.available_seats) < tickets_booked) {
      await client.query("ROLLBACK");
      return { status: "insufficient_seats" };
    }
    const ticketPrice = Number(event.price);
    if (!Number.isFinite(ticketPrice) || ticketPrice < 0) {
      throw new Error("Invalid event price");
    }
    const total_price = (ticketPrice * tickets_booked).toFixed(2);
    const bookingResult = await client.query(
      `INSERT INTO bookings
       (event_id, attendee_id, tickets_booked, total_price, status)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id, tickets_booked, total_price, status, created_at`,
      [
        event_id,
        attendee_id,
        tickets_booked,
        total_price,
        "confirmed"
      ]
    );
    await client.query(
      `UPDATE events
       SET available_seats = available_seats - $1
       WHERE id = $2`,
      [tickets_booked, event_id]
    );
    await client.query("COMMIT");
    const booking = bookingResult.rows[0];
    return {
      status: "success",
      booking: {
        id: booking.id,
        event: {
          id: event.id,
          title: event.title,
          date: event.date,
          location: event.location
        },
        tickets_booked: booking.tickets_booked,
        total_price: booking.total_price,
        status: booking.status,
        created_at: booking.created_at
      }
    };
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
};
var cancelBooking = async (bookingId, attendeeId) => {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const bookingResult = await client.query(
      `SELECT
         b.id,
         b.event_id,
         b.attendee_id,
         b.tickets_booked,
         b.total_price,
         b.status,
         b.created_at,
         e.date AS event_date
       FROM bookings b
       JOIN events e ON b.event_id = e.id
       WHERE b.id = $1
       FOR UPDATE OF b`,
      [bookingId]
    );
    if (bookingResult.rows.length === 0) {
      await client.query("ROLLBACK");
      return { status: "not_found" };
    }
    const booking = bookingResult.rows[0];
    if (Number(booking.attendee_id) !== attendeeId) {
      await client.query("ROLLBACK");
      return { status: "forbidden" };
    }
    if (booking.status === "cancelled") {
      await client.query("ROLLBACK");
      return { status: "already_cancelled" };
    }
    if (new Date(booking.event_date).getTime() <= Date.now()) {
      await client.query("ROLLBACK");
      return { status: "event_passed" };
    }
    const updateBooking = await client.query(
      `UPDATE bookings
       SET status = 'cancelled',
           updated_at = CURRENT_TIMESTAMP
       WHERE id = $1
       RETURNING
         id,
         event_id,
         attendee_id,
         tickets_booked,
         total_price,
         status,
         created_at,
         updated_at`,
      [bookingId]
    );
    await client.query(
      `UPDATE events
       SET available_seats = available_seats + $1,
           updated_at = CURRENT_TIMESTAMP
       WHERE id = $2`,
      [booking.tickets_booked, booking.event_id]
    );
    await client.query("COMMIT");
    return {
      status: "success",
      booking: updateBooking.rows[0]
    };
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
};
var getAllBookings = async (attendeeId) => {
  const result = await pool.query(
    `SELECT
       b.id,
       json_build_object(
         'id', e.id,
         'title', e.title,
         'date', e.date,
         'location', e.location
       ) AS event,
       b.tickets_booked,
       b.total_price,
       b.status,
       b.created_at
     FROM bookings b
     JOIN events e ON b.event_id = e.id
     WHERE b.attendee_id = $1
     ORDER BY b.created_at DESC`,
    [attendeeId]
  );
  return result.rows;
};
var bookingService = {
  bookEventTickets,
  cancelBooking,
  getAllBookings
};

// src/modules/booking/booking.controller.ts
var bookEventTickets2 = async (req, res) => {
  try {
    const attendeeId = req.User?.id;
    const { event_id, tickets_booked } = req.body || {};
    if (!Number.isInteger(event_id) || event_id <= 0) {
      return sendResponse(res, {
        statusCode: 400,
        success: false,
        message: "Valid event ID is required"
      });
    }
    if (!Number.isInteger(tickets_booked) || tickets_booked <= 0) {
      sendResponse(res, {
        statusCode: 400,
        success: false,
        message: "Tickets booked must be a positive integer"
      });
    }
    const result = await bookingService.bookEventTickets({
      event_id,
      attendee_id: Number(attendeeId),
      tickets_booked
    });
    if (result.status === "not_found") {
      return sendResponse(res, {
        statusCode: 404,
        success: false,
        message: "Event not found"
      });
    }
    if (result.status === "event_passed") {
      return sendResponse(res, {
        statusCode: 400,
        success: false,
        message: "Cannot book tickets for an event that has already passed"
      });
    }
    if (result.status === "insufficient_seats") {
      return sendResponse(res, {
        statusCode: 400,
        success: false,
        message: "Slod out or insufficient available seats"
      });
    }
    return sendResponse(res, {
      statusCode: 201,
      success: true,
      message: "Bookings retrieved successfullly",
      data: result.booking
    });
  } catch (error) {
    return sendResponse(res, {
      statusCode: 500,
      success: false,
      message: "Failed to book event tickets"
    });
  }
};
var cancelBooking2 = async (req, res) => {
  try {
    const attendeeId = req.User?.id;
    if (!attendeeId) {
      return sendResponse(res, {
        statusCode: 401,
        success: false,
        message: "Uahuthorized. Please login first"
      });
    }
    const bookingId = Number(req.params.id);
    if (!Number.isInteger(bookingId) || bookingId <= 0) {
      return sendResponse(res, {
        statusCode: 400,
        success: false,
        message: "Vaild booking Id is required"
      });
    }
    const result = await bookingService.cancelBooking(
      bookingId,
      Number(attendeeId)
    );
    if (result.status === "not_found") {
      return sendResponse(res, {
        statusCode: 404,
        success: false,
        message: "Booking not found"
      });
    }
    if (result.status === "forbidden") {
      return sendResponse(res, {
        statusCode: 403,
        success: false,
        message: "You are not allowed to cancel this booking"
      });
    }
    if (result.status === "already_cancelled") {
      return sendResponse(res, {
        statusCode: 409,
        success: false,
        message: "Booking is already cancelled"
      });
    }
    if (result.status === "event_passed") {
      return sendResponse(res, {
        statusCode: 400,
        success: false,
        message: "Cannot cancel booking after event has started"
      });
    }
    return sendResponse(res, {
      statusCode: 200,
      success: true,
      message: "Booing Cancelled Successfully",
      data: result.booking
    });
  } catch (error) {
    return sendResponse(res, {
      statusCode: 500,
      success: false,
      message: "Failed to cancel booking"
    });
  }
};
var getAllBookings2 = async (req, res) => {
  try {
    const attendeeId = req.User?.id;
    if (!attendeeId) {
      return sendResponse(res, {
        statusCode: 401,
        success: false,
        message: "Unauthorized. Please login first"
      });
    }
    const result = await bookingService.getAllBookings(
      Number(attendeeId)
    );
    return sendResponse(res, {
      statusCode: 200,
      success: true,
      message: "Booking retrieved successfully",
      data: result
    });
  } catch (error) {
    return sendResponse(res, {
      statusCode: 500,
      success: false,
      message: "Failed to retrieve bookings"
    });
  }
};
var booking_controller_default = {
  bookEventTickets: bookEventTickets2,
  cancelBooking: cancelBooking2,
  getAllBookings: getAllBookings2
};

// src/modules/booking/booking.router.ts
var router3 = (0, import_express3.Router)();
router3.post(
  "/",
  auth_default("attendee", "organizer"),
  booking_controller_default.bookEventTickets
);
router3.patch(
  "/:id/cancel",
  auth_default("attendee", "organizer"),
  booking_controller_default.cancelBooking
);
router3.get(
  "/",
  auth_default("attendee", "organizer"),
  booking_controller_default.getAllBookings
);
var bookingRouter = router3;

// src/app.ts
var app = (0, import_express4.default)();
app.use(import_express4.default.json());
initDB();
app.get("/", (req, res) => {
  res.status(200).json({
    success: true,
    message: "EventHive API is running"
  });
});
app.use("/api/v1/auth", authRoute);
app.use("/api/v1/events", eventRoute);
app.use("/api/v1/bookings", bookingRouter);
var app_default = app;

// src/server.ts
import_dotenv2.default.config();
var PORT = process.env.PORT || 5e3;
app_default.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
//# sourceMappingURL=server.cjs.map