import express from "express";
// import cors from "cors";
import { initDB } from "./config/db.js";
import { authRoute } from "./modules/auth/auth.route.js";
import { eventRoute } from "./modules/event/event.route.js";
import { bookingService } from "./modules/booking/booking.service.js";
import { bookingRouter } from "./modules/booking/booking.router.js";

const app = express();

// app.use(cors());
app.use(express.json());
initDB();
app.get("/", (req, res) => {
    res.status(200).json({
        success: true,
        message: "EventHive API is running"
    });
});

app.use("/api/v1/auth", authRoute);
app.use("/api/v1/events", eventRoute);
app.use("/api/v1/bookings",bookingRouter)


export default app; 