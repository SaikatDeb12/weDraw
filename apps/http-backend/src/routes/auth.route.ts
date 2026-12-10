import { Router, type Router as ExpressRouter } from "express";
import { authController } from "../controllers/auth.controller.js";

const { signUp, signIn } = authController;

export const authRouter: ExpressRouter = Router();
authRouter.post("/signup", signUp);
authRouter.post("/signin", signIn);
