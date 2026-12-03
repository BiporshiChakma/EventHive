
import { Request, Response } from "express";
import { bookingService } from "./booking.service.js";


const bookEventTickets = async (req: Request, res: Response) => {
  try {
   
    const attendeeId = req.User?.id;


    const { event_id, tickets_booked } = req.body || {};

      console.log("eventId",event_id)
    if (
      !Number.isInteger(event_id) ||
      event_id <= 0
    ) {
      return res.status(400).json({
        success: false,
        message: "Valid event ID is required",// erreventId undefined
      });
    }


    if (
      !Number.isInteger(tickets_booked) ||
      tickets_booked <= 0
    ) {
      return res.status(400).json({
        success: false,
        message: "Tickets booked must be a positive integer",
      });
    }


    const result = await bookingService.bookEventTickets({
      event_id,
      attendee_id: Number(attendeeId),
      tickets_booked,
    });

    
    if (result.status === "not_found") {
      return res.status(404).json({
        success: false,
        message: "Event not found",
      });
    }

 

    if (result.status === "event_passed") {
      return res.status(400).json({
        success: false,
        message: "Cannot book tickets for an event that has already passed",
      });
    }

    if (result.status === "insufficient_seats") {
      return res.status(400).json({
        success: false,
        message: "Sold out or insufficient available seats",
      });
    }

    return res.status(201).json({
      success: true,
      message: "Bookings retrieved successfully",
      data: result.booking,
    });

  } catch (error) {
    console.error("Book Event Tickets Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to book event tickets",
    });
  }
};


const cancelBooking = async (req: Request, res: Response) => {
  try {
    
    const attendeeId = req.User?.id;

    if (!attendeeId) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized. Please login first",
      });
    }

   
    const bookingId = Number(req.params.id);

    if (!Number.isInteger(bookingId) || bookingId <= 0) {
      return res.status(400).json({
        success: false,
        message: "Valid booking ID is required",
      });
    }

    const result = await bookingService.cancelBooking(
      bookingId,
      Number(attendeeId)
    );

    if (result.status === "not_found") {
      return res.status(404).json({
        success: false,
        message: "Booking not found",
      });
    }

    if (result.status === "forbidden") {
      return res.status(403).json({
        success: false,
        message: "You are not allowed to cancel this booking",
      });
    }

    if (result.status === "already_cancelled") {
      return res.status(409).json({
        success: false,
        message: "Booking is already cancelled",
      });
    }

    if (result.status === "event_passed") {
      return res.status(400).json({
        success: false,
        message: "Cannot cancel booking after event has started",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Booking cancelled successfully",
      data: result.booking,
    });

  } catch (error) {
    console.error("Cancel Booking Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to cancel booking",
    });
  }
};

const getAllBookings = async (req: Request, res: Response) => {
  try {
    const attendeeId = req.User?.id;

    if (!attendeeId) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized. Please login first",
      });
    }

    const result = await bookingService.getAllBookings(
      Number(attendeeId)
    );

    return res.status(200).json({
      success: true,
      message: "Bookings retrieved successfully",
      data: result,
    });

  } catch (error) {
    console.error("Get All Bookings Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve bookings",
    });
  }
};


export default {
  bookEventTickets,
  cancelBooking,
  getAllBookings
};
