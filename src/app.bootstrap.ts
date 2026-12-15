import { PORT } from "./config/config.service";
import express, { type NextFunction, type Request, type Response } from "express"
import cors from "cors"
import rateLimit from "express-rate-limit";
import helmet from "helmet";
import { AppError, globalErrorHandeling } from './common/utilities/globalErrorHandeling';
import authRouter from "./modules/auth/auth.controller";
import connectionDB from "./DB/connectionDB";
import {redisConnection} from "./common/service/redis.service";
import userRouter from "./modules/users/user.controller";
import postRouter from "./modules/posts/post.controller";
import { CloudinaryService } from "./common/service/vercel.service";
import { Readable } from 'stream';
import notificationService from "./common/service/notification.service";
import { GraphQLSchema, GraphQLObjectType, GraphQLString, GraphQLInt, GraphQLNonNull, GraphQLList, GraphQLEnumType } from "graphql"
import { createHandler } from "graphql-http/lib/use/express"
import commentRouter from "./modules/comments/comment.controller.js";




const app = express();
const port = PORT;
const limiter = rateLimit({
  windowMs: 60*1000,
  limit: 20,
  standardHeaders: true,
  legacyHeaders:false,
  message:{
    success: false,
    message: "Too many requests, please try again later"
  }
})

const bootstrap = async ()=>{

  app.set("case sensitive routing", true)
  app.set("strict routing", true)

  app.use(cors(), helmet(), limiter)


app.use(express.json());

await connectionDB()
await redisConnection.connectionRedis()

app.use("/auth", authRouter)
app.use("/user", userRouter)
app.use("/posts",postRouter);
app.use("/comments",commentRouter)

app.get("/upload",async (req:Request, res:Response, next:NextFunction)=>{

  const{prefix}=req.query as { prefix: string}

  const {resources} = await CloudinaryService.listByPrefix(prefix)
  const result = resources?.map((file:{
    asset_id:string,
    public_id:string,
    format:string,
    version:number,
    resource_type:string,
    type:string,
    created_at:string,
    asset_folder:string,
  })=>{
    return {public_id: file.public_id}
  })



res.status(200).json({result})
  

})

app.get("/upload/*path",async (req:Request, res:Response, next:NextFunction)=>{
  const {path}=req.params as {path: string[]}
  const public_id = path.join("/")

  const{download}=req.query

  const result = await CloudinaryService.getResource(public_id)

  const response = await fetch(result.secure_url);
  if (!response.ok || !response.body) {
    throw new AppError("File not found",404)
    
  }



  res.setHeader("Cross-Origin-Resorce-Policy","cross-origin")
  res.setHeader("Content-Disposition",`attachment; filename="${path.pop()}.${result.format}"`)

  if(download && download=="true"){
    res.setHeader("Content-Type",response.headers.get("Content-Type")??"application/octet-stream")
  }
  
  
  Readable.fromWeb(response.body as any).pipe(res)
  

})

app.get("/",(req:Request,res:Response)=> res.status(200).json("Welcome to my Social app .. 🤗"));
app.post("/send-notification",async(req:Request,res:Response)=> { 
 try {

    await notificationService
   .sendNotification({
    token:req.body.token,
    data:{
      title:"Social app",
      body:"welcom to social app"
    }
    
    
  })

  res.status(200).json({message:"done"})
} catch (error) {
  console.error(error)
} 
 });

const users = [
        { id: 1, name: "ahmed", age: 27, gender: "male" },
        { id: 2, name: "omar", age: 20, gender: "male" },
        { id: 3, name: "ali", age: 26, gender: "male" },
        { id: 4, name: "sara", age: 23, gender: "female" },
    ];

const UserType = new GraphQLObjectType({
  name:"getUsers",
  fields:{
    id: { type: GraphQLInt },
    name: { type: GraphQLString },
    age: { type: GraphQLInt },
    gender: { type: GraphQLString }
  }
})

const UserGender = new GraphQLEnumType({
  name:"UserGender",
  values:{
    male: { value: "male" },
    female: { value: "female" },

  }
})

const schema = new GraphQLSchema({
    query: new GraphQLObjectType({
        name: "query",
            fields: {
                getUser: {
                    type:UserType,
                    description: "this is api to get specific user",
                    args:{
                      id:{type: new GraphQLNonNull(GraphQLInt)}
                    },
                    resolve: (parent,args) => {
                      const {id}=args;
                      return users.find((user)=>user.id == id);
                    }
                },
                getUsers:{
                  type: new GraphQLList(UserType),
                  resolve:(parent,args)=>{
                    return users;
                  }
                }

            }
        }),
        mutation: new GraphQLObjectType({
    name: "mutation",
    fields: {

        createUser: {
            type: UserType,
            args: {
                id: { type: new GraphQLNonNull(GraphQLInt) },
                name: { type: new GraphQLNonNull(GraphQLString) },
                age: { type: new GraphQLNonNull(GraphQLInt) },
                gender: {
                    type: new GraphQLNonNull(UserGender)
                },
            },
            resolve: (parent, args) => {
                const { id, name, age, gender } = args
                const userExist = users.find(user => user.id == id)
                if (userExist) throw new AppError("id already exist")
                users.push({ id, name, age, gender })
                return { id, name, age, gender }
            }
        }
    }
})

})

app.use("/graphql", createHandler({ schema }))

app.use("{/*demo}",(req:Request,res:Response,next:NextFunction)=>{
  throw new AppError(`Url:${req.originalUrl} with method ${req.method} not found`, 404)

})



app.use(globalErrorHandeling)



app.listen(port, ()=> console.log(`Example app is listening on port ${port} `));
};


export default bootstrap