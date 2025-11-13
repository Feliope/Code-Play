import { Request, Response } from "express";
import { PrismaClient } from "../generated/prisma";

const prisma = new PrismaClient();

export const registerTrophy = async (req: Request, res: Response) => {
 const { name, description } = req.body;

 if (!name) {
  return res.status(400).json({ message: "Trophy name is required." });
 }

 try {
  const newTrophy = await prisma.trophy.create({
   data: {
    name,
    description,
   },
  });
  res.status(201).json({
   message: "Trophy registered successfully.",
   trophy: newTrophy,
  });
 } catch (error) {
  console.error(error);
  res.status(500).json({ message: "Internal server error." });
 }
};

export const assignTrophyToUser = async (req: Request, res: Response) => {
 try {
  const trophyId = req.body.trophyId;
  if (!trophyId) {
   return res.status(400).json({ message: "Trophy ID is required." });
  }

  const userId = (req as any).user.userId;
  if (!userId) {
   return res.status(400).json({ message: "Unauthorized access." });
  }

  const [user, trophy] = await Promise.all([
   prisma.user.findUnique({
    where: { id: userId },
    include: { trophies: true },
   }),
   prisma.trophy.findUnique({
    where: { id: trophyId },
   }),
  ]);

  if (!user) {
   return res.status(404).json({ message: "User not found." });
  }
  if (!trophy) {
   return res.status(404).json({ message: "Trophy not found." });
  }

  const alreadyHasTrophy = user.trophies.some((ut) => ut.trophyId === trophyId);
  if (alreadyHasTrophy) {
   return res.status(400).json({ message: "User already has this trophy." });
  }

  const newUserTrophy = await prisma.userTrophy.create({
   data: {
    userId: userId,
    trophyId: trophyId,
   },
   include: {
    trophy: true,
   },
  });

  res.status(201).json({
   message: "Trophy assigned successfully.",
   userTrophy: newUserTrophy,
  });
 } catch (error) {
  console.error(error);
  res.status(500).json({ message: "Internal server error." });
 }
};

export const listTrophies = async (req: Request, res: Response) => {
 try {
  const trophies = await prisma.trophy.findMany({
   select: {
    id: true,
    name: true,
   },
   orderBy: {
    name: "asc",
   },
  });
  res.status(200).json(trophies);
 } catch (error) {
  console.error(error);
  res.status(500).json({ message: "Internal server error." });
 }
};
