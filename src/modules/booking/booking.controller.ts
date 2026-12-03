
import { Request, Response } from "express";
import { bookingService } from "./booking.service.js";
import { sendResponse } from "../../utlis/sendResponse.js";


const bookEventTickets = async (req: Request, res: Response) => {
  try {
   
    const attendeeId = req.User?.id;


    const { event_id, tickets_booked } = req.body || {};

      
    if (
      !Number.isInteger(event_id) ||
      event_id <= 0
    ) {
  
      return sendResponse(res, {
  statusCode: 400,
  success: false,
  message: "Valid event ID is required",
  
});
    }


    if (
      !Number.isInteger(tickets_booked) ||
      tickets_booked <= 0
    ) {
      
      sendResponse(res, {
  statusCode: 400,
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
     
      return sendResponse(res, {
  statusCode: 404,
  success: false,
  message: "Event not found",

});
    }

 

    if (result.status === "event_passed") {

         return sendResponse(res, {
  statusCode: 400,
  success: false,
  message: "Cannot book tickets for an event that has already passed",

});
    }

    if (result.status === "insufficient_seats") {
     
         return sendResponse(res, {
  statusCode: 400,
  success: false,
  message: "Slod out or insufficient available seats",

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
  message: "Failed to book event tickets",

});
  }
};


const cancelBooking = async (req: Request, res: Response) => {
  try {
    
    const attendeeId = req.User?.id;

    if (!attendeeId) {

         return sendResponse(res, {
  statusCode: 401,
  success: false,
  message: "Uahuthorized. Please login first",

});
    }

   
    const bookingId = Number(req.params.id);

    if (!Number.isInteger(bookingId) || bookingId <= 0) {
      // return res.status(400).json({
      //   success: false,
      //   message: "Valid booking ID is required",
      // });
         return sendResponse(res, {
  statusCode: 400,
  success: false,
  message: "Vaild booking Id is required",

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
  message: "Booking not found",

});
    }

    if (result.status === "forbidden") {
   
         return sendResponse(res, {
  statusCode: 403,
  success: false,
  message: "You are not allowed to cancel this booking",

});
    }

    if (result.status === "already_cancelled") {
    
         return sendResponse(res, {
  statusCode: 409,
  success: false,
  message: "Booking is already cancelled",

});
    }

    if (result.status === "event_passed") {
      
         return sendResponse(res, {
  statusCode: 400,
  success: false,
  message: "Cannot cancel booking after event has started",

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
  message: "Failed to cancel booking",

});
  }
};

const getAllBookings = async (req: Request, res: Response) => {
  try {
    const attendeeId = req.User?.id;

    if (!attendeeId) {
   
         return sendResponse(res, {
  statusCode: 401,
  success: false,
  message: "Unauthorized. Please login first",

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
  message: "Failed to retrieve bookings",

});
  }
};


export default {
  bookEventTickets,
  cancelBooking,
  getAllBookings
};
