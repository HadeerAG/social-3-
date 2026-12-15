import { App, initializeApp, cert, ServiceAccount } from "firebase-admin";
import { getMessaging } from "firebase-admin/messaging";
import {readFileSync} from "node:fs";
import { join, resolve } from "node:path";


class NotificationService{

    private client:App

    constructor(){
        this.client = initializeApp({
  credential:cert(
    JSON.parse(
        readFileSync(resolve(process.cwd(),"social-app-fc7d0-firebase-adminsdk-fbsvc-d758f1d42f.json"),"utf8")
    ) as ServiceAccount
  )
});
    }

    async sendNotification({token, data}:{token:string,data:{title:string,body:string}}){
        return await getMessaging(this.client).send(
            {token,
            data}
        )
    }

        async sendNotifications({tokens, data}:{tokens:string[],data:{title:string,body:string}}){
        return await getMessaging(this.client).sendEachForMulticast(
            {tokens,
            data}
        )
    }


}

export default new NotificationService()