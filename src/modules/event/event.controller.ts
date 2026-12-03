
import type { Request, Response } from "express";
import { eventService } from "./event.service.js";



const createEventController = async (
  req: Request,
  res: Response
) => {
  try {
    const {
      title,
      description,
      category,
      date,
      location,
      total_seats,
      price,
    } = req.body;


    if (
      !title ||
      !description ||
      !category ||
      !date ||
      !location ||
      total_seats === undefined ||
      price === undefined
    ) {
      return res.status(400).json({
        success: false,
        message: "All fields are required",
      });
    }


    if (
      typeof title !== "string" ||
      typeof description !== "string" ||
      typeof category !== "string" ||
      typeof location !== "string" ||
      !title.trim() ||
      !description.trim() ||
      !category.trim() ||
      !location.trim() ||
      typeof date !== "string" ||
      !Number.isFinite(Date.parse(date)) ||
      !Number.isInteger(total_seats) ||
      total_seats <= 0 ||
      typeof price !== "number" ||
      !Number.isFinite(price) ||
      price < 0
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid event information",
      });
    }

  
    const organizerId = req.User?.id;

    if (!organizerId) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized access",
      });
    }


    const event = await eventService.createEvent (
      {
        title: title.trim(),
        description: description.trim(),
        category: category.trim(),
        date,
        location: location.trim(),
        total_seats,
        price,
      },
      organizerId
    );

    return res.status(201).json({
      success: true,
      message: "Event created successfully",
      data: event,
    });

  } catch (error) {
    console.error("Create event error:", error);

    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

const getAllEvents = async (req: Request, res: Response) => {
  try {
    const search = req.query.search as string | undefined;

    const events = await eventService.getAllEventsFromDB(search);

    return res.status(200).json({
      success: true,
      message: "Events retrieved successfully",
      data: events,
    });

  } catch (error) {
    console.error("Get All Events Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve events",
    });
  }
};


const getSingleEvent = async (req: Request, res: Response) => {
  try {
    const id = Number(req.params.id);

    // Validate ID
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid event ID",
      });
    }

    const event = await eventService.getSingleEventFromDB(id);

    // Check event existence
    if (!event) {
      return res.status(404).json({
        success: false,
        message: "Event not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Event retrieved successfully",
      data: event,
    });
  } catch (error) {
    console.error(error);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve event",
    });
  }
};

const updateEvent = async (req: Request, res: Response) => {
  try {
    const id = Number(req.params.id);
    const organizerId = req.User?.id;

    // 1. Validate event ID
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid event ID",
      });
    }

    // 2. Validate request body
    const {
      title,
      description,
      category,
      date,
      location,
      total_seats,
      price,
    } = req.body;

    const updateData: Record<string, unknown> = {};

    const allowedFields = [
      "title",
      "description",
      "category",
      "date",
      "location",
      "total_seats",
      "price",
    ];

    // Reject empty body
    if (!req.body || Object.keys(req.body).length === 0) {
      return res.status(400).json({
        success: false,
        message: "At least one field is required",
      });
    }

    // Reject unsupported fields
    const invalidFields = Object.keys(req.body).filter(
      (field) => !allowedFields.includes(field)
    );

    if (invalidFields.length > 0) {
      return res.status(400).json({
        success: false,
        message: `Invalid fields: ${invalidFields.join(", ")}`,
      });
    }

    // 3. Validate individual fields
    if (title !== undefined) {
      if (typeof title !== "string" || !title.trim()) {
        return res.status(400).json({
          success: false,
          message: "Title must be a non-empty string",
        });
      }
      updateData.title = title.trim();
    }

    if (description !== undefined) {
      if (typeof description !== "string" || !description.trim()) {
        return res.status(400).json({
          success: false,
          message: "Description must be a non-empty string",
        });
      }
      updateData.description = description.trim();
    }

    if (category !== undefined) {
      if (typeof category !== "string" || !category.trim()) {
        return res.status(400).json({
          success: false,
          message: "Category must be a non-empty string",
        });
      }
      updateData.category = category.trim();
    }

    if (date !== undefined) {
      if (
        typeof date !== "string" ||
        !date.trim() ||
        Number.isNaN(Date.parse(date))
      ) {
        return res.status(400).json({
          success: false,
          message: "Invalid event date",
        });
      }
      updateData.date = date;
    }

    if (location !== undefined) {
      if (typeof location !== "string" || !location.trim()) {
        return res.status(400).json({
          success: false,
          message: "Location must be a non-empty string",
        });
      }
      updateData.location = location.trim();
    }

    if (total_seats !== undefined) {
      if (!Number.isInteger(total_seats) || total_seats <= 0) {
        return res.status(400).json({
          success: false,
          message: "Total seats must be a positive integer",
        });
      }
      updateData.total_seats = total_seats;
    }

    if (price !== undefined) {
      if (
        typeof price !== "number" ||
        !Number.isFinite(price) ||
        price < 0
      ) {
        return res.status(400).json({
          success: false,
          message: "Price must be a non-negative number",
        });
      }
      updateData.price = price;
    }

    // 4. Call service
    const result = await eventService.updateEventInDB(
      id,
      organizerId!,
      updateData
    );

    // 5. Handle service results
    if (result.status === "not_found") {
      return res.status(404).json({
        success: false,
        message: "Event not found",
      });
    }

    if (result.status === "forbidden") {
      return res.status(403).json({
        success: false,
        message: "You are not authorized to update this event",
      });
    }

    if (result.status === "seats_exceeded") {
      return res.status(400).json({
        success: false,
        message: `Total seats cannot be less than tickets already sold (${result.sold})`,
      });
    }

    return res.status(200).json({
      success: true,
      message: "Event updated successfully",
      data: result.event,
    });

  } catch (error) {
    console.error("Update Event Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to update event",
    });
  }
};
const deleteEvent = async (req: Request, res: Response) => {
  try {

    const id = Number(req.params.id);

   
    const organizerId = req.User?.id;

  
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid event ID",
      });
    }

    
    const result = await eventService.deleteEventFromDB(
      id,
      organizerId!
    );


    if (result.status === "not_found") {
      return res.status(404).json({
        success: false,
        message: "Event not found",
      });
    }

  
    if (result.status === "forbidden") {
      return res.status(403).json({
        success: false,
        message: "You are not authorized to delete this event",
      });
    }

  
    if (result.status === "has_confirmed_bookings") {
      return res.status(400).json({
        success: false,
        message: "Cannot delete event because it has confirmed bookings",
      });
    }

   
    return res.status(200).json({
      success: true,
      message: "Event deleted successfully",
      data: null,
    });

  } catch (error) {
    console.error("Delete Event Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to delete event",
    });
  }
};



export const eventController = {
    createEventController,
    getAllEvents,
    getSingleEvent,
    updateEvent,
    deleteEvent
};
