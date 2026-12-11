import { signInschema, signUpSchema } from "@repo/common/types";
import { Request, Response } from "express";
import { db } from "@repo/db";
import bcrypt from "bcryptjs";
import { createSession } from "../utils/session";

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
            const [isExistEmail, isExistsUsername] = await Promise.all([
                db.orm.public.User.where({ email }).first(),
                db.orm.public.User.where({ username }).first(),
            ]);

            if (isExistEmail || isExistsUsername) {
                return res.status(409).json({
                    message: isExistEmail
                        ? "email already exists"
                        : "username already exists",
                });
            }

            const hashedPassword = await bcrypt.hash(password, 10);
            const newUser = await db.orm.public.User.select(
                "id",
                "username",
                "email",
                "createdAt",
            ).create({
                username: username,
                email: email,
                password: hashedPassword,
            });

            await createSession(res, newUser.id);

            return res.status(201).json({
                message: "user successfully registered",
                user: newUser,
            });
        } catch (error) {
            console.log("signup failed with error : ", error);
            return res.status(500).json({
                message: "failed to signup user",
            });
        }
    },
    signIn: async (req: Request, res: Response) => {
        try {
            const body = req.body;
            const { success, error, data } = signInschema.safeParse(body);
            if (!success) {
                return res.status(400).json({
                    message: "invalid request body",
                    error: error,
                });
            }
            const { email, password } = data;
            const isEmailExists = await db.orm.public.User.where({
                email,
            }).first();
            if (!isEmailExists) {
                return res.status(404).json({
                    message: "user not found",
                });
            }

            const hashedPassword = isEmailExists.password;
            const isValidPassword = await bcrypt.compare(
                password,
                hashedPassword,
            );
            if (!isValidPassword) {
                return res.status(401).json({
                    message: "incorrect password",
                });
            }

            const userId = isEmailExists.id;
            await createSession(res, userId);

            return res.status(200).json({
                message: "login successfully",
            });
        } catch (error) {
            console.log("signin failed with error : ", error);
            return res.status(500).json({
                message: "failed to signin user",
            });
        }
    },
};
