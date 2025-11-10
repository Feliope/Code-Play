import "dotenv/config";
import { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";

interface AuthenticatedRequest extends Request {
 user?: any;
}

export const authenticateToken = (
 req: AuthenticatedRequest,
 res: Response,
 next: NextFunction
) => {
 const authHeader = req.headers["authorization"];
 const token = authHeader && authHeader.split(" ")[1];

 if (!token) {
  return res.status(401).json({ message: "Authentication token is required." });
 }

 jwt.verify(token, process.env.JWT_SECRET!, (err: any, user: any) => {
  if (err) {
   return res.status(403).json({ message: "Invalid or expired token." });
  }
  req.user = user;
  next();
 });
};
