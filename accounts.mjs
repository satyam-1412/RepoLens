import express from "express";
import jwt from "jsonwebtoken";
import cookieParser from "cookie-parser";
import { rateLimit } from "express-rate-limit";
import { PrismaClient } from "@prisma/client";
import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
const derive = promisify(scrypt);
export const db = new PrismaClient();
const cookie = "repolens_session";
const options = {
  httpOnly: true,
  sameSite: "strict",
  secure: process.env.NODE_ENV === "production",
  path: "/api",
};
const router = express.Router();
export default router;
router.use(cookieParser(), (req, res, next) => {
  res.set("Cache-Control", "no-store");
  try {
    const data = jwt.verify(req.cookies[cookie], process.env.JWT_SECRET, {
      algorithms: ["HS256"],
      issuer: "repolens",
    });
    req.account = { id: data.sub, email: data.email };
  } catch {}
  next();
});
router.get("/auth/me", (req, res) => res.json(req.account || null));
router.use(
  "/auth",
  (req, res, next) =>
    req.is("application/json") ? next() : res.sendStatus(415),
  express.json({ limit: "4kb" }),
);
router.post("/auth/logout", (req, res) =>
  res.clearCookie(cookie, options).json(null),
);
router.post(
  ["/auth/register", "/auth/login"],
  rateLimit({
    windowMs: 60000,
    limit: 15,
    message: { error: "Too many attempts. Retry in a minute." },
  }),
  async (req, res) => {
    const secret = process.env.JWT_SECRET;
    if (!secret || secret.length < 32 || !process.env.DATABASE_URL)
      return res
        .status(503)
        .json({ error: "Configure DATABASE_URL and JWT_SECRET first." });
    const email =
      typeof req.body?.email === "string"
        ? req.body.email.trim().toLowerCase()
        : "";
    const password = req.body?.password;
    if (
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
      email.length > 254 ||
      typeof password !== "string" ||
      password.length < 12 ||
      password.length > 256
    )
      return res
        .status(400)
        .json({
          error: "Use a valid email and a password of 12 to 256 characters.",
        });
    let user;
    if (req.path === "/auth/register") {
      const salt = randomBytes(16).toString("hex");
      const hash = await derive(password, salt, 64);
      user = await db.user.create({
        data: { email, passwordHash: salt + ":" + hash.toString("hex") },
      });
    } else {
      user = await db.user.findUnique({ where: { email } });
      const [salt, hash] = user?.passwordHash.split(":") || [
        randomBytes(16).toString("hex"),
      ];
      const actual = await derive(password, salt, 64);
      if (!user || !timingSafeEqual(actual, Buffer.from(hash, "hex")))
        return res.status(401).json({ error: "Incorrect email or password." });
    }
    const token = jwt.sign({ email }, secret, {
      subject: user.id,
      issuer: "repolens",
      expiresIn: "7d",
    });
    res
      .cookie(cookie, token, { ...options, maxAge: 604800000 })
      .json({ email, id: user.id });
  },
);
router.use("/history", (req, res, next) =>
  req.account
    ? next()
    : res.status(401).json({ error: "Please sign in again." }),
);
router.get("/history", async (req, res) =>
  res.json(
    await db.report.findMany({
      where: { userId: req.account.id },
      select: { id: true, name: true, createdAt: true },
      orderBy: { createdAt: "desc" },
    }),
  ),
);
router.get("/history/:id", async (req, res) => {
  const row = await db.report.findFirst({
    where: { userId: req.account.id, id: req.params.id },
  });
  if (!row) return res.status(404).json({ error: "Report unavailable." });
  res.json(row.snapshot);
});
router.use((err, req, res, next) => {
  if (err.code === "P2002")
    return res.status(409).json({ error: "That email is already registered." });
  res
    .status(503)
    .json({
      error: "Account service unavailable. Check your database connection.",
    });
});
export async function saveReport(account, result) {
  if (!account) return;
  try {
    await db.report.create({
      data: {
        userId: account.id,
        name: result.name,
        snapshot: JSON.parse(JSON.stringify(result)),
      },
    });
    result.saved = true;
  } catch {
    result.warnings.push(
      "Report could not be saved. Check your connection and sign in again.",
    );
  }
}
