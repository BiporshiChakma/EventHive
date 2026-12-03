
import { Router } from "express";
import bookingController from "./booking.controller.js";
import auth from "../../middleware/auth.js";


const router = Router();

router.post(
  "/",
  auth("attendee", "organizer"),
 bookingController.bookEventTickets
);
router.patch(
  "/:id/cancel", auth("attendee", "organizer"),
bookingController.cancelBooking
);

router.get("/",
   auth("attendee", "organizer"),
   bookingController.getAllBookings
)

export const bookingRouter = router;
