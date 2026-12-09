import { Router, type Request, type Response } from 'express';
import { eventsController } from './events.controller';
import authMiddleware from '../../middleware/auth.middleware';
import { USER_ROLE } from '../../types';
const router = Router();

router.post("/", authMiddleware(USER_ROLE.organizer), eventsController.create);
router.get("/", eventsController.getAll);
router.get("/:id", eventsController.getSingle);
router.patch("/:id",authMiddleware(USER_ROLE.organizer),eventsController.update)
router.delete("/:id",authMiddleware(USER_ROLE.organizer),eventsController.remove)

export const eventsRoute = router;