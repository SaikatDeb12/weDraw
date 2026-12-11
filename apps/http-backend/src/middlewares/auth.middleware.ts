import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { ACCESS_TOKEN } from "../utils/session";
import { env } from "@repo/backend-common/config";

export const authMiddleware = async (
    req: Request,
    res: Response,
    next: NextFunction,
) => {
    try {
        const token = req.cookies[ACCESS_TOKEN];
        if (!token) {
            return res.status(401).json({ message: "token not found" });
        }

        const decoded = jwt.verify(token, env.ACCESS_TOKEN_SECRET);
        if (!decoded) {
            return res.status(401).json({ message: "invalid token" });
        }

        if (typeof decoded == "string") {
            return res.status(401).json({ message: "invalid token" });
        }

        req.userId = decoded.userId;
        next();
    } catch (error) {
        return res.status(401).json({ message: "invalid token" });
    }
};
