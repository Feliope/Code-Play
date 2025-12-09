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

export const checkAndAwardTrophyService = async(
  userId: string,
  classTrophy: ClassProblem
) => {
  const trophy = await prisma.trophy.findUnique({
    where: { class: classTrophy },
  });

  if (!trophy) return null;

  const alreadyHasTrophy = await prisma.userTrophy.findUnique({
    where: {
      userId_trophyId: {
        userId,
        trophyId: trophy.id
      }
    }
  });

  if (alreadyHasTrophy) return null;
  
  const totalProblemsSolved = await prisma.problem.count({
    where: { class: classTrophy }
  });

  const solvedProblems = await prisma.userProblemProgress.count({
    where: {
      userId: userId,
      solved: true,
      problem: {
        class: classTrophy
      },
    },
  });

  if (solvedProblems === totalProblemsSolved && totalProblemsSolved > 0) {
    const newUserTrophy = await prisma.userTrophy.create({
      data: {
        userId,
        trophyId: trophy.id
      },
      include: { trophy: true }
    });

    await prisma.user.update({
      where: { id: userId },
      data: {
        xp: { increment: trophy.rewardXp },
        coins: { increment: trophy.rewardCoins }
      },
    });

    return newUserTrophy;
  }

  return null;
}
