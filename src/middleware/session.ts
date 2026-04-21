import { Request, Response, NextFunction } from "express";
import { verifySession } from "../lib/jwt.js";

/**
 * Validates the Bearer session token issued by POST /session.
 * Attaches the decoded payload to req.session on success.
 */
export async function requireSession(
  req: Request,
  res: Response,
  next: NextFunction
) {
  const auth = req.headers.authorization;

  if (!auth?.startsWith("Bearer ")) {
    res.status(401).json({
      error: "Session token required. POST /session to purchase one.",
    });
    return;
  }

  try {
    const payload = await verifySession(auth.slice(7));
    (req as any).session = payload;
    next();
  } catch {
    res.status(401).json({ error: "Invalid or expired session token." });
  }
}
