import * as z from "zod";
const envSchema = z.object({
    JWT_Secret: z.string(),
    PORT: z.coerce.string(),
});

export const env = envSchema.parse(process.env);
