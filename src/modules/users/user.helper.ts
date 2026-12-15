import { hashSync } from "bcrypt";
import { redisService } from "../../common/service/redis.service";
import { UserRepository } from "../../DB/repositories/user.repository";
import sendEmail, { generate_otp } from "../../common/service/sendEmail";
import { email_template } from "../../common/utilities/email.template";
import { eventEmitter } from "../../common/utilities/event";

export const sendEmailOtp = async({email, isConfirmed, subject="Confirm Email"}:
    {email:string,
    isConfirmed:boolean,
    subject?:string
    })=>{
    const blockedTTL = await redisService.ttl(`otp::block::${email}`);
    if (blockedTTL > 0)
        throw new Error(`you blocked and you can resend otp after ${blockedTTL} seconds`);

    if (blockedTTL < 0) {
        if ((await redisService.getValue(`otp::max::${email}`)) >= 3) {
            await redisService.setValue({
                key: `otp::max::${email}`,
                value: 0 ,
                ttl: 60 * 5
            });
        }
    }

    const otpTTL = await redisService.ttl(`otp::${email}`);
    if (otpTTL > 0) throw new Error(`you can resend otp after ${otpTTL} seconds`,{cause:403});

    const max_opt = await redisService.getValue(`otp::max::${email}`);
    if (max_opt >= 3) {
        await redisService.setValue({
            key: `otp::block::${email}`,
            value: "1",
            ttl: 60 * 30
        });
        throw new Error("you have exceeded the maximum numbers of tries",{cause:403});
    }

    const user = await new UserRepository().findOne({
        filter: {
            email,
            isConfirmed: { $exists: isConfirmed }
        }
    });
    if (!user) throw new Error("user not exist or already confirmed",{cause:409});

    const otp = await generate_otp();
    const otpHash = hashSync(otp, 12);
    await redisService.setValue({
        key: `otp::${email}`,
        value: otpHash,
        ttl: 60 * 3
    });

    eventEmitter.emit("confirm_email", async () => {
        await sendEmail({
            to: email,
            subject,
            html: email_template({otp, otp_ttl:otpTTL, userName: user.fName})
        });
    });

    await redisService.incr(`otp::max::${email}`);
}