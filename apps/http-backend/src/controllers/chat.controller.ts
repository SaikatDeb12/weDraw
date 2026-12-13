import { db } from "@repo/db";
import { Request, Response } from "express";

export const chatController = {
    getChats: async (req: Request, res: Response) => {
        try {
            const roomId = Number(req.params.roomId);
            const messages = await db.orm.public.Chat.where({
                roomId: roomId,
            })
                .orderBy([(ele) => ele.id.desc()])
                .limit(10)
                .all();
            return res.status(200).json({
                message: "fetched all records",
                chats: messages,
            });
        } catch (error) {
            console.log("error getting chats", error);
            return res.status(500).json({
                message: "failed to fetch chats",
            });
        }
    },
};
