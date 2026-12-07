import * as z from "zod";
import "dotenv/config";

const envSchema = z.object({
    PORT: z.coerce.string(),
});

export const env = envSchema.parse(process.env);
