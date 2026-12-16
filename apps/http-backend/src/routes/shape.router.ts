import { Router, type Router as ExpressRouter } from "express";
import { shapeController } from "../controllers/shape.controller";
import { authMiddleware } from "../middlewares/auth.middleware";

export const shapeRouter: ExpressRouter = Router();
shapeRouter.get("/:roomId", authMiddleware, shapeController.getAllShapes);
