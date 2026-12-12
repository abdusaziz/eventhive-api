import { Router } from "express";
import { bookingController } from "./bookings.controller";
import authMiddleware from "../../middleware/auth.middleware";
import { USER_ROLE } from "../../types";

const router = Router();

router.post("/", authMiddleware(USER_ROLE.organizer,USER_ROLE.attendee), bookingController.bookEvent);
router.get("/", authMiddleware(USER_ROLE.organizer,USER_ROLE.attendee), bookingController.getUserBookings);
router.patch("/:id/cancel", authMiddleware(USER_ROLE.organizer,USER_ROLE.attendee), bookingController.cancelBooking);


export const bookingRoute = router;