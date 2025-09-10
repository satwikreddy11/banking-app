import jwt from "jsonwebtoken";

export const authMiddleWare = (req, res, next) => {
  const authHeader = req.headers.authorization;
  const token = authHeader?.split(" ")[1];

  if (token) {
    try {
      const payload = jwt.verify(token, process.env.JWT_SECRET);
      req.user = payload; // { userId, ... }
    } catch (err) {
      req.user = null;
    }
  } else {
    req.user = null;
  }

  // Only call next if provided (Express usage)
  if (next) {
    next();
  }
};
