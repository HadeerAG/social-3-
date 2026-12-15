import mongoose, { HydratedDocument, Types } from "mongoose"
import { GenderEnum, ProfileVisibility, ProviderEnum, RoleEnum } from "../../common/enum/user.enum.js"
import {hashSync} from "bcrypt"
import sendEmail from "../../common/service/sendEmail.js"
import { email_template } from "../../common/utilities/email.template.js"


export interface IUser {
    fName: string,
    lName: string,
    age: number,
    phone?: string | undefined,
    email: string,
    password: string,
    // cPassword: string,
    gender?: GenderEnum | undefined,
    role?: RoleEnum,
    isConfirmed?: boolean,
    profileImage?: {
        public_id?:string,
        secure_url:string
    } | undefined,
    changeCredentialAt: Date,
    provider: string,
    settings:{
        profileVisibility: ProfileVisibility;
        showEmail: boolean;
        showPhone: boolean;
        showFollowers: boolean;
        allowFollowerRequest: boolean;
        emailNotifications: boolean;

    },
    friends: Types.ObjectId[]
}

const userSchema = new mongoose.Schema<IUser>({
    fName:{type: String, minLength:3, maxLength:20,trim: true, required: true},
    lName:{type: String, minLength:3, maxLength:20,trim: true, required: true},
    email:{type: String, unique:true,trim: true, required: true},
    password:{type: String, trim: true, required: true},
    gender:{type:String,enum:[GenderEnum.female, GenderEnum.male], default: GenderEnum.male},
    role:{type: String, enum:[RoleEnum.user, RoleEnum.admin], default: RoleEnum.user},
    phone: String,
    profileImage: {
        public_id:{type: String},
        secure_url:{type: String}
    },
    isConfirmed: Boolean,
    changeCredentialAt: Date,
    provider:{
    type:String,
    enum:Object.values(ProviderEnum),
    default: ProviderEnum.system
},
settings:{
    profileVisibility:{
        type:String,
        enum: Object.values(ProfileVisibility),
        default: ProfileVisibility.public
    },
    showEmail:{type: Boolean, default: false},
    showPhone:{type: Boolean, default: false},
    showFollowers:{type: Boolean, default: true},
    allowFollowerRequest:{type: Boolean, default: true},
    emailNotifications:{type: Boolean, default: true},
    
},
friends:[{type: Types.ObjectId, ref:"User"}]

},{
    timestamps: true,
    strictQuery: true,
    virtuals: true
})

// userSchema.pre("validate", async function () {
//     console.log("============ pre validate hook==========");
//     console.log(this);
//     // if (this.age < 20) {
//     //     throw new AppError("age ----------------")
//     // }
// });

userSchema.pre("save", async function (this: HydratedDocument<IUser & {is_new: boolean}>) {
    console.log("=========== pre save hook==========");
    console.log(this.modifiedPaths());
    this.is_new = this.isNew
    if (this.modifiedPaths().includes("password")) {
        this.password = hashSync(this.password, 12)
    }
});

// userSchema.post("save", async function () {
//     console.log("=========== post save hook==========");
//     console.log(this);
//     const that = this as HydratedDocument<IUser & {is_new: boolean}>
//     if(that.is_new){
//         await sendEmail({ to: this.email, subject: "confirm email"})
//     }
// });

//auth.service.ts
// model.findOne({fName:"Hadeer", paranoid:true })  ** if paranoid true it goes to if condition

// userSchema.pre(["findOne","find"], async function() {
//     console.log("=========== findOne hook==========");
//     console.log(this);
//     const Query = this.getQuery()
//     const {paranoid,...rest} = Query

//     if (paranoid) {
//         this.setQuery({...rest}) // it updates the condition sent in findOne
//         console.log(this.getQuery());
        
//     }else{
//         this.setQuery({...rest, isDeleted:{$exists: false}});
//         console.log(this.getQuery());
//     }
// });

// userSchema.post("validate", async function () {
//     console.log("============ post validate hook==========");
//     console.log(this);
// });

export type UserDocument = HydratedDocument<IUser>
const userModel = (mongoose.models.User as mongoose.Model<IUser> )|| mongoose.model<IUser>("User",userSchema)

export default userModel

//Set up Agent Toolkit for AWS by following instructions:
//https://raw.githubusercontent.com/aws/agent-toolkit-for-aws/refs/heads/main/setup-instructions/setup.md

//Your AWS Region is: us-east-2
//AWS experience: The new AWS experience