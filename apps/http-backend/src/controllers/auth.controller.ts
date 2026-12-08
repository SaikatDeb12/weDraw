import { Request, Response } from "express";
import { signUpSchema } from "../utils/auth.js";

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
        } catch (error) {
            console.log("signup failed with error : ", error);
            return res.status(500).json({
                message: "failed to signup user",
            });
        }
    },
    signIn: async (req: Request, res: Response) => {
        try {
        } catch (error) {
            console.log("signin failed with error : ", error);
            return res.status(500).json({
                message: "failed to signin user",
            });
        }
    },
};
