import { pool } from "../../db";
import { AppError } from "../../utils/AppError";

const isValidPrice = (price: unknown): price is number => {
  return (
    typeof price === "number" &&
    price >= 0 
  );
};

const create = async (payload:any) => {

    const {title, description, category,date,location,total_seats,price} = payload;
    

      if(!title || !description|| !category || !date || !location || (!total_seats || total_seats < 1) || !(price >=0)){
        throw new AppError(400,"validation failure");
      }      
      const organizer_id = 1;
      const result = await pool.query(
        `
        INSERT INTO events (title, description, category,date,location,total_seats,available_seats,price,organizer_id)
        VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING title, description, category,date,location,total_seats,available_seats,price,organizer_id, created_at, updated_at
        `,
        [title, description, category,date,location,total_seats,total_seats,price,organizer_id]
      );

      return result;  
};

const getAll = async (search?: string | undefined) => {
  let result;

  if (search === undefined) {
    console.log("undfnd")
    result = await pool.query('SELECT * FROM events ORDER BY created_at DESC, id DESC');
  } else {
    console.log(search)
    result = await pool.query(
      'SELECT * FROM events WHERE title ILIKE $1 OR description ILIKE $1 ORDER BY created_at DESC, id DESC',
      [`%${search}%`]
    );
  }
  console.log(result.rows);

  return result.rows;
};



export const eventsService = {
    create,
    getAll
}