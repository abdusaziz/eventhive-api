import { Router, type Request, type Response } from "express";
import { authController } from "./auth.controller";

const router = Router();

router.get("/",authController.getAllUser);
router.post("/signup",authController.createUser);
router.post("/login",authController.loginUser);

export const authRoute = router;