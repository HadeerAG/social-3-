import * as z from "zod";
import { generalRules } from "../../common/utilities/generalRules";
import { allowEnum, AvilabilityEnum, OnModelEnum } from "../../common/enum/post.enum";


export const createCommentSchema = {
    body: z.strictObject({
        content: z.string().min(1).trim().optional(),
        attachments: z.array(generalRules.file).optional(),
        // refId:generalRules.id,
        onModel:z.enum(Object.values(OnModelEnum)),
        tags: z.array(generalRules.id).optional()
    })
    .superRefine((args, ctx) => {
        if (!args.content && !args.attachments?.length) {
            ctx.addIssue({
                code: "custom",
                message: "content is required",
                origin: ["content"]
            });
        }

        if (args?.tags?.length) {
            const uniqueTags = new Set(args.tags)
            if (args.tags.length !== uniqueTags.size) {
                ctx.addIssue({
                    code: "custom",
                    message: "There is duplication in tags id",
                    origin: ["tags"]
                });
            }
        }
    }),
    params: z.strictObject({
    postId: generalRules.id,
    commentId: generalRules.id.optional()
    })
};

export const updateCommentSchema = {
    body: z.strictObject({
        content: z.string().min(1).trim().optional(),
        attachments: z.array(generalRules.file).optional(),
        tags: z.array(generalRules.id).optional(),
        removeTags: z.array(generalRules.id).optional(),
        removeFiles: z.array(z.string()).optional()
    })
    .superRefine((args, ctx) => {
        if (!args.content && !args.attachments?.length) {
            ctx.addIssue({
                code: "custom",
                message: "content is required",
                origin: ["content"]
            });
        }

        if (args?.tags?.length) {
            const uniqueTags = new Set(args.tags)
            if (args.tags.length !== uniqueTags.size) {
                ctx.addIssue({
                    code: "custom",
                    message: "There is duplication in tags id",
                    origin: ["tags"]
                });
            }
        }
    })
};

export const deleteCommentSchema = {
    params: z.strictObject({
        commentId: generalRules.id,

    })

};

export const getPostCommentsSchema = {
    params: z.strictObject({
        postId: generalRules.id,

    })

};

export const createReplyCommentSchema ={
        body: z.strictObject({
        content: z.string().min(1).trim().optional(),
        attachments: z.array(generalRules.file).optional(),
        postId: generalRules.id,
        tags: z.array(generalRules.id).optional()
    })
    .superRefine((args, ctx) => {
        if (!args.content && !args.attachments?.length) {
            ctx.addIssue({
                code: "custom",
                message: "content is required",
                origin: ["content"]
            });
        }

        if (args?.tags?.length) {
            const uniqueTags = new Set(args.tags)
            if (args.tags.length !== uniqueTags.size) {
                ctx.addIssue({
                    code: "custom",
                    message: "There is duplication in tags id",
                    origin: ["tags"]
                });
            }
        }
    }),
    params: z.strictObject({
    commentId: generalRules.id
    })
}

