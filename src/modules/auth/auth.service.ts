import jwt from "jsonwebtoken";
import { NextFunction, Request, Response } from "express";
import { IUser } from "../../DB/models/user.model";
import { AppError } from "../../common/utilities/globalErrorHandeling";
import { v2 as cloudinary } from "cloudinary";
import { UserRepository } from "../../DB/repositories/user.repository";
import { ACCESS_TOKEN_SIGNITURE, AUDIENCE, REFRESH_TOKEN_SIGNATURE, SALT_ROUND } from './../../config/config.service';
import { Compare, Hash } from "../../common/security/hash";
import { redisService } from "../../common/service/redis.service";
import { sendEmailOtp } from "../users/user.helper";
import { OAuth2Client } from "google-auth-library";
import { ProviderEnum } from "../../common/enum/user.enum";
import { randomUUID } from "node:crypto";
import { eventEmitter } from "../../common/utilities/event";
import sendEmail, { generate_otp } from "../../common/service/sendEmail";
import { CloudinaryService } from "../../common/service/vercel.service";
import { email_template } from "../../common/utilities/email.template.js";




class AuthService {

    private readonly _userRepo = new UserRepository()

    constructor(){}
    signUp = async(req:Request,res: Response, next:NextFunction)=>{
        const {fName,lName,password,phone,age,gender,profileImage,email}:IUser = req.body

        
        const emailExist = await this._userRepo.findOne({filter: {email}})
        if (emailExist) {
            throw new AppError("Email already exist",409)

        }
  const otp = await generate_otp();
  const otpHash = await Hash(otp,Number(SALT_ROUND));
  await redisService.setValue({
    key: `otp::${email}`,
    value: otpHash,
    ttl: 60 * 2
  });
    await redisService.setValue({
    key: `otp::max::${email}`,
    value: 1,
    ttl: 60 * 5
  });
  eventEmitter.emit("confirm_email",async ()=>{
  await sendEmail({
    to: email,
    subject: "Confirm email",
    html: email_template({otp,otp_ttl:3, userName: fName})
  })
  })
  


        const user= await this._userRepo.create({data:{fName,lName,password,
            phone,age,gender,
            profileImage,
            email}})
        res.locals.response = {
            statusCode:201,
            message:"Account created successfully",
            data: user
        };
        next()
    }

    //================ ConfirmEmail ================

 confirmEmail = async (req:Request, res:Response, next:NextFunction) => {
  const { email, otp } = req.body;

  const otpValue = await redisService.getValue(`otp::${email}`)

  if (!otpValue) {
    throw new Error("otp erxpired",{cause:400})
  }

    if (!(await Compare(String(otp), otpValue))) {
    throw new Error("Invalid otp", { cause: 400 });
  }

      const user = await new UserRepository().findOneAndUpdate({
    filter: { email: email.toLowerCase(), isConfirmed:{$exists: false} },
    update: {isConfirmed:true}
  });

  if (!user) {
    throw new Error("email not exist or it's already confirmed", { cause: 400 });
  }

  await redisService.deleteKey(`otp::${email}`)

  // if(user.isConfirmed !== true){
  //     return res.status(400).json({message: "email not confirmed"});
  // }

  res.locals.response = {
    data: user
  }
  next()
};

//================ resend OTP ================
resendOtp = async (req:Request, res:Response, next:NextFunction) => {
    const { email } = req.body;

   await sendEmailOtp({email, isConfirmed: false})

   res.locals.response = {
    statusCode:200,

   }

   next()


};
    
  signUpWithGmail = async (req:Request,res: Response, next:NextFunction) => {
  const { idToken } = req.body;

  const client = new OAuth2Client();
  const decoded = await client.verifyIdToken({
    idToken,
    audience:
    AUDIENCE!,
  });
  const payload = decoded.getPayload();
  if(!payload){
throw new AppError("Invalid google token",400)
  }
  const { email_verified, family_name, given_name, picture, email } =
    payload;

    if(!email){ throw new AppError("Email not found",400)}


    let user = await new UserRepository().findOne({ filter: {email:email?.toLowerCase()} });

  if (!user) {
    let user = await new UserRepository().create({
      data: {
        fName: given_name??"",
        lName: family_name??"",
        email,
        profileImage: {
          secure_url:picture??""
        },
        isConfirmed: email_verified?? false,
        provider: ProviderEnum.google,
      }
    });
  }

  if (user?.provider == ProviderEnum.system) {
    throw new Error("Please login with system only", { cause: 400 });
  }

  const access_token = jwt.sign(
    { id: user?._id, email: user?.email },
    ACCESS_TOKEN_SIGNITURE!,
    {
      expiresIn: "1 day",
    },
  );
  const refresh_token = jwt.sign({ id: user?._id }, REFRESH_TOKEN_SIGNATURE!, {
    expiresIn: "5d",
  });

            res.locals.response = {
            statusCode:200,
            data: {access_token, refresh_token}
        };
        next()


};

//================ signin ================

 signIn = async (req:Request, res:Response, next:NextFunction) => {
  const { email, password } = req.body;

  const user = await new UserRepository().findOne({

    filter: { email: email.toLowerCase(),isConfirmed:{$exists: true}, provider: "system" },
  });

  if (!user) {
    throw new Error("email not exist", { cause: 404 });
  }

  // if(user.isConfirmed !== true){
  //     return res.status(400).json({message: "email not confirmed"});
  // }

  if (!(await Compare(password, user.password))) {
    throw new Error("Invalid password", { cause: 400 });
  }

  const tokenId = randomUUID()

  const access_token = jwt.sign(
    { id: user._id, email: user.email },
    ACCESS_TOKEN_SIGNITURE!,
    {
      expiresIn: "1 day",
      jwtid: tokenId
    },
  );
  const refresh_token = jwt.sign({ id: user._id }, REFRESH_TOKEN_SIGNATURE!, {
    expiresIn: "5d",
    jwtid: tokenId
  });


          res.locals.response = {
          statusCode:200,
          data: {access_token, refresh_token}
        };
        next()


};

//================ refreshToken ================

 refreshToken = async (req:Request, res:Response, next:NextFunction) => {
  const { authorization } = req.headers;
  if (!authorization) {
    throw new Error("You have no authorization", { cause: 404 });
  }

  const decoded = jwt.verify(authorization, REFRESH_TOKEN_SIGNATURE!) as jwt.JwtPayload;

  if (!decoded?.id) {
    throw new Error("Invalide token", { cause: 400 });
  }

  const user = await this._userRepo.findOne({
    filter: { _id: decoded.id, provider: "system" },
  });

  if (!user) {
    throw new Error("email not exist", { cause: 404 });
  }
  const access_token = jwt.sign(
    { id: user._id, email: user.email },
    ACCESS_TOKEN_SIGNITURE!,
    {
      expiresIn: 60 * 10,
    },
  );

          res.locals.response = {
            statusCode:200,
            data: access_token
        };
        next()

}
//================ forgetPassword ===============

 forgetPassword = async (req:Request, res:Response, next:NextFunction) => {

const { email } = req.body

await sendEmailOtp({email, isConfirmed: true, subject:"Forget password OTP"})

res.status(200).json({ message: "OTP sent successfully to your email" });

};

//================ resetPassword ===============

 resetPassword = async (req:Request, res:Response, next:NextFunction) => {

const { email, code, newPassword } = req.body

const otp = await redisService.getValue(`otp::${email}`);
    if (!otp) throw new Error(`OTP is not correct`,{cause:403});

    if(!await Compare(code,otp))throw new Error(`Invalid OTP`,{cause:404});

    const user = this._userRepo.findOneAndUpdate({
      filter:{email, isConfirmed: {$exists: true}},
      update:{
        password: await Hash(newPassword,12),
        changeCredentialAt: new Date()
      }
    })

    if(!user)throw new Error(`user not found`,{cause:404});
    await redisService.deleteKey(`otp::${email}`)

res.status(200).json({ message: "Password resetted successfully" });

};

//================ Upload Profile Image ===============


uploadProfileImage = async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!req.file) throw new AppError("No file uploaded", 400);

    const result = await CloudinaryService.uploadFile(req.file, {
      folder:`social_media_app/users/${req.user._id}`
  });

    if (req.user.profileImage?.public_id) {
      await cloudinary.uploader.destroy(req.user.profileImage.public_id);
    }

    req.user.profileImage = {
      public_id: result.public_id,
      secure_url: result.secure_url,
    };
    await req.user.save();

    res.locals.response = {
      statusCode: 200,
      data: { profileImage: req.user.profileImage },
    };
    next();
  } catch (error) {
    next(error);
  }
};

}

export default new AuthService()