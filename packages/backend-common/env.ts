import * as z from "zod";
const envSchema = z.object({
    JWT_Secret: z.string(),
    PORT: z.coerce.string(),
    DATABASE_URL: z.string().length(32),
});

export const env = envSchema.parse(process.env);
// when we are exporting something we need to write this is package.json
// "exports": { "./config": "./env.ts" },
