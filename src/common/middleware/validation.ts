import type { Request, Response, NextFunction } from "express";
import type { ZodType } from "zod";

type ReqType = keyof Request;  //request type (body or param or query)
type SchemaType = Partial<Record<ReqType, ZodType>>; // zodType for the schema type

export const Validation = (schema: SchemaType) => {
  return async (req: Request, res: Response, next: NextFunction) => {
    const ResultError: string[] = [];

    for (const key of Object.keys(schema) as ReqType[]) {
      if(req.file){
        req.body.attachment = req.file
      }
      if(req.files){
        req.body.attachments = req.files
      }
      if (!schema[key]) continue;  // skip the next step
      const result = schema[key].safeParse(req[key]);
      if (!result.success) {
        ResultError.push(...result.error.issues.map((issue)=>`${issue.path.join(".")}:${issue.message}`));
      }
    }

    if (ResultError.length > 0) {
      throw new Error(ResultError.join(","), {cause:400});
    }

    next();
  };
};