
import { pool } from "../../config/db.js";
import { BookingData } from "./booking.interface.js";



// const bookEventTickets = async (data: BookingData) => {
//   const { event_id, attendee_id, tickets_booked } = data;

//   const client = await pool.connect();

//   try {
//     await client.query("BEGIN");

    
//     const eventResult = await client.query(
//       `SELECT id, title, date, location,
//               price, available_seats
//        FROM events
//        WHERE id = $1
//        FOR UPDATE`,
//       [event_id]
//     );

  
//     if (eventResult.rows.length === 0) {
//       await client.query("ROLLBACK");
//       return { status: "not_found" as const };
//     }

//     const event = eventResult.rows[0];


//     if (new Date(event.date).getTime() <= Date.now()) {
//       await client.query("ROLLBACK");
//       return { status: "event_passed" as const };
//     }

  
//     if (Number(event.available_seats) < tickets_booked) {
//       await client.query("ROLLBACK");
//       return { status: "insufficient_seats" as const };
//     }

   
//   const ticketPrice = Number(event.price);

// if (!Number.isFinite(ticketPrice) || ticketPrice < 0) {
//   throw new Error("Invalid event price");
// }

// const total_price = (ticketPrice * tickets_booked).toFixed(2);
  
//     const bookingResult = await client.query(
//       `INSERT INTO bookings
//        (event_id, attendee_id, tickets_booked, total_price, status)
//        VALUES ($1, $2, $3, $4, $5)
//        RETURNING id, tickets_booked, total_price, status, created_at`,
//       [
//         event_id,
//         attendee_id,
//         tickets_booked,
//         total_price,
//         "confirmed",
//       ]
//     );

  
//     await client.query(
//       `UPDATE events
//        SET available_seats = available_seats - $1
//        WHERE id = $2`,
//       [tickets_booked, event_id]
//     );


//     await client.query("COMMIT");

//     const booking = bookingResult.rows[0];

//     return {
//       status: "success" as const,
//       booking: {
//         id: booking.id,
//         event: {
//           id: event.id,
//           title: event.title,
//           date: event.date,
//           location: event.location,
//         },
//         tickets_booked: booking.tickets_booked,
//         total_price: booking.total_price,
//         status: booking.status,
//         created_at: booking.created_at,
//       },
//     };

//   } catch (error) {
//     await client.query("ROLLBACK");
//     throw error;

//   } finally {
//     client.release();
//   }
// };


const bookEventTickets = async (data: BookingData) => {
  const { event_id, attendee_id, tickets_booked } = data;

  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const eventResult = await client.query(
      `SELECT id, date, price, available_seats
       FROM events
       WHERE id = $1
       FOR UPDATE`,
      [event_id]
    );

    if (eventResult.rows.length === 0) {
      await client.query("ROLLBACK");
      return { status: "not_found" as const };
    }

    const event = eventResult.rows[0];

    if (new Date(event.date).getTime() <= Date.now()) {
      await client.query("ROLLBACK");
      return { status: "event_passed" as const };
    }

    if (Number(event.available_seats) < tickets_booked) {
      await client.query("ROLLBACK");
      return { status: "insufficient_seats" as const };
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
       RETURNING id, event_id, attendee_id,
                 tickets_booked, total_price,
                 status, created_at, updated_at`,
      [
        event_id,
        attendee_id,
        tickets_booked,
        total_price,
        "confirmed",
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
      status: "success" as const,
      booking,
    };

  } catch (error) {
    await client.query("ROLLBACK");
    throw error;

  } finally {
    client.release();
  }
};

const cancelBooking = async (
  bookingId: number,
  attendeeId: number
) => {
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
      return { status: "not_found" as const };
    }

    const booking = bookingResult.rows[0];

   
    if (Number(booking.attendee_id) !== attendeeId) {
      await client.query("ROLLBACK");
      return { status: "forbidden" as const };
    }

  
    if (booking.status === "cancelled") {
      await client.query("ROLLBACK");
      return { status: "already_cancelled" as const };
    }

    if (new Date(booking.event_date).getTime() <= Date.now()) {
      await client.query("ROLLBACK");
      return { status: "event_passed" as const };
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
      status: "success" as const,
      booking: updateBooking.rows[0],
    };

  } catch (error) {
    await client.query("ROLLBACK");
    throw error;

  } finally {
    client.release();
  }
};

const getAllBookings = async (attendeeId: number) => {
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

export const bookingService = {
  bookEventTickets,
  cancelBooking,
  getAllBookings
};
