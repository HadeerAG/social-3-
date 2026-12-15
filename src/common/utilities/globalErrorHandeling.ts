import express, { type NextFunction, type Request, type Response } from "express"

export class AppError extends Error{
constructor(public message:any, public statusCode:number =500){
  super(message)

}
}

export const globalErrorHandeling = (error:AppError ,req:Request,res:Response,next:NextFunction)=>{
  const statusCode = error.statusCode as number || 500
  return res.status(statusCode).json({message:error.message, statusCode,stack: error.stack})

}