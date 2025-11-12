import { Request, Response } from "express";
import {
 ClassProblem,
 DifficultyProblem,
 PrismaClient,
} from "../generated/prisma";

const prisma = new PrismaClient();

export const createProblem = async (req: Request, res: Response) => {
 const {
  title,
  description,
  difficulty,
  class: problemClass,
  exampleTestCase,
  testCases,
  rewardXp,
  rewardCoins,
 } = req.body;

 if (
  !title ||
  !description ||
  !difficulty ||
  !problemClass ||
  !exampleTestCase ||
  !testCases ||
  !rewardXp ||
  !rewardCoins
 ) {
  return res.status(400).json({ message: "All fields are required." });
 }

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

  res.status(201).json({
   message: "Problem created successfully.",
   problem: newProblem,
  });
 } catch (error: any) {
  if (error.code === "P2002") {
   return res
    .status(409)
    .json({ message: "Problem with this title already exists." });
  }
  console.error(error);
  res.status(500).json({ message: "Internal server error." });
 }
};

export const getProblemById = async (req: Request, res: Response) => {
 const problemId = req.params.id;

 if (!problemId) {
  return res.status(400).json({ message: "Problem ID is required." });
 }

 try {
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
   return res.status(404).json({ message: "Problem not found." });
  }

  res.status(200).json({ problem });
 } catch (error) {
  console.error(error);
  res.status(500).json({ message: "Internal server error." });
 }
};

export const getProblemByClass = async (req: Request, res: Response) => {
  const { className: problemClass } = req.params;

 if (!problemClass) {
  return res.status(400).json({ message: "Problem class is required." });
 }

 const isValidClass = Object.values(ClassProblem).includes(
  problemClass as ClassProblem
 );
 if (!isValidClass) {
  return res
   .status(400)
   .json({ error: `Class '${problemClass}' is not valid.` });
 }

 try {
  const targetClass = problemClass as ClassProblem;

  const easyProblems = await prisma.problem.findMany({
    where: {
      class: targetClass,
      difficulty: "EASY"
    },
  });
   
   const mediumProblems = await prisma.problem.findMany({
    where: {
      class: targetClass,
      difficulty: "MEDIUM"
    },
   });
   
   const hardProblems = await prisma.problem.findMany({
    where: {
      class: targetClass,
      difficulty: "HARD"
    },
   });
   
   const orderedProblems = [
    ...easyProblems,
    ...mediumProblems,
    ...hardProblems
   ];

  res.status(200).json({ orderedProblems });
 } catch (error) {
  console.error(error);
  res.status(500).json({ message: "Internal server error." });
 }
};
