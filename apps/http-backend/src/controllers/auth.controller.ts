import {
    createRoomSchema,
    signInschema,
    signUpSchema,
} from "@repo/common/types";
import { Request, Response } from "express";
import { db } from "@repo/db";

export const authController = {
    signUp: async (req: Request, res: Response) => {
        try {
            const body = req.body;
            const { success, error, data } = signUpSchema.safeParse(body);
            if (!success) {
                return res.status(400).json({
                    message: "invalid body",
                    error: error,
                });
            }
            const { username, email, password } = data;
            // here need to check if the username/email already exists or not
            const isExists = await db.orm.public.User.all();

            // if exists then we return
            //
            // if not exists we first hash the password using bcryptjs
            //
            // after hashing the password we then create a new record in db
            //
            // then we create a session, with jwt access and refresh token
        } catch (error) {
            console.log("signup failed with error : ", error);
            return res.status(500).json({
                message: "failed to signup user",
            });
        }
    },
    signIn: async (req: Request, res: Response) => {
        try {
            const body = req.body();
            const { success, error, data } = signInschema.safeParse(body);
            if (!success) {
                return res.status(400).json({
                    message: "invalid request body",
                    error: error,
                });
            }
            const { email, password } = data;
        } catch (error) {
            console.log("signin failed with error : ", error);
            return res.status(500).json({
                message: "failed to signin user",
            });
        }
    },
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
        } catch (error) { }
    },
};
