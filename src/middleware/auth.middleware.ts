import { type Request, type Response, type NextFunction } from 'express';
import jwt, { type JwtPayload } from 'jsonwebtoken';
import config from '../config';
import { pool } from '../db';

const authMiddleware = async (req: Request, res: Response, next: NextFunction) => {
  const token = req.headers.authorization;

  if(!token){
    return res.status(401).json({
      "success": false,
      "message": "Unauthorised access!!"
    });
  }

  const decode = jwt.verify(token,config.jwt_secret) as JwtPayload;
  const user = await pool.query(`
    select id,name,email,role from users where id=$1
    `,[decode.id]);
    
    if(user.rowCount === 0){
        return res.status(404).json({
      "success": false,
      "message": "User not found!!"
    });
    }
    req.user = decode;
    console.log(req.user)
  next();
};

export default authMiddleware;