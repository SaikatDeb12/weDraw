import * as z from "zod";

export const signUpSchema = z.object({
    username: z.string().min(3).max(20),
    email: z.email(),
    password: z.string().min(4).max(15),
});

export const signInschema = z.object({
    email: z.email(),
    password: z.string(),
});
