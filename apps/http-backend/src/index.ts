import express from "express";
import cookieParser from "cookie-parser";
import cors from "cors";
import { env } from "@repo/backend-common/config";
import { authRouter } from "./routes/auth.route.js";

const app = express();
app.use(express.json());
app.use(cookieParser());
app.use(cors({ origin: "http://localhost:3000", credentials: true }));

app.get("/", () => console.log("server is running..."));
app.get("/ap/v1/auth", authRouter);

function main() {
    // if any error, we handle using try, catch
    app.listen(env.PORT, () =>
        console.log(`server running at PORT : ${env.PORT}`),
    );
}
main();
