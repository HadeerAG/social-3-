import { createClient, RedisClientType } from "redis"
import { REDIS_URL } from "../config/config.service";


export class RedisConnection{
    public redis_client:RedisClientType
    constructor(){
        this.redis_client = createClient({
  url: REDIS_URL!
})

this.handleEvent()
    }

    handleEvent(){
        this.redis_client.on("error",(error)=>{
            console.log(`Redis error:${error.message}`);
            
        })
    }

    async connectionRedis() {

        await this.redis_client.connect();
    console.log("Redis connected successfully .. 🎉");
    
}





}

export default new RedisConnection()


