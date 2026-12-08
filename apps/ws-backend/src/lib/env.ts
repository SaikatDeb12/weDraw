import * as z from "zod";
import "dotenv/config";

const envSchema = z.object({
    JWT_Secret: z.string(),
});

export const env = envSchema.parse(process.env);
