import express, { type Application, type Request, type Response } from "express";
import config from "./config";
import { authRoute } from "./moduls/auth/auth.route";
import { eventsRoute } from "./moduls/events/events.route";
import authMiddleware from "./middleware/auth.middleware";
import logger from "./middleware/logger.middleware";
import globalErrorHandler from "./middleware/globalErrorHandler.middleware";
import { bookingRoute } from "./moduls/bookings/bookings.route";

const app: Application = express();
const port = config.port;

app.use(express.json());
app.use(express.text());
app.use(express.urlencoded({extended:true}));
app.use(logger);

app.use("/api/v1/auth/", authRoute);
app.use("/api/v1/events/", eventsRoute);
app.use("/api/v1/bookings/", bookingRoute);



app.get('/', (req:Request, res:Response) => {
  // const {user_name,email,password} = req.body;

  res.status(200).json({
    success:true,
    message:"this is a test api",
    // data:{user_name,email}
  });

})

app.use(globalErrorHandler);

export default app;