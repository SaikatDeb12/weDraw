import WebSocket, { WebSocketServer } from "ws";
import jwt from "jsonwebtoken";
import { env } from "@repo/backend-common/config";
import { db } from "@repo/db";
import { wsIncomingSchema } from "@repo/common/types";

// format of the user's data
// const user = [
//      {
//         userId : 1,
//         rooms : [roomId1, roomId2]
//      },
//      {
//          userId : 2,
//          rooms : [roomId1]
//          ws : socketId
//      }
// ]
const wss = new WebSocketServer({ port: 8001 });

interface Users {
    userId: number;
    rooms: number[];
    ws: WebSocket;
}

const users: Users[] = [];

function checkIsAuthenticated(token: string): number | null {
    try {
        const decoded = jwt.verify(token, env.ACCESS_TOKEN_SECRET);
        if (typeof decoded == "string") {
            return null;
        }
        console.log("userId : ", decoded.userId);

        return decoded.userId;
    } catch {
        return null;
    }
}

const broadcast = (roomId: number, payload: object) => {
    const text = JSON.stringify(payload);
    users.forEach((user) => {
        if (
            user.rooms.includes(roomId) &&
            user.ws.readyState == WebSocket.OPEN
        ) {
            user.ws.send(text);
        }
    });
};

wss.on("connection", (ws, request) => {
    // first thing : extract token and check if they are login
    const cookies = request.headers.cookie;

    if (!cookies) {
        ws.close();
        console.log("cookie not found");
        return;
    }

    const accessToken = cookies
        .split(";")
        .find((cookie) => cookie.trim().startsWith("accessToken="))
        ?.split("=")[1];

    if (!accessToken) {
        ws.close();
        console.log("token not found");
        return;
    }

    const userId = checkIsAuthenticated(accessToken);

    if (!userId) {
        ws.close();
        console.log("invalid token");
        return;
    }

    users.push({
        userId: userId,
        rooms: [],
        ws: ws,
    });

    // data : {type : "join-room", roomId : 123}
    ws.on("message", async (response) => {
        try {
            const { success, error, data } = wsIncomingSchema.safeParse(
                JSON.parse(response.toString()),
            );
            if (!success) {
                console.log("invalid message schema: ", error);
                return;
            }
            const msg = data;
            const validUser = users.find((user) => user.ws === ws);
            if (!validUser) {
                console.log("unauthorized user");
                return;
            }

            if (msg.type === "join-room") {
                console.log("inside join");
                const roomId = Number(msg.roomId);

                if (!validUser.rooms.includes(roomId)) {
                    validUser.rooms.push(roomId);
                }
                ws.send(JSON.stringify({ type: "joined", roomId }));
            }

            if (msg.type === "leave-room") {
                console.log("inside leave");
                validUser.rooms = validUser.rooms.filter(
                    (room) => room !== msg.roomId,
                );
                ws.send(`left the room with id : ${msg.roomId}`);
                return;
            }

            if (!validUser.rooms.includes(msg.roomId)) {
                return;
            }

            if (msg.type == "chat") {
                console.log("inside chat");
                const roomId = Number(msg.roomId);
                const message = msg.message?.trim();

                const savedChat = await db.orm.public.Chat.create({
                    userId: validUser.userId,
                    roomId: roomId,
                    message: message,
                });

                broadcast(roomId, {
                    type: "chat",
                    roomId: roomId,
                    chat: savedChat,
                });

                // users.forEach((user) => {
                //     if (user.rooms.includes(roomId)) {
                //         user.ws.send(
                //             JSON.stringify({
                //                 type: "chat",
                //                 roomId,
                //                 chat: savedChat,
                //             }),
                //         );
                //     }
                // });
            }
            if (msg.type === "add-shape") {
                console.log("inside add shape");
                const saved = await db.orm.public.Shape.create({
                    userId: validUser.userId,
                    roomId: msg.roomId,
                    type: msg.shape.type,
                    data: msg.shape.data,
                    color: msg.shape.color,
                });
                broadcast(msg.roomId, {
                    type: "shape-added",
                    roomId: msg.roomId,
                    shape: saved,
                });
            }

            if (msg.type === "delete-shape") {
                console.log("inside delete");
                // any user in the room can delete any shape in that room
                const shape = await db.orm.public.Shape.where({
                    id: msg.shapeId,
                    roomId: msg.roomId,
                }).first();
                if (!shape) return;

                await db.orm.public.Shape.where({ id: msg.shapeId }).delete();
                broadcast(msg.roomId, {
                    type: "shape-deleted",
                    roomId: msg.roomId,
                    shapeId: msg.shapeId,
                });
            }
        } catch (error) {
            console.log("Error occurred!", error);
            return;
        }
    });

    ws.on("close", () => {
        const index = users.findIndex((user) => user.ws === ws);

        if (index !== -1) {
            users.splice(index, 1);
        }

        console.log(`User ${userId} disconnected`);
    });
});
