import { request } from "http";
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



export const eventsService = {
    create,
    getAll,
    getSingle
}