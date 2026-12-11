import { Response } from "express";
import jwt from "jsonwebtoken";
import { env } from "@repo/backend-common/config";
import { CookieOptions } from "express";

export const ACCESS_TOKEN = "accessToken";
export const REFRESH_TOKEN = "refreshToken";

const cookieOptions: CookieOptions = {
    httpOnly: true,
    secure: env.NODE_ENV == "production",
    sameSite: "lax",
    path: "/",
};

export const createSession = async (res: Response, userId: number) => {
    const accessToken = jwt.sign({ userId: userId }, env.ACCESS_TOKEN_SECRET, {
        expiresIn: "15m",
    });
    const refreshToken = jwt.sign(
        { userId: userId },
        env.REFRESH_TOKEN_SECRET,
        { expiresIn: "7d" },
    );

    res.cookie(ACCESS_TOKEN, accessToken, {
        ...cookieOptions,
        maxAge: 15 * 60 * 1000,
    });

    res.cookie(REFRESH_TOKEN, refreshToken, {
        ...cookieOptions,
        maxAge: 7 * 24 * 60 * 60 * 1000,
    });
};

export const clearSession = (res: Response) => {
    res.clearCookie(ACCESS_TOKEN, cookieOptions);
    res.clearCookie(REFRESH_TOKEN, cookieOptions);
    res.clearCookie(REFRESH_TOKEN, cookieOptions);
};
