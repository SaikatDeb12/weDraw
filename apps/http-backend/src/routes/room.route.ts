import { Router, type Router as ExpressRouter } from "express";
import { roomController } from "../controllers/room.controller";
import { authMiddleware } from "../middlewares/auth.middleware";

const { createRoom, getRoomId } = roomController;

export const roomRouter: ExpressRouter = Router();
roomRouter.post("/", authMiddleware, createRoom);
roomRouter.post("/get-roomId", authMiddleware, getRoomId);
