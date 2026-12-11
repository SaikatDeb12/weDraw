import { Router, type Router as ExpressRouter } from "express";
import { roomController } from "../controllers/room.controller";

const { createRoom } = roomController;

export const roomRouter: ExpressRouter = Router();
roomRouter.post("/room", createRoom);
