import WebSocket, { WebSocketServer } from "ws";
import jwt from "jsonwebtoken";
import { env } from "@repo/backend-common/config";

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
    rooms: string[];
    ws: WebSocket;
}

interface IncomingData {
    type: string;
    roomId: number;
}

const users: Users[] = [];

function checkIsAuthenticated(token: string): string | null {
    const decoded = jwt.verify(token, env.ACCESS_TOKEN_SECRET);
    if (!decoded || typeof decoded == "string") {
        return null;
    }

    return decoded.userId;
}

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

    const userId = checkIsAuthenticated(token);
    if (!userId) {
        ws.close();
        return;
    }

    users.push({
        userId: Number(userId),
        rooms: [],
        ws: ws,
    });

    // data : {type : "join-room", roomId : 123}
    ws.on("message", (data) => {
        ws.on("message", (data) => {
            // TODO: check for the format of the incoming data
            const parsedData: IncomingData = JSON.parse(data.toString());
            const validUser = users.find((user) => user.ws === ws);
            if (!validUser) {
                return;
            }

            if (parsedData.type === "join-room") {
                const roomId = parsedData.roomId.toString();
                if (!validUser.rooms.includes(roomId)) {
                    validUser.rooms.push(roomId);
                }
            }
            if (parsedData.type === "leave-room") {
                const roomId = parsedData.roomId.toString();
                validUser.rooms = validUser.rooms.filter(
                    (room) => room !== roomId,
                );
            }
        });
    });
});
