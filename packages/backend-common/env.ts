import * as z from "zod";
import "dotenv/config";
const envSchema = z.object({
    JWT_Secret: z.string(),
    PORT: z.coerce.string(),
    DATABASE_URL: z.string(),
    REFRESH_TOKEN_SECRET: z.string().length(32),
    ACCESS_TOKEN_SECRET: z.string().length(32),
    NODE_ENV: z.string().default("developement"),
});

export const env = envSchema.parse(process.env);
// when we are exporting something we need to write this is package.json
// "exports": { "./config": "./env.ts" },
