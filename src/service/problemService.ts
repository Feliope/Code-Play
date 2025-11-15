import { ClassProblem, DifficultyProblem, Prisma } from "../generated/prisma";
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
