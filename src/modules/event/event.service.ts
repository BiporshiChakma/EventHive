import { pool } from "../../config/db.js";


type EventUpdateData = {
  title?: string;
  description?: string;
  category?: string;
  date?: string;
  location?: string;
  total_seats?: number;
  price?: number;
};

interface CreateEventInput {
  title: string;
  description: string;
  category: string;
  date: string;
  location: string;
  total_seats: number;
  price: number;
}

const createEvent = async (
  payload: CreateEventInput,
  organizerId: number
) => {
  const {
    title,
    description,
    category,
    date,
    location,
    total_seats,
    price,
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
      organizerId,
    ]
  );

  return result.rows[0];
};

const getAllEventsFromDB = async (search?: string) => {
  let query = `
    SELECT *
    FROM events
  `;

  const values: string[] = [];

 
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

const getSingleEventFromDB = async (id: number) => {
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

const updateEventInDB = async (
  id: number,
  organizerId: number,
  updateData: EventUpdateData
) => {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    // 1. Check event existence and lock the event row
    const eventResult = await client.query(
      `SELECT * FROM events WHERE id = $1 FOR UPDATE`,
      [id]
    );

    if (eventResult.rows.length === 0) {
      await client.query("ROLLBACK");
      return { status: "not_found" };
    }

    const event = eventResult.rows[0];

    // 2. Check event ownership
    if (event.organizer_id !== organizerId) {
      await client.query("ROLLBACK");
      return { status: "forbidden" };
    }

    // 3. Calculate available seats when total_seats is updated
    if (updateData.total_seats !== undefined) {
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
          sold,
        };
      }

      updateData = {
        ...updateData,
        // Recalculate available seats
      };
    }

    // 4. Build dynamic UPDATE query
    const allowedFields: Record<string, string> = {
      title: "title",
      description: "description",
      category: "category",
      date: "date",
      location: "location",
      total_seats: "total_seats",
      price: "price",
    };

    const fields = Object.keys(updateData).filter(
      (key) => allowedFields[key] !== undefined
    );

    const values: unknown[] = [];
    const setClauses: string[] = [];

    fields.forEach((field) => {
      values.push(updateData[field as keyof EventUpdateData]);

      setClauses.push(
        `${allowedFields[field]} = $${values.length}`
      );
    });

    // 5. Update available seats if total_seats changes
    if (updateData.total_seats !== undefined) {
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

    // 6. Update timestamp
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
      event: result.rows[0],
    };

  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
};


const deleteEventFromDB = async (
  id: number,
  organizerId: number
) => {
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
      return { status: "not_found" as const };
    }

    const event = eventResult.rows[0];

    
    if (Number(event.organizer_id) !== organizerId) {
      await client.query("ROLLBACK");
      return { status: "forbidden" as const };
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
        status: "has_confirmed_bookings" as const,
      };
    }

   
    await client.query(
      `DELETE FROM events WHERE id = $1`,
      [id]
    );

    await client.query("COMMIT");

    return { status: "success" as const };

  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
};



export const eventService = {
    createEvent,
    getAllEventsFromDB,
    getSingleEventFromDB,
    updateEventInDB, 
    deleteEventFromDB,
};
