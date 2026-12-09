import { pool } from "../../db";
import { AppError } from "../../utils/AppError"; // Adjust path to match your AppError import

interface IBookEventPayload {
  event_id: number;
  tickets_booked: number;
}

const isInvalidInt = (val: unknown): boolean => {
  return typeof val !== "number" || !Number.isInteger(val) || val < 1;
};

const bookEvent = async (userId: number, payload: IBookEventPayload) => {
  // 1. Validate Request Body
  if (!payload || typeof payload !== "object") {
    throw new AppError(400, "Validation failure");
  }

  const { event_id, tickets_booked } = payload;

  if (isInvalidInt(event_id) || isInvalidInt(tickets_booked)) {
    throw new AppError(400, "Validation failure");
  }

  // 2. Start a transaction for atomic seat decrement + booking creation
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    // Lock the event row to prevent race conditions (overbooking)
    const eventRes = await client.query(
      `SELECT id, organizer_id, date, available_seats, price 
       FROM events 
       WHERE id = $1 
       FOR UPDATE`,
      [event_id]
    );

    // Rule: Find event by event_id -> 404
    if (eventRes.rowCount === 0) {
      throw new AppError(404, "Event not found");
    }

    const event = eventRes.rows[0];

    // Rule: Organizers cannot book their own events -> 403
    if (event.organizer_id === userId) {
      throw new AppError(403, "Organizers cannot book their own events");
    }

    // Rule: Event date has already passed -> 400
    if (new Date(event.date).getTime() <= Date.now()) {
      throw new AppError(400, "Event has already passed");
    }

    // Rule: Check available_seats >= tickets_booked -> 400
    if (event.available_seats < tickets_booked) {
      throw new AppError(400, "Insufficient seats available");
    }

    // Rule: Calculate total_price = event.price * tickets_booked
    const totalPrice = (Number(event.price) * tickets_booked).toFixed(2);

    // Rule: Decrement available_seats on the event
    await client.query(
      `UPDATE events 
       SET available_seats = available_seats - $1, updated_at = NOW() 
       WHERE id = $2`,
      [tickets_booked, event_id]
    );

    // Rule: Insert booking record with status 'confirmed'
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



const getUserBookings = async (userId: number) => {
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
      location: row.event_location,
    },
    tickets_booked: row.tickets_booked,
    total_price: row.total_price,
    status: row.status,
    created_at: row.created_at,
  }));
};



const cancelBooking = async (userId: number, bookingId: number) => {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    // Lock the booking row to prevent duplicate concurrent cancellations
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

    // Rule 1a: Booking does not exist -> 404
    if (bookingRes.rowCount === 0) {
      throw new AppError(404, "Booking not found");
    }

    const booking = bookingRes.rows[0];

    // Rule 1b: Booking belongs to another user -> 403
    if (booking.attendee_id !== userId) {
      throw new AppError(403, "Booking belongs to another user");
    }

    // Rule 2: Already cancelled -> 409
    if (booking.status === "cancelled") {
      throw new AppError(409, "Booking is already cancelled");
    }

    // Rule 3: Event date has already passed -> 400
    if (new Date(booking.event_date).getTime() <= Date.now()) {
      throw new AppError(400, "Event has already started or passed");
    }

    // Rule 4a: Update booking status to 'cancelled'
    const updatedBookingRes = await client.query(
      `UPDATE bookings
       SET status = 'cancelled', updated_at = NOW()
       WHERE id = $1
       RETURNING id, event_id, attendee_id, tickets_booked, total_price, status, created_at, updated_at`,
      [bookingId]
    );

    // Rule 4b: Add tickets_booked back to event's available_seats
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


export const bookingService = {
  bookEvent,
  getUserBookings,
  cancelBooking
};
