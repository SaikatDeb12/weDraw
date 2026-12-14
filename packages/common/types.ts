import * as z from "zod";

export const signUpSchema = z.object({
    username: z.string().min(3).max(20),
    email: z.email(),
    password: z.string().min(4).max(20),
});

export const signInschema = z.object({
    email: z.email(),
    password: z.string().min(4).max(20),
});

export const createRoomSchema = z.object({
    name: z.string().min(3).max(20),
});

export const slugSchema = z.object({
    slug: z.string().min(1),
});

const responseSchema = z.object({
    message: z.string(),
    roomId: z.number().optional(),
});

export type responseType = z.infer<typeof responseSchema>;
