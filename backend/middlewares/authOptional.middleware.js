import jwt from "jsonwebtoken";
import User from "../models/User.js";

/**
 * Optional auth middleware:
 * - If token exists and valid, set req.user then continue
 * - If missing/invalid, continue as guest (do NOT 401)
 *
 * Supports cookie token ("token") and Authorization: Bearer <token>
 */
export default async function authOptional(req, res, next) {
  try {
    let token = req.cookies?.token;

    if (!token) {
      const authHeader =
        req.header("Authorization") || req.header("authorization");
      if (authHeader && authHeader.startsWith("Bearer ")) {
        token = authHeader.replace("Bearer ", "").trim();
      }
    }

    if (!token) return next();

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.id).select("-password");
    if (!user) return next();

    req.user = {
      id: user._id.toString(),
      name: user.name,
      email: user.email,
      role: user.role || "student",
    };

    return next();
  } catch {
    return next();
  }
}
