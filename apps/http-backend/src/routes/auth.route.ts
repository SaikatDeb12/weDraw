import { Router } from "express";
import { authController } from "../controllers/auth.js";

const { signUp, signIn } = authController;

const authRouter = Router();
authRouter.post("signup", signUp);
authRouter.post("signup", signIn);
