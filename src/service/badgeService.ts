import { Prisma } from "../generated/prisma";
import { prisma } from "../lib/prisma";

export const registerBadgeService = async (
 name: string,
 description: string,
 problemId: string
) => {
 try {
  const newBadge = await prisma.badge.create({
   data: {
    name,
    description,
    problemId,
   },
  });

  return newBadge;
 } catch (error) {
  if (
   error instanceof Prisma.PrismaClientKnownRequestError &&
   error.code === "P2002"
  ) {
   const field = (error.meta?.target as string[])[0];
   if (field === "name") {
    throw new Error("Badge name already exists.");
   }
   if (field === "problemId") {
    throw new Error("This problem already has a badge.");
   }
  }
  throw error;
 }
};

export const getAllBadgesService = async () => {
 const badges = await prisma.badge.findMany({
  select: {
   id: true,
   name: true,
   description: true,
   problemId: true,
  },
  orderBy: {
   name: "asc",
  },
 });

 return badges;
};

export const awardBadgeForProblemService = async (
 userId: string,
 problemId: string
) => {
 const badge = await prisma.badge.findUnique({
  where: { problemId: problemId },
 });

 if (!badge) {
  return;
 }

 const existingAward = await prisma.userBadge.findFirst({
  where: {
   userId: userId,
   badgeId: badge.id,
  },
 });

 if (existingAward) {
  return;
 }

 const newUserBadge = await prisma.userBadge.create({
  data: {
   userId: userId,
   badgeId: badge.id,
  },
 });

 return newUserBadge;
};
