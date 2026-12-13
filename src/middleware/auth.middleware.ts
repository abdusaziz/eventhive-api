import { type Request, type Response, type NextFunction } from 'express';
import jwt, { type JwtPayload } from 'jsonwebtoken';
import config from '../config';
import { pool } from '../db';
import type { Role } from '../types';// Adjust path to your AppError class
import { AppError } from '../utils/AppError';

interface CustomJwtPayload extends JwtPayload {
  id: number;
  role: Role;
}

const authMiddleware = (...roles: Role[]) => {
  return async (req: Request, res: Response, next: NextFunction) => {
    try {
      const authHeader = req.headers.authorization;

      if (!authHeader) {
        throw new AppError(401, 'Unauthorized: Missing / Invalid token');
      }

      const token = authHeader.startsWith('Bearer ')
        ? authHeader.slice(7).trim()
        : authHeader.trim();

      if (!token) {
        throw new AppError(401, 'Unauthorized: Missing / Invalid token');
      }

      let decoded: CustomJwtPayload;
      try {
        decoded = jwt.verify(token, config.jwt_secret as string) as CustomJwtPayload;
      } catch {
        throw new AppError(401, 'Unauthorized: Invalid Token');
      }

      if (!decoded?.id) {
        throw new AppError(401, 'Unauthorized');
      }

      const userResult = await pool.query(
        'SELECT id, name, email, role FROM users WHERE id = $1',
        [decoded.id]
      );

      if (userResult.rowCount === 0) {
        throw new AppError(401, 'Unauthorized: User not found.');
      }

      const currentUser = userResult.rows[0];

      if (roles.length > 0 && !roles.includes(currentUser.role)) {
        throw new AppError(403, 'Forbidden: Role not matched.');
      }

      req.user = {
        id: currentUser.id,
        role: currentUser.role,
      };

      next();
    } catch (error) {
      next(error);
    }
  };
};

export default authMiddleware;
