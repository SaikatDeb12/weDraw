import { WebSocketServer } from "ws";
import jwt, { type JwtPayload } from "jsonwebtoken";
import { env } from "@repo/backend-common/config";

const wss = new WebSocketServer({ port: 8001 });

wss.on("connection", (ws, request) => {
    // first thing : extract token and check if they are login
    const url = request.url;
    if (!url) {
        return;
    }

    const queryParam = new URLSearchParams(url.split("?")[1]);
    const token = queryParam.get("token");
    if (!token) {
        return;
    }

    const decoded = jwt.verify(token, env.JWT_Secret as string);
    if (typeof decoded == "string") {
        ws.close();
        return;
    }

    if (!decoded.userId) {
        ws.close();
        return;
    }

    ws.on("error", console.error);
    ws.on("message", (data) => {
        ws.send("ping");
    });
});
