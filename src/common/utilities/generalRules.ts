import * as z from "zod"
import { Types } from "mongoose";

export const generalRules ={
id: z.string().refine((value)=> Types.ObjectId.isValid(value)?true:false, {message : "Invalid id"
}),
email : z.email(),
file: z.object({
        fieldname:z.string(),
        originalname:z.string(),
        encoding:z.string(),
        mimetype:z.string(),
        path:z.string().optional(),
        destination:z.string().optional(),
        filename:z.string().optional(),
        size:z.number()

    },{error:"file is required"}),
token: z.object({
    authorization: z.string(),
    connection: z.string().optional,
    "accept-encoding": z.string().optional,
    accept: z.string().optional,
    "user-agent": z.string().optional,
    host: z.string().optional,
    "content-length": z.string().optional,
    "postmant-token": z.string().optional,
    "cache-control": z.string().optional,
    "postman-token": z.string().optional

}),

}