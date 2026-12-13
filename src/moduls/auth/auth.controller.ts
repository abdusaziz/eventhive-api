import type { Request, Response } from "express";
import { authService } from "./auth.service";

// Get All users 
const getAllUser = async (req:Request, res:Response)=>{

  try {
    const result = await authService.getAllUser()

    res.status(201).json({
      "success": true,
      "message": "User registered successfully",
      "data": result.rows
    });

  } catch (error:any) {
    const errCode = error.statusCode? error.statusCode :500;
    res.status(errCode).json({
      success: false,
      message: error?.message,
      error:error      
    });
    
  }

}

// create new user
const createUser = async (req:Request, res:Response)=>{

  try {
    const result = await authService.createUser(req.body)

    res.status(201).json({
      "success": true,
      "message": "User registered successfully",
      "data": result.rows[0]
    });

  } catch (error:any) {
    const errCode = error.statusCode? error.statusCode :500;
    res.status(errCode).json({
      success: false,
      message: error?.message  
    });
    
  }

}

// Login user
const loginUser = async(req:Request, res:Response) => {
  try {
    const result = await authService.loginUser(req.body);
    
    res.status(200).json({
      "success": true,
      "message": "Login successful",
      "data": result
    });
  } catch (error:any) {
    console.log(error);
    const error_code = error.statusCode?error.statusCode:500;
    res.status(error_code).json({
      success: false,
      message: error?.message 
    });
  }
};

export const authController = {
    getAllUser,
    createUser,
    loginUser
}