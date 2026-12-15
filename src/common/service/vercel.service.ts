import {v2 as cloudinary, UploadApiOptions, UploadApiResponse } from "cloudinary"
import {Readable} from "stream"
import { CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET } from "../../config/config.service"

cloudinary.config({
    cloud_name: CLOUD_NAME,
    api_key: CLOUDINARY_API_KEY,
    api_secret: CLOUDINARY_API_SECRET,
    secure: true
});

export type ResourceType = "image" | "video" | "raw"

export class CloudinaryService {

static uploadFile  (file:Express.Multer.File, options:UploadApiOptions={}): Promise<UploadApiResponse>{
const opts:UploadApiOptions ={
    folder:`social_media_app`,
    resource_type:"auto",
    ... options
};

if (!file.buffer && file.path) {
    return cloudinary.uploader.upload(file.path,opts);
}

return new Promise((resolve,reject)=>{
    const stream = cloudinary.uploader.upload_stream(opts,
        (err,res)=> err|| !res? reject(err):resolve(res)
        );
        Readable.from(file.buffer).pipe(stream);

})
}

static uploadManyFiles(
    files:Express.Multer.File[],
    options: UploadApiOptions={},
):Promise<UploadApiResponse[]>{
    return Promise.all(files.map((f)=> this.uploadFile(f,options)));
}

static getResource(
    publicId: string,
    resourceType: ResourceType = "image"
){
    return cloudinary.api.resource(publicId, {resource_type:resourceType})
}

static getUrl(publicId:string, options: Record<string,any>={}):string{
    return cloudinary.url(publicId, {secure:true, ...options});
}

// ============= Direct Upload (Signed) ============= //
static generateUploadSignature(
    folder = "posts",
    extraParams: Record<string, string | number> ={}
){
    const timestamp = Math.round(Date.now()/1000);
    const paramsToSign = {timestamp, folder,...extraParams}

    const signature = cloudinary.utils.api_sign_request(
        paramsToSign,
        CLOUDINARY_API_SECRET
    );

    return {
        signature,
        timestamp,
        folder,
        cloudName: CLOUD_NAME,
        apiKey: CLOUDINARY_API_KEY,
        uploadUrl: `https://api.cloudinary.com/v1_1/${CLOUD_NAME}/auto/upload`,
        ...extraParams
    }
}

static getsignedUrl(
    publicId: string,
    options:{
        resourceType?:ResourceType;
        expiresInSeconds?:number;
        transformation?:Record<string, any>[];
    }={}
):string{
    const {resourceType="image", expiresInSeconds=3600, transformation}= options
    
    return cloudinary.url(publicId,{
        secure:true,
        type:"authenticated",
        sign_url:true,
        resource_type: resourceType,
        transformation,
        expires_at:Math.round(Date.now()/1000)+expiresInSeconds
    })
}

static getPrivateDownloadUrl(
    publicId:string,
    format:string,
    resourceType:ResourceType = "image",
    expiresInSeconds = 3600

):string{
    return cloudinary.utils.private_download_url(publicId, format,{
        resource_type: resourceType,
        type:"authenticated",
        expires_at:Math.round(Date.now()/1000)+ expiresInSeconds
    })
}

// ============= Get many files ============= //
 static listByPrefix(
    prefix: string,
    resourceType: ResourceType = "image",
    maxResults = 100,
    nextCursor?: string
  ) {
    return cloudinary.api.resources({
      type: "upload",
      prefix,
      resource_type: resourceType,
      max_results: maxResults,
      next_cursor: nextCursor,
    });
  }

// ============= Delete file ============= //
 static deleteFile(publicId: string, resourceType: ResourceType = "image") {
    return cloudinary.uploader.destroy(publicId, {
      resource_type: resourceType,
      invalidate: true,
    });
  }

// ============= Delete many files ============= //

  static deleteMany(publicIds: string[], resourceType: ResourceType = "image") {
    return cloudinary.api.delete_resources(publicIds, {
      resource_type: resourceType,
      invalidate: true,
    });
  }

// ============= Delete folder ============= //

 static deleteFolder(path: string) {
    return cloudinary.api.delete_folder(path);
  }


}


