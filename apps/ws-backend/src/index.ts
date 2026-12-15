import WebSocket, { WebSocketServer } from "ws";
import jwt from "jsonwebtoken";
import { env } from "@repo/backend-common/config";
import { db } from "@repo/db";
const wss = new WebSocketServer({ port: 8001 });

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

interface Users {
    userId: number;
    rooms: number[];
    ws: WebSocket;
}

type operationType = "join-room" | "leave-room" | "chat";

interface IncomingData {
    type: operationType;
    roomId: number;
    message?: string;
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
    ws.on("message", async (data) => {
        // TODO: check for the format of the incoming data
        try {
            const parsedData: IncomingData = JSON.parse(data.toString());
            const validUser = users.find((user) => user.ws === ws);
            if (!validUser) {
                console.log("unauthorized user");
                return;
            }

            if (parsedData.type === "join-room") {
                const roomId = parsedData.roomId;
                if (!validUser.rooms.includes(roomId)) {
                    validUser.rooms.push(roomId);
                }
                ws.send(`joined the room with id : ${roomId}`);
                console.log("user details", validUser.userId, validUser.rooms);
            }
            if (parsedData.type === "leave-room") {
                const roomId = parsedData.roomId;
                validUser.rooms = validUser.rooms.filter(
                    (room) => room !== roomId,
                );
                ws.send(`left the room with id : ${roomId}`);
                console.log("user details", validUser.userId, validUser.rooms);
            }

            if (parsedData.type == "chat") {
                const roomId = parsedData.roomId;
                const message = parsedData.message;

                // yeah, db call may fail, so better
                // use queue and then through pipeline can go to db eventually
                const savedChat = await db.orm.public.Chat.create({
                    userId: validUser.userId,
                    roomId: Number(roomId),
                    message: message ? message : "",
                });
                users.forEach((user) => {
                    if (user.rooms.includes(roomId)) {
                        user.ws.send(
                            JSON.stringify({
                                type: "chat",
                                roomId: roomId,
                                chat: savedChat,
                            }),
                        );
                    }
                });
                console.log("user details", validUser.userId, validUser.rooms);
            }
        } catch (error) {
            console.log("Error occurred!", error);
            return;
        }
    });
});
