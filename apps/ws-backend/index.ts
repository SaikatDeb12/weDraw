import { WebSocketServer } from "ws";

const wss = new WebSocketServer({ port: 8001 });

wss.on("connection", (ws) => {
    ws.on("error", console.error);
    ws.on("message", (data) => {
        ws.send("ping");
    });
});
