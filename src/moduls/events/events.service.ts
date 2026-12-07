import { request } from "http";
import { pool } from "../../db";
import { AppError } from "../../utils/AppError";
import type { IAuthUser } from "../../types";


// Create New Event
const create = async (user:IAuthUser,payload:any) => {

    const {title, description, category,date,location,total_seats,price} = payload;    

      if(!title || !description|| !category || !date || !location || (!total_seats || total_seats < 1) || !(price >=0)){
        throw new AppError(400,"validation failure");
      }      
      const organizer_id = user.id;
      const result = await pool.query(
        `
        INSERT INTO events (title, description, category,date,location,total_seats,available_seats,price,organizer_id)
        VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING id, title, description, category,date,location,total_seats,available_seats,price,organizer_id, created_at, updated_at
        `,
        [title, description, category,date,location,total_seats,total_seats,price,organizer_id]
      );

      return result;  
};


// Get All Events
const getAll = async (search?: string | undefined) => {
  let result;

  if (search === undefined) {
    console.log(`Type of Search is: ${typeof search}`)
    result = await pool.query('SELECT * FROM events ORDER BY created_at DESC, id DESC');
  } else {
    result = await pool.query(
      'SELECT * FROM events WHERE title ILIKE $1 OR description ILIKE $1 ORDER BY created_at DESC, id DESC',
      [`%${search}%`]
    );
  }

  return result.rows;
};


// Get Single Event
const getSingle = async (id:string) => {

  const numericId = Number(id);
  if (!id || !Number.isInteger(numericId) || numericId <= 0) {
    throw new AppError(400, "invalid id");
  }

  const result = await pool.query(`SELECT e.*, json_build_object('id', u.id, 'name', u.name,'email', u.email) AS organizer FROM events e 
    LEFT JOIN users u ON u.id = e.organizer_id WHERE e.id = $1`,[numericId]);  

  if(result.rowCount === 0){
    throw new AppError(404,"event not found");
  }

  return result.rows[0];
};


// Update Event
interface IUserUpdate {
  title?:string;
  description?:string; 
  category?:string;
  date?:string;
  location?:string;
  total_seats?:number;
  price?:number;
}
const isInvalidStr = (val: unknown): boolean => {
  if (val === undefined) return false; // Optional in PATCH
  return typeof val !== 'string' || val.trim().length === 0;
};

const isInvalidInt = (val: unknown): boolean => {
  if (val === undefined) return false;
  return typeof val !== 'number' || !Number.isInteger(val) || val < 1;
};

const isInvalidPrice = (val: unknown): boolean => {
  if (val === undefined) return false;
  return typeof val !== 'number' || Number.isNaN(val) || val < 0;
};

const isInvalidDate = (val: unknown): boolean => {
  if (val === undefined) return false;
  if (typeof val !== 'string' || val.trim().length === 0) return true;
  return Number.isNaN(new Date(val).getTime());
};


const update = async (eventId: number, user: IAuthUser, payload: IUserUpdate) => {
  if (!payload || typeof payload !== 'object') {
    throw new AppError(400, 'Request body cannot be empty');
  }

  const { title, description, category, date, location, total_seats, price } = payload;

  if (
    title === undefined &&
    description === undefined &&
    category === undefined &&
    date === undefined &&
    location === undefined &&
    total_seats === undefined &&
    price === undefined
  ) {
    throw new AppError(400, 'At least one valid updatable field is required');
  }

  if (
    isInvalidStr(title) ||
    isInvalidStr(description) ||
    isInvalidStr(category) ||
    isInvalidStr(location) ||
    isInvalidDate(date) ||
    isInvalidInt(total_seats) ||
    isInvalidPrice(price)
  ) {
    throw new AppError(400, 'Validation failure');
  }

  const eventRes = await pool.query(
    `SELECT id, organizer_id FROM events WHERE id = $1`,
    [eventId]
  );

  if (eventRes.rowCount === 0) {
    throw new AppError(404, 'Event not found');
  }

  if (eventRes.rows[0].organizer_id !== user.id) {
    throw new AppError(403, 'Forbidden: You are not the organizer of this event');
  }

  let newAvailableSeats: number | null = null;

  if (total_seats !== undefined) {
    const soldRes = await pool.query(
      `SELECT COALESCE(SUM(tickets_booked), 0)::int AS sold 
       FROM bookings 
       WHERE event_id = $1 AND status = 'confirmed'`,
      [eventId]
    );

    const soldTickets: number = soldRes.rows[0].sold;
    newAvailableSeats = total_seats - soldTickets;

    if (newAvailableSeats < 0) {
      throw new AppError(400, 'total_seats cannot be less than confirmed tickets already sold');
    }
  }

  const result = await pool.query(
    `
    UPDATE events SET 
      title = COALESCE($1, title), 
      description = COALESCE($2, description), 
      category = COALESCE($3, category),
      date = COALESCE($4, date),
      location = COALESCE($5, location),
      total_seats = COALESCE($6, total_seats),
      available_seats = COALESCE($7, available_seats),
      price = COALESCE($8, price),
      updated_at = NOW()
    WHERE id = $9 AND organizer_id = $10
    RETURNING id, title, description, category, date, location, total_seats, available_seats, price, organizer_id, created_at, updated_at
    `,
    [
      title ?? null,
      description ?? null,
      category ?? null,
      date ?? null,
      location ?? null,
      total_seats ?? null,
      newAvailableSeats,
      price ?? null,
      eventId,
      user.id,
    ]
  );

  return result.rows[0];
};

const remove = async (eventId: number, user: IAuthUser) => {

  const eventRes = await pool.query(
    `SELECT id, organizer_id FROM events WHERE id = $1`,
    [eventId]
  );

  if (eventRes.rowCount === 0) {
    throw new AppError(404, 'Event not found');
  }

  if (eventRes.rows[0].organizer_id !== user.id) {
    throw new AppError(403, 'Forbidden: You are not the organizer of this event');
  }

  
  const confirmedRes = await pool.query(
    `SELECT 1 FROM bookings WHERE event_id = $1 AND status = 'confirmed' LIMIT 1`,
    [eventId]
  );

  if (confirmedRes.rowCount && confirmedRes.rowCount > 0) {
    throw new AppError(400, 'Cannot delete event with confirmed bookings');
  }

  await pool.query(
    `DELETE FROM events WHERE id = $1 AND organizer_id = $2`,
    [eventId, user.id]
  );

  return null;
};


export const eventsService = {
    create,
    getAll,
    getSingle,
    update,
    remove
}