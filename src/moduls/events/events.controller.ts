import type { Request, Response } from "express";
import { eventsService } from "./events.service";
import type { IAuthUser } from "../../types";
import { AppError } from "../../utils/AppError";

// create new event
const create = async (req:Request, res:Response)=>{

  try {
    const result = await eventsService.create(req.user as IAuthUser,req.body)

    res.status(201).json({
      "success": true,
      "message": "Event created successfully",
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

// Get all events
const getAll = async (req:Request, res:Response)=>{
    const search = typeof req.query.search === "string" ? req.query.search : undefined;
  try {
    const result = await eventsService.getAll(search)

    res.status(200).json({
      "success": true,
      "message": "Events retrieved successfully",
      "data": result
    });

  } catch (error:any) {
    const errCode = error.statusCode? error.statusCode :500;
    res.status(errCode).json({
      success: false,
      message: error?.message  
    });
    
  }

}
// Get Single event
const getSingle = async (req:Request, res:Response)=>{

  try {
    const {id} = req.params;
    const result = await eventsService.getSingle(id as string)

    res.status(200).json({
      "success": true,
      "message": "Event retrieved successfully",
      "data": result
    });

  } catch (error:any) {
    const errCode = error.statusCode? error.statusCode :400;

    res.status(errCode).json({
      success: false,
      message: error?.message? error?.message : "invalid id"
    });
    
  }

}


// Update event
const update = async (req:Request, res:Response)=>{

  try {

    const eventId = Number(req.params.id);

    if(!eventId || !Number.isInteger(eventId) || eventId <= 0 ){
      throw new AppError(400, "validation failure");
    }

    const result = await eventsService.update(eventId,req.user as IAuthUser,req.body)

    res.status(200).json({
      "success": true,
      "message": "Event updated successfully",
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
// Update event
const remove = async (req:Request, res:Response)=>{

  try {

    const eventId = Number(req.params.id);

    if(!eventId || !Number.isInteger(eventId) || eventId <= 0 ){
      throw new AppError(400, "validation failure");
    }

    const result = await eventsService.remove(eventId,req.user as IAuthUser)

    res.status(200).json({
      "success": true,
      "message": "Event deleted successfully",
      "data": result
    });

  } catch (error:any) {
    const errCode = error.statusCode? error.statusCode :500;
    res.status(errCode).json({
      success: false,
      message: error?.message  
    });
    
  }

}

export const eventsController = {
    create,
    getAll,
    getSingle,
    update,
    remove
};