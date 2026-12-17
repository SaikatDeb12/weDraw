import express from "express";
import cookieParser from "cookie-parser";
import cors from "cors";
import { env } from "@repo/backend-common/config";
import { authRouter } from "./routes/auth.route.js";
import { checkHealth } from "./routes/health.route.js";
import { roomRouter } from "./routes/room.route.js";
import { chatRouter } from "./routes/chat.route.js";
import { shapeRouter } from "./routes/shape.router.js";

const app = express();
app.use(express.json());
app.use(cookieParser());
app.use(cors({ origin: "http://localhost:3000", credentials: true }));

app.get("/", checkHealth);
app.use("/api/v1/auth", authRouter);
app.use("/api/v1/room", roomRouter);
app.use("/api/v1/chat", chatRouter);
app.use("/api/v1/shapes", shapeRouter);

// if any error, we handle using try, catch
app.listen(env.PORT, () => console.log(`server running at PORT : ${env.PORT}`));
