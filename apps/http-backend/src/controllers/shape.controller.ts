import { db } from "@repo/db";
import { Request, Response } from "express";

export const shapeController = {
    getAllShapes: async (req: Request, res: Response) => {
        try {
            const roomId = Number(req.params.roomId);
            if (!Number.isSafeInteger(roomId) || roomId <= 0) {
                return res.status(400).json({ message: "invalid room id" });
            }
            const shapes = await db.orm.public.Shape.where({ roomId })
                .orderBy([(shape) => shape.id.asc()])
                .all();
            return res.status(200).json({ message: "fetched shapes", shapes });
        } catch (error) {
            console.log("error getting shapes");
            return res.status(500).json({ message: "failed to fetch shapes" });
        }
    },
};
