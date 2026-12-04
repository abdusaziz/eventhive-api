import { Router, type Request, type Response } from 'express';
import { eventsController } from './events.controller';
import authMiddleware from '../../middleware/auth.middleware';
const router = Router();

router.post("/", authMiddleware, eventsController.create);
router.get("/", authMiddleware,eventsController.getAll);

export const eventsRoute = router;