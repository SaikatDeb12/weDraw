import { Router, type Router as ExpressRouter } from "express";
import { chatController } from "../controllers/chat.controller";
import { authMiddleware } from "../middlewares/auth.middleware";

const { getChats } = chatController;
export const chatRouter: ExpressRouter = Router();
chatRouter.get("/:roomId", authMiddleware, getChats);
