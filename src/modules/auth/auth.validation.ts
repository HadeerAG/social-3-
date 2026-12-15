import * as z from "zod"
import { GenderEnum } from "../../common/enum/user.enum.js";
import { generalRules } from "../../common/utilities/generalRules.js";

export const signUpSchema ={
    body: z.strictObject({
        fName:z.string().min(3).max(20).trim(),
        lName:z.string().min(3).max(20).trim(),
        email:z.email(),
        password:z.string().regex(/^([A-Za-z])(?=.*\d)[A-Za-z\d]{8,}$/),
        cPassword: z.string(),
        gender: z.enum(GenderEnum).optional(),
        phone: z.string().optional(),
        age: z.number(),
        profileImage:z.string().optional()

    }).superRefine((val, ctx) => {
      if (val.password !== val.cPassword) {
        ctx.addIssue({
          code: "custom",
          message: "password and confirm password must be the same",
          path: ["cPassword"],
        });
      }
    })

}
export const confirmEmailSchema = {
    body: z.object({
    email: z.email(),
    otp: z.string(),  
}),

};

export const reSendOTPSchema = {
    body: z.object({
    email: z.email(),
}),

};

export const signinSchema = {
    body: z.object({
    email: z.string().email(),
    password: z.string(),  
}),

};

export const refreshTokenSchema = {
    headers: generalRules.token

};

export const shareProfileSchema = {
        params: z.object({
    id: generalRules.id
}),

};

export const updateProfileSchema = {
    body: z.object({
    fName: z.string().min(2).max(10),
    lName: z.string(),
    age: z.number().positive(),
    gender: z.enum(GenderEnum),
    phone: z.string()    
}),
};

export const updatePasswordSchema ={ 
body: z.object({
    oldPassword: z.string(),
    newPassword: z.string(),
    cNewPassword: z.string(),
}).refine((data)=>{
  data.newPassword ===data.cNewPassword,{
    message:"Passwords don't match",
    path:["cNewPassword"]
  }
}),
};

export const forgetPasswordSchema ={ 
body: z.object({
    email: z.email(),
}),
};

export const resetPasswordSchema ={ 
body: z.object({
    email: z.email(),
    newPassword: z.string(),
    code: z.string().regex(/^[0-9]{6}$/), 
}),
};

/*
*/
