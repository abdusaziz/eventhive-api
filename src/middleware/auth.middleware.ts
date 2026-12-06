import { type Request, type Response, type NextFunction } from 'express';
import jwt, { type JwtPayload } from 'jsonwebtoken';
import config from '../config';
import { pool } from '../db';
import type { Role } from '../types';

const authMiddleware = (...roles:Role[]) => {
  return async (req: Request, res: Response, next: NextFunction) => {
    try {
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
        
        if(roles.length && !roles.includes(user.rows[0].role)){
          return res.status(404).json({
            "success": false,
            "message": "Unauthorized Access!!"
          });

        }
          
      req.user = decode;

      next();
    } catch (error) {
      next(error);
    }
  };
};

export default authMiddleware;