import { Types } from "mongoose";
import  {RedisConnection}   from "../../DB/redis.connection";

export class  RedisService{
    constructor(private readonly connection: RedisConnection){
        
    }
    private get client(){
        return this.connection.redis_client;
    }
    //================ Set Value ====================//
 setValue = async ({key,value,ttl}:{key:string,value:string| number, ttl: number})=> {
    try {
        value = typeof value == "string"? value: JSON.stringify(value)
        ttl? await this.client.set(key ,value,{EX:ttl}):
        await this.client.set(key ,value)
        
    } catch (error) {
        console.log(error, "\nRedis setValue failed");
        
    }
}

//================ Update Value ====================//
 update = async ({key,value,ttl}:{key:string,value:string, ttl: number})=> {
    try {
        if (!await this.client.exists(key)) return 0
        await this.client.set(key ,value)
        
    } catch (error) {
        console.log(error, "\nRedis update failed");
        
    }
};

//================ Get Value ====================//
 getValue = async (key:string)=> {
    try {
        try {
            return JSON.parse(await this.client.get(key) as string)
        } catch (error) {
           return await this.client.get(key)
        }
    } catch (error) {
        console.log(error, "\nRedis get failed");
        
    }
};

//================ Calculating ttl ====================//
 ttl = async (key:string): Promise<number>=> {
    try {
        return await this.client.ttl(key)
    } catch (error) {
        console.log(error, "\nRedis ttl failed");
        return -2        
    }
};

//================ ttl exist ====================//
 exist = async (key:string)=> {
    try {
        return await this.client.exists(key)
    } catch (error) {
        console.log(error, "\nRedis exists failed");
        
    }
};

//================ key expiration ====================//
 expire = async ({key,ttl}:{key:string, ttl: number})=> {
    try {
        return await this.client.expire(key,ttl)
    } catch (error) {
        console.log(error, "\nRedis expire failed");
        
    }
};

//================ Delete key ====================//
 deleteKey = async (key:string)=> {
    try {
        if(!key?.length)return 0
        return await this.client.del(key)
    } catch (error) {
        console.log(error, "\nRedis delete key failed");
        
    }
};

//================ Get key ====================//
 keys = async (key:string)=> {
    try {
        return await this.client.keys(`${key}*`)
    } catch (error) {
        console.log(error, "\nRedis get key failed");
        
    }
};

//================ key increment ====================//
 incr = async (key:string)=> {
    try {
        return await this.client.incr(key)
    } catch (error) {
        console.log(error, "\nRedis key increment failed");
        
    }
};

//================ FCM methods ====================//

key(userId: Types.ObjectId) {
  return `user:FCM:${userId}`;
}

async addFCM({ userId, FCMToken }: { userId: Types.ObjectId, FCMToken: string }) {
  return await this.client.sAdd(this.key(userId), FCMToken);
}

async removeFCM({ userId, FCMToken }: { userId: Types.ObjectId, FCMToken: string }) {
  return await this.client.sRem(this.key(userId), FCMToken);
}

async getFCMs(userId: Types.ObjectId) {
  return await this.client.sMembers(this.key(userId));
}

async hasFCMs(userId: Types.ObjectId) {
  return await this.client.sCard(this.key(userId));
}

async removeFCMUser(userId: Types.ObjectId) {
  return await this.client.del(this.key(userId));
}

}

export const redisConnection = new RedisConnection();
export const redisService = new RedisService(redisConnection)