import { createRoomSchema } from "@repo/common/types";
import { db } from "@repo/db";
import { Request, Response } from "express";

export const roomController = {
    createRoom: async (req: Request, res: Response) => {
        try {
            const body = req.body;
            const { success, error, data } = createRoomSchema.safeParse(body);
            if (!success) {
                return res.status(400).json({
                    message: "invalid request body",
                    error: error,
                });
            }
            const { name } = data;
            const roomDetails = await db.orm.public.Room.select(
                "id",
                "slug",
                "createdAt",
            ).create({
                slug: name,
                adminId: Number(req.userId),
            });

            return res.status(201).json({
                message: "room created",
                room: roomDetails,
            });
        } catch (error) {
            return res.status(400).json({
                message: "room with this name already exists",
            });
        }
    },
};
