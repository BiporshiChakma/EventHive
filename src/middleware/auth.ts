
import type { Request, Response, NextFunction } from "express";
import jwt, { type JwtPayload } from "jsonwebtoken";

import { Role } from "../type/index.js";
import config from "../config/env.js";
import { pool } from "../config/db.js";


const auth = (...roles: Role[]) => {
  return async (req: Request, res: Response, next: NextFunction) => {
    try {
  
      const authHeader = req.headers.authorization;

     if (!authHeader) {
  return res.status(401).json({
    success: false,
    message: "Unauthorized access!",
  });
}

const token = authHeader.startsWith("Bearer ")
  ? authHeader.split(" ")[1]
  : authHeader;

if (!token) {
  return res.status(401).json({
    success: false,
    message: "Unauthorized access!",
  });
}

        
      const decoded = jwt.verify(
        token,
        config.jwt_secret as string
      );

      if (typeof decoded === "string" || !decoded.email) {
        return res.status(401).json({
          success: false,
          message: "Invalid token",
        });
      }

      const result = await pool.query(
        `SELECT id, name, email, role 
         FROM users
         WHERE email = $1`,
        [decoded.email]
      );


      if (result.rows.length === 0) {
        return res.status(404).json({
          success: false,
          message: "User not found",
        });
      }

      const user = result.rows[0];

   
      if (roles.length > 0 && !roles.includes(user.role)) {
        return res.status(403).json({
          success: false,
          message: "You do not have permission",
        });
      }

  
      req.User = {
        ...decoded,
        id: user.id,
        email: user.email,
        role: user.role,
      };

    
      next();

    } catch (error) {
      if (
        error instanceof jwt.JsonWebTokenError ||
        error instanceof jwt.TokenExpiredError
      ) {
        return res.status(401).json({
          success: false,
          message: "Invalid or expired token",
        });
      }

      console.error("Authentication error:", error);

      return res.status(500).json({
        success: false,
        message: "Internal server error",
      });
    }
  };
};

export default auth;
