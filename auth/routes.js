const crypto = require("crypto");
const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const { collection } = require("../db");
const { asyncRoute, HttpError } = require("../http");

const TOKEN_LIFETIME = "30d";
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const secret = () => {
  if (!process.env.JWT_SECRET) throw new Error("JWT_SECRET is not set");
  return process.env.JWT_SECRET;
};

const publicUser = (user) => ({ id: user._id, name: user.name, email: user.email });

const session = (user) => ({
  token: jwt.sign({ sub: user._id }, secret(), { expiresIn: TOKEN_LIFETIME }),
  user: publicUser(user),
});

// Sets req.userId from the "Authorization: Bearer <token>" header.
const requireAuth = (req, res, next) => {
  const token = /^Bearer (.+)$/.exec(req.get("Authorization") || "")?.[1];
  try {
    req.userId = jwt.verify(token, secret()).sub;
    next();
  } catch {
    res.status(401).json({ message: "Please log in again" });
  }
};

const router = express.Router();

router.post(
  "/signup",
  asyncRoute(async (req) => {
    const name = String(req.body?.name || "").trim();
    const email = String(req.body?.email || "").trim().toLowerCase();
    const password = String(req.body?.password || "");

    if (!name) throw new HttpError(400, "Enter your name");
    if (!EMAIL.test(email)) throw new HttpError(400, "Enter a valid email address");
    if (password.length < 8) throw new HttpError(400, "Password must be at least 8 characters");

    const user = {
      _id: crypto.randomUUID(),
      name,
      email,
      passwordHash: await bcrypt.hash(password, 10),
      createdAt: new Date(),
    };
    try {
      await (await collection("users")).insertOne(user);
    } catch (error) {
      if (error.code === 11000) throw new HttpError(409, "An account with this email already exists");
      throw error;
    }
    return session(user);
  })
);

router.post(
  "/login",
  asyncRoute(async (req) => {
    const email = String(req.body?.email || "").trim().toLowerCase();
    const user = await (await collection("users")).findOne({ email });
    const ok = user && (await bcrypt.compare(String(req.body?.password || ""), user.passwordHash));
    if (!ok) throw new HttpError(401, "Email or password is wrong");
    return session(user);
  })
);

router.get(
  "/me",
  requireAuth,
  asyncRoute(async (req) => {
    const user = await (await collection("users")).findOne({ _id: req.userId });
    if (!user) throw new HttpError(401, "Please log in again");
    return { user: publicUser(user) };
  })
);

module.exports = { router, requireAuth };
