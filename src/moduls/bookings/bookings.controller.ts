import type { Request, Response } from "express";
import { bookingService } from "./booking.service";
import { AppError } from "../../utils/AppError"; // Adjust path to match your AppError import

const bookEvent = async (req: Request, res: Response) => {
  try {
    const userId = Number(req.user?.id);
    if (!userId || !Number.isInteger(userId) || userId <= 0) {
      throw new AppError(401, "Unauthorized");
    }

    const result = await bookingService.bookEvent(userId, req.body);

    res.status(201).json({
      success: true,
      message: "Tickets booked successfully",
      data: result,
    });
  } catch (error: any) {
    const errCode = error.statusCode ? error.statusCode : 500;
    res.status(errCode).json({
      success: false,
      message: error?.message || "Internal server error",
    });
  }
};


const getUserBookings = async (req: Request, res: Response) => {
  try {
    const userId = Number(req.user?.id);
    if (!userId || !Number.isInteger(userId) || userId <= 0) {
      throw new AppError(401, "Unauthorized");
    }

    const result = await bookingService.getUserBookings(userId);

    res.status(200).json({
      success: true,
      message: "Bookings retrieved successfully",
      data: result,
    });
  } catch (error: any) {
    const errCode = error.statusCode ? error.statusCode : 500;
    res.status(errCode).json({
      success: false,
      message: error?.message || "Internal server error",
    });
  }
};



const cancelBooking = async (req: Request, res: Response) => {
  try {
    const userId = Number(req.user?.id);
    if (!userId || !Number.isInteger(userId) || userId <= 0) {
      throw new AppError(401, "Unauthorized");
    }

    const bookingId = Number(req.params.id);
    if (!bookingId || !Number.isInteger(bookingId) || bookingId <= 0) {
      throw new AppError(400, "Invalid booking id");
    }

    const result = await bookingService.cancelBooking(userId, bookingId);

    res.status(200).json({
      success: true,
      message: "Booking cancelled successfully",
      data: result,
    });
  } catch (error: any) {
    const errCode = error.statusCode ? error.statusCode : 500;
    res.status(errCode).json({
      success: false,
      message: error?.message || "Internal server error",
    });
  }
};




export const bookingController = {
  bookEvent,
  getUserBookings,
  cancelBooking
};
