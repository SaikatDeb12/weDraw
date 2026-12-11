import { createRoomSchema } from "@repo/common/types";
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
        } catch (error) { }
    },
};
