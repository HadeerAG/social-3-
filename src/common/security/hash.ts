import { compareSync, hashSync } from "bcrypt"
import { SALT_ROUND } from "../../config/config.service.js";

export const Hash = async(plainText:string,saltRounds=Number(SALT_ROUND))=>{

    return  hashSync(plainText,saltRounds)

};

export const Compare = async(plainText:string, cipherText:string)=>{

    return  compareSync(plainText,cipherText)

}
