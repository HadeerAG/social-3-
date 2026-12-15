import { NextFunction, Request, Response } from "express";
import { UserRepository } from "../../DB/repositories/user.repository";
import { Decrypt, Encrypt } from "../../common/security/encrypt.js";
import { Compare, Hash } from "../../common/security/hash.js";
import { IUser } from "../../DB/models/user.model.js";

class UserService {

    private readonly _userRepo = new UserRepository()

    constructor(){}
//================ share profile ================

 shareProfile = async (req:Request, res:Response, next:NextFunction) => {
  const { id } = req.params;
  let user = await this._userRepo.findById({
    id,
    options: { password: 0 },
  });
  if (!user) {
    throw new Error("user not exist", { cause: 404 });
  }

  user.phone = Decrypt(user.phone!);

          res.locals.response = {
            statusCode:200,
            data: user
        };
        next()

};

//================ updateProfile ===============

 updateProfile = async (req:Request, res:Response, next:NextFunction) => {
  const { fName, lName, age, gender, phone} =
    req.body;

  let updateQuery:Partial<IUser> = {};

  if(fName !== undefined){
    updateQuery.fName = fName
  }
  if(lName !== undefined){
    updateQuery.lName = lName
  }
  if(age !== undefined){
    updateQuery.age = age
  }
  if(phone !== undefined){
    updateQuery.phone = Encrypt(phone)
  }
  if(gender !== undefined){
    updateQuery.gender = gender
  }

 let user = await new UserRepository().findByIdAndUpdate({

    id: req.user._id,
    update: updateQuery
  })


            res.locals.response = {
            message: "Account created successfully",
            data: user
        };
        next()

};

//================ updatePassword ===============

 updatePassword = async (req:Request, res:Response, next:NextFunction) => {
  const { oldPassword, newPassword } = req.body;
    

if(!await Compare(oldPassword,req.user.password)){
  throw new Error("incorrect password")
}

req.user.password = await Hash(newPassword)
req.user.changeCredentialAt = new Date()
await req.user.save()

res.locals.response = {
  message: "Password updated successfully", 
  data: req.user 
}

};

getSettings = async (req:Request, res:Response, next:NextFunction) =>{
  res.locals.response = {
    data: req.user.settings
  }
  next();
}

updateSettings = async (req:Request, res:Response, next:NextFunction) => {
  const updateQuery: Record<string, any> = {};

  for(const [key, value] of Object.entries(req.body)){
    updateQuery[`settings.${key}`] = value
  }

  const user = await new UserRepository().findByIdAndUpdate({
    id: req.user._id,
    update:{
      $set: updateQuery
    },
    options:{ returnDocument: "after"}
  })

  res.locals.response = {
    data: user?.settings
  }
}


}

export default new UserService()