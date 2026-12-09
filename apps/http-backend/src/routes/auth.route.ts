import { Router } from "express";
import { authController } from "../controllers/auth.controller.js";

const { signUp, signIn } = authController;

export const authRouter = Router();
authRouter.post("/signup", signUp);
authRouter.post("/signin", signIn);
