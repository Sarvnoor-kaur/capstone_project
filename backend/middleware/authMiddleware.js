import jwt from "jsonwebtoken";
import User from "../models/User.js";

export const normalizeRole = (role) =>
  role === "counsellor" ? "counselor" : role;

export const protect = async (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader?.startsWith("Bearer ")) {
    return res.status(401).json({ message: "No token" });
  }

  const token = authHeader.split(" ")[1];

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = await User.findById(decoded.id).select("-passwordHash");
    if (!req.user) {
      return res.status(401).json({ message: "Invalid token" });
    }
    req.user.role = normalizeRole(req.user.role);
    next();
  } catch (err) {
    res.status(401).json({ message: "Invalid token" });
  }
};

export const requireRole = (roles) => (req, res, next) => {
  if (!roles.map(normalizeRole).includes(normalizeRole(req.user?.role))) {
    return res.status(403).json({ message: "Forbidden" });
  }
  next();
};