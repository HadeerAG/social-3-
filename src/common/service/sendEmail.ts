import nodemailer, { Attachment } from "nodemailer";
import { randomInt } from 'node:crypto';
import { USER_EMAIL, USER_PASS } from "../../config/config.service.js";

interface infoType{
    to?: string,
    subject?: string,
    html?: string,
    attachments?: Attachment[]
}

const sendEmail = async ({to,subject,html,attachments}:infoType={})=>{
    const transporter = nodemailer.createTransport({
        service:"gmail",
        auth:{
            user:USER_EMAIL,
            pass:USER_PASS
        }
    });

    const info = await transporter.sendMail({
        from:`"Hadeer" <${USER_EMAIL}>`,
        to,
        subject,
        html: html || "<b>Hello world</b>",
        attachments: attachments || []
    })
    

    return info.accepted.length>0 ? true: false
};

export const generate_otp = async ()=>{
    return randomInt(100000,1000000).toString()
}

export default sendEmail