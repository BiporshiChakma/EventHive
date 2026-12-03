import express, { Request, Response, NextFunction } from "express";
import { initDB } from "./config/db.js";
import { authRoute } from "./modules/auth/auth.route.js";
import { eventRoute } from "./modules/event/event.route.js";
import { bookingRouter } from "./modules/booking/booking.router.js";
// ...routes

const app = express();
app.use(express.json());

let dbReady: Promise<void> | null = null;
app.use(async (req, res, next) => {
  try {
    dbReady ??= initDB();
    await dbReady;
    next();
  } catch (err) {
    dbReady = null; // retry on next request
    next(err);
  }
});

app.get("/", (req, res) => {
  res.status(200).json({ success: true, message: "EventHive API is running" });
});

app.use("/api/v1/auth", authRoute);
app.use("/api/v1/events", eventRoute);
app.use("/api/v1/bookings", bookingRouter);

// error handler, must be last
app.use((err: any, req: Request, res: Response, next: NextFunction) => {
  console.error(err);
  res.status(500).json({ success: false, message: err.message });
});

export default app;