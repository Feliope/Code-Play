import { Request, Response } from "express";
import { PrismaClient } from "../generated/prisma";

const prisma = new PrismaClient();

export const registerBadge = async (req: Request, res: Response) => {
 const name = req.body.name;

 if (!name) {
  return res.status(400).json({ message: "Badge name is required." });
 }

 try {
  const newBadge = await prisma.badge.create({
   data: {
    name,
   },
  });
  res
   .status(201)
   .json({ message: "Badge registered successfully.", badge: newBadge });
 } catch (error) {
  console.error(error);
  res.status(500).json({ message: "Internal server error." });
 }
};

export const assignBadgeToUser = async (req: Request, res: Response) => {
 try {
  const badgeId = req.body.badgeId;
  if (!badgeId) {
   return res.status(400).json({ message: "Badge ID is required." });
  }

  const userId = (req as any).user.userId;
  if (!userId) {
   return res.status(400).json({ message: "Unauthorized access." });
  }

  const [user, badge] = await Promise.all([
   prisma.user.findUnique({
    where: { id: userId },
    include: { badges: true },
   }),
   prisma.badge.findUnique({
    where: { id: badgeId },
   }),
  ]);

  if (!user) {
   return res.status(404).json({ message: "User not found." });
  }
  if (!badge) {
   return res.status(404).json({ message: "Badge not found." });
  }
  const alreadyHasBadge = user.badges.some((ub) => ub.badgeId === badgeId);
  if (alreadyHasBadge) {
   return res.status(400).json({ message: "User already has this badge." });
  }

  const newUserBadge = await prisma.userBadge.create({
   data: {
    userId: userId,
    badgeId: badgeId,
   },
   include: {
    badge: true,
   },
  });

  res.status(201).json({
   message: "Badge assigned to user successfully.",
   userBadge: newUserBadge,
  });
 } catch (error) {
  console.error(error);
  res.status(500).json({ message: "Internal server error." });
 }
};

export const listBadges = async (req: Request, res: Response) => {
  try {
    const badges = await prisma.badge.findMany({
      select: {
        id: true,
        name: true,
      },
      orderBy: {
        name: "asc",
      },
    });

    res.status(200).json(badges);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Internal server error." });
  }
}