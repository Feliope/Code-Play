import { ClassProblem, Prisma } from "../generated/prisma";
import { prisma } from "../lib/prisma";

export const registerTrophyService = async (
 name: string,
 description: string,
 rewardXp: number,
 rewardCoins: number,
 classTrophy: ClassProblem
) => {
 try {
  const newTrophy = await prisma.trophy.create({
   data: {
    name,
    description,
    rewardXp,
    rewardCoins,
    class: classTrophy as ClassProblem,
   },
  });

  return newTrophy;
 } catch (error) {
  if (
   error instanceof Prisma.PrismaClientKnownRequestError &&
   error.code === "P2002"
  ) {
   const field = (error.meta?.target as string[])[0];
   if (field === "name") {
    throw new Error("Trophy name already exists.");
   }
   if (field === "class") {
    throw new Error("This class already has a trophy.");
   }
  }
  throw error;
 }
};

export const getAllTrophiesService = async () => {
 const trophies = await prisma.trophy.findMany({
  select: {
   id: true,
   name: true,
   description: true,
   rewardXp: true,
   rewardCoins: true,
   class: true,
  },
  orderBy: {
   name: "asc",
  },
 });

 return trophies;
};
