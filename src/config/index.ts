import dotenv from "dotenv"
import path from "path";

dotenv.config({
    path: path.join(process.cwd(),'.env')
});

const config = {
    connection_string: process.env.DATABASE_URL,
    jwt_secret: process.env.JWT_SECRET as string,
    jwt_expires_in: process.env.JWT_EXPIRES_IN,
    port: process.env.PORT
};

export default config;