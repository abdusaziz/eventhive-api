import { compare, hash } from "bcrypt-ts";
import { pool } from "../../db";
import type { ILogin, IUser } from "./auth.interface";
import { AppError } from "../../utils/AppError";
import jwt from "jsonwebtoken";
import config from "../../config";

// get all users
const getAllUser = async () => {
    
    const result = await pool.query(
      `SELECT * FROM users`
    );

    return result;
};

// create a new user
const createUser = async (payload:IUser) => {
    const {name, email, password, role = "attendee"} = payload;
    try {
      const allowedRoles = ["attendee", "organizer"];  // fixed the role to "attendee" or "organizer"
      if(!allowedRoles.includes(role)){
        throw new Error("only 'attendee' or 'organizer' role allowed.")
      }

      const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if(!name ||name?.trim().length < 1 || !email || (email && !EMAIL_REGEX.test(email?.trim())) || !password ||password.length < 1){
        throw new AppError(400,"validation failure");
      }
      

      const hashPass = await hash (password, 10);  // hashed the password using bcrypt-ts
      
      const result = await pool.query(
        `
        INSERT INTO users (name, email, password, role)
        VALUES ($1,$2,$3,$4) RETURNING id, name, email, role, created_at, updated_at
        `,
        [name, email, hashPass, role]
      );

      return result;
    } catch (error) {
    if ((error as {code?:string}).code === '23505') throw new AppError(409, 'Email already registered');
      throw error;
    }

    
};

// user login
const loginUser = async (payload:ILogin) => {
  const {email, password} = payload;
  const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if( !email || (email && !EMAIL_REGEX.test(email?.trim())) || !password ||password.trim().length < 1){
        throw new AppError(400,"validation failure");
      }


  const user = await pool.query(
    `SELECT id,name,email,role,password FROM users WHERE email = $1`,
    [email]
  );

  if(user.rowCount === 0 ){
    throw new AppError(401,"invalid email or password")
  }
  const matchPassword = await compare(password,user.rows[0].password);
  if( !matchPassword){
    throw new AppError(401,"invalid email or password")
  }  

  const jwt_payload = {
    id: user.rows[0].id,
    role: user.rows[0].role
  };
  const token = jwt.sign(jwt_payload, config.jwt_secret as string, { expiresIn: config.jwt_expires_in as any});

  delete user.rows[0].password;
  return {token:token, user:user.rows[0]};
};


export const authService = {
    createUser,
    getAllUser,
    loginUser
};