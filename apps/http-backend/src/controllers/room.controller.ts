import { createRoomSchema, slugSchema } from "@repo/common/types";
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
    getRoomId: async (req: Request, res: Response) => {
        try {
            const { success, error, data } = slugSchema.safeParse(req.params);
            if (!success) {
                return res.status(400).json({
                    message: "invalid room slug",
                    error: error,
                });
            }

            const { slug } = data;
            const room = await db.orm.public.Room.where({
                slug: slug,
            }).first();
            if (!room) {
                return res.status(404).json({
                    message: "no such room found",
                });
            }

            return res.status(200).json({
                message: "room found",
                roomId: room.id,
            });
        } catch (error) {
            console.log("error getting the room", error);
            return res.status(500).json({
                message: "failed to get the room",
            });
        }
    },
};
