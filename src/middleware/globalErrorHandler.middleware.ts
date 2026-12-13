import type { NextFunction, Request, Response } from "express";

// Global Error Handling Middleware
const globalErrorHandler = (err:any, req:Request, res:Response, next:NextFunction) => {
  console.error(err.stack); // Log the error
  const errCode = err.statusCode? err.statusCode :500;
  res.status(errCode).json({
    success: false,
    message: err.message || "Internal Server Error",
  });
};

export default globalErrorHandler;