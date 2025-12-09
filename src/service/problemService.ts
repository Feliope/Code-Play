import { ClassProblem, DifficultyProblem, Prisma } from "../generated/prisma";
import * as badgeService from "./badgeService";
import * as trophyService from "./trophyService";
import { prisma } from "../lib/prisma";

export const createProblemService = async (
 title: string,
 description: string,
 difficulty: DifficultyProblem,
 problemClass: ClassProblem,
 exampleTestCase: string,
 testCases: string[],
 rewardXp: number,
 rewardCoins: number
) => {
 try {
  const newProblem = await prisma.problem.create({
   data: {
    title,
    description,
    difficulty: difficulty as DifficultyProblem,
    class: problemClass as ClassProblem,
    testCases,
    exampleTestCase,
    rewardXp,
    rewardCoins,
   },
  });

  return newProblem;
 } catch (error) {
  if (
   error instanceof Prisma.PrismaClientKnownRequestError &&
   error.code === "P2002"
  ) {
   throw new Error("Problem with this title already exists.");
  }
  throw error;
 }
};

export const getProblemByIdService = async (problemId: string) => {
 const problem = await prisma.problem.findUnique({
  where: { id: problemId },
  select: {
   title: true,
   description: true,
   difficulty: true,
   class: true,
   rewardXp: true,
   rewardCoins: true,
   exampleTestCase: true,
   testCases: true,
  },
 });

 if (!problem) {
  throw new Error("Problem not found.");
 }

 return problem;
};

export const getProblemByClassService = async (problemClass: string) => {
 const isValidClass = Object.values(ClassProblem).includes(
  problemClass as ClassProblem
 );
 if (!isValidClass) {
  throw new Error("Invalid problem class.");
 }

 const targetClass = problemClass as ClassProblem;

 const [easyProblems, mediumProblems, hardProblems] = await Promise.all([
  prisma.problem.findMany({
   where: { class: targetClass, difficulty: "EASY" },
  }),
  prisma.problem.findMany({
   where: { class: targetClass, difficulty: "MEDIUM" },
  }),
  prisma.problem.findMany({
   where: { class: targetClass, difficulty: "HARD" },
  }),
 ]);

 const orderedProblems = [...easyProblems, ...mediumProblems, ...hardProblems];

 return orderedProblems;
};

export const processCorrectSolutionService = async (userId: string, problemId: string) => {
  const problem = await prisma.problem.findUnique({
    where: { id: problemId },
    select: {
      rewardCoins: true,
      rewardXp: true,
      class: true,
    }
  });

  if (!problem) {
    throw new Error("Problem not found.");
  }

  await prisma.userProblemProgress.upsert({
    where: { userId_problemId: { userId, problemId } },
    update: {
      solved: true,
      solvedAt: new Date(),
      attempts: { increment: 1 }
    },
    create: {
      userId,
      problemId,
      solved: true,
      solvedAt: new Date(),
      attempts: 1
    }
  });

  await prisma.user.update({
    where: { id: userId },
    data: {
      xp: { increment: problem.rewardXp },
      coins: { increment: problem.rewardCoins }
    }
  });

  const newBadge = await badgeService.awardBadgeForProblemService(userId, problemId);

  const newTrophy = await trophyService.checkAndAwardTrophyService(userId, problem.class);

  return {
    rewardXp: problem.rewardXp,
    rewardCoins: problem.rewardCoins,
    newBadge: newBadge,
    newTrophy: newTrophy,
  }
}
