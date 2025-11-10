import bcrypt from "bcrypt";
import { Request, Response } from "express";
import jwt from "jsonwebtoken";
import { Prisma, PrismaClient } from "../generated/prisma";

const prisma = new PrismaClient();

export const registerUser = async (req: Request, res: Response) => {
 const { email, username, password } = req.body;

 if (!email || !username || !password) {
  return res
   .status(400)
   .json({ message: "Email, username and password are required." });
 }

 try {
  const existingUser = await prisma.user.findUnique({ where: { email } });

  if (existingUser) {
   return res.status(409).json({ message: "Email already exists." });
  }

  const hashedPassword = await bcrypt.hash(password, 10);

  const newUser = await prisma.user.create({
   data: {
    email,
    username,
    password: hashedPassword,
   },
  });

  const token = jwt.sign(
   { userId: newUser.id, email: newUser.email },
   process.env.JWT_SECRET!,
   { expiresIn: "1d" }
  );

  res.status(201).json({
   message: "User registered successfully.",
   userId: newUser.id,
   username: newUser.username,
   token,
  });
 } catch (error) {
  res.status(500).json({ message: "Internal server error." });
 }
};

export const loginUser = async (req: Request, res: Response) => {
 const { username, password } = req.body;

 if (!username || !password) {
  return res
   .status(400)
   .json({ message: "Username and password are required." });
 }

 try {
  const user = await prisma.user.findUnique({ where: { username } });

  if (!user) {
   return res.status(401).json({ message: "Invalid username" });
  }

  const passwordMatch = await bcrypt.compare(password, user.password);

  if (!passwordMatch) {
   return res.status(401).json({ message: "Invalid password." });
  }

  const token = jwt.sign(
   { userId: user.id, username: user.username },
   process.env.JWT_SECRET!,
   {
    expiresIn: "1d",
   }
  );

  res.status(200).json({
   message: "Login successful.",
   user: {
    userId: user.id,
    username: user.username,
    token,
   },
  });
 } catch (error) {
  res.status(500).json({ message: "Internal server error." });
 }
};

export const getUserProfile = async (req: Request, res: Response) => {
 const userId = (req as any).user.userId;

 if (!userId) {
  return res.status(400).json({ message: "Unauthorized access." });
 }

 try {
  const user = await prisma.user.findUnique({
   where: { id: userId },
   select: {
    username: true,
    xp: true,
    coins: true,
   },
  });

  if (!user) {
   return res.status(404).json({ message: "User not found." });
  }
  res.status(200).json({ user });
 } catch (error) {
  res.status(500).json({ message: "Internal server error." });
 }
};

export const updateUserProfile = async (req: Request, res: Response) => {
 const userId = (req as any).user.userId;
 const { username, xp, coins } = req.body;

 if (!userId) {
  return res.status(400).json({ message: "Unauthorized access." });
 }

 try {
  const dataToUpdate: { username?: string; xp?: number; coins?: number } = {};

  if (username) dataToUpdate.username = username;
  if (xp !== undefined) dataToUpdate.xp = xp;
  if (coins !== undefined) dataToUpdate.coins = coins;

  const updatedUser = await prisma.user.update({
   where: { id: userId },
   data: dataToUpdate,
   select: {
    username: true,
    xp: true,
    coins: true,
   },
  });

  res.status(200).json({
   message: "User profile updated successfully.",
   user: updatedUser,
  });
 } catch (error) {
  if (
   error instanceof Prisma.PrismaClientKnownRequestError &&
   error.code === "P2002"
  ) {
   return res.status(409).json({ message: "Username alredy used." });
  }
  console.error(error);
  res.status(500).json({ message: "Internal server error." });
 }
};

export const listInventory = async (req: Request, res: Response) => {
 const userId = (req as any).user.userId;
 if (!userId) {
  return res.status(400).json({ message: "Unauthorized access." });
 }
 try {
  const inventory = await prisma.userItem.findMany({
   where: { userId },
   include: { item: true },
  });
  res.status(200).json(inventory);
 } catch (error) {
  console.error(error);
  res.status(500).json({ message: "Internal server error." });
 }
};

export const listBadgesUser = async (req: Request, res: Response) => {
 const userId = (req as any).user.userId;
 if (!userId) {
  return res.status(400).json({ message: "Unauthorized access." });
 }

 try {
  const badges = await prisma.userBadge.findMany({
   where: { userId },
   include: { badge: true },
  });
  res.status(200).json(badges);
 } catch (error) {
  console.error(error);
  res.status(500).json({ message: "Internal server error." });
 }
};

export const listTrophiesUser = async (req: Request, res: Response) => {
 const userId = (req as any).user.userId;
 if (!userId) {
  return res.status(400).json({ message: "Unauthorized access." });
 }

 try {
  const trophies = await prisma.userTrophy.findMany({
   where: { userId },
   include: { trophy: true },
  });
  res.status(200).json(trophies);
 } catch (error) {
  console.error(error);
  res.status(500).json({ message: "Internal server error." });
 }
};
