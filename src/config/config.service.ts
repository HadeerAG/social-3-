import * as z from "zod"
import {config} from "dotenv"
import {resolve} from "node:path"

const NODE_ENV = process.env.NODE_ENV!
const envPath = {
    development:".env.development",
    production: ".env.production"
}

config({path: resolve(envPath[NODE_ENV as keyof typeof envPath])})

export const PORT = +process.env.PORT!
export const DB_URI = process.env.DB_URI
export const USER_EMAIL = process.env.USER_EMAIL
export const USER_PASS = process.env.USER_PASS
export const REDIS_URL = process.env.REDIS_URL
export const ENCRYPTION_KEY_CRYPTO = process.env.ENCRYPTION_KEY_CRYPTO
export const SALT_ROUND = process.env.SALT_ROUND
export const ACCESS_TOKEN_SIGNITURE = process.env.ACCESS_TOKEN_SIGNITURE
export const REFRESH_TOKEN_SIGNATURE = process.env.REFRESH_TOKEN_SIGNATURE
export const AUDIENCE = process.env.AUDIENCE
//Cloudinary
const envSchema = z.object({
    CLOUD_NAME: z.string().min(1),
    CLOUDINARY_API_SECRET: z.string().min(1),
    CLOUDINARY_API_KEY: z.string().min(1)
})
const env = envSchema.parse(process.env)
export const CLOUDINARY_API_KEY = env.CLOUDINARY_API_KEY
export const CLOUD_NAME = env.CLOUD_NAME
export const CLOUDINARY_API_SECRET = env.CLOUDINARY_API_SECRET