import jwt from "jsonwebtoken";
import User from "../model/user.js";
import { check } from "../check.js";
export async function protect(req, res, next) {
  let payload;
  try {
    payload = jwt.verify(
      req.headers.authorization?.match(/^Bearer (\S+)$/)?.[1],
      process.env.JWT_SECRET,
    );
  } catch {
    return res.status(401).json({ message: "Please log in again" });
  }
  const user = await User.findById(payload.id).select("-hashed_password");
  check(
    user?.active && user.version === payload.version,
    "Session expired",
    401,
  );
  req.user = user;
  next();
}
export const allow =
  (...roles) =>
  (req, res, next) => {
    check(roles.includes(req.user.role), "Access denied", 403);
    next();
  };
