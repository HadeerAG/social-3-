import jwt from "jsonwebtoken";
import { ACCESS_TOKEN_SIGNITURE } from "../../config/config.service";
import { NextFunction, Request, Response } from "express";
import { AppError } from "../utilities/globalErrorHandeling";
import { UserRepository } from "../../DB/repositories/user.repository";
import { ProviderEnum } from "../enum/user.enum";
import { JwtPayload } from './../../../node_modules/@types/jsonwebtoken/index.d';
import { HydratedDocument } from "mongoose";
import { IUser } from "../../DB/models/user.model";
import { redisService } from "../service/redis.service";




export const authentication = async (req:Request, res:Response, next:NextFunction) => {
  const { authorization } = req.headers;

  if (!authorization) {
    throw new Error("You have no authorization", { cause: 404 });
  }

  const decoded = jwt.verify(authorization, ACCESS_TOKEN_SIGNITURE!) as jwt.JwtPayload;

  if (!decoded)  {
    throw new Error("Invalide token", { cause: 400 });
  }

  const user = await new UserRepository().findOne({
    filter: { _id: decoded.id, provider: "system" },
  }) as HydratedDocument<IUser> | null

  if (!user) {
    throw new Error("email not exist", { cause: 404 });
  }

  if(!user?.isConfirmed) throw new Error("user is not confirmed yet",{cause:403})

  if(user.changeCredentialAt && user?.changeCredentialAt?.getTime()> decoded.iat!*1000 ){
    throw new Error("This device's token expired, you should login again",{cause:400})
  }

  if (!decoded.jti) {
    throw new AppError("Invalid token",400)
  }

  if((await redisService.ttl(`revoke_token${user._id}::${decoded.jti}`))>0){
    throw new Error("This device's token expired, you should login again",{cause:400})
  }

  req.user = user;
  req.decoded = decoded;

  next();
};




