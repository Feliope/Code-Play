import { Request, Response } from "express";
import * as problemService from "../service/problemService";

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
  const newProblem = await problemService.createProblemService(
   title,
   description,
   difficulty,
   problemClass,
   exampleTestCase,
   testCases,
   rewardXp,
   rewardCoins
  );

  res.status(201).json({
   message: "Problem created successfully.",
   problem: newProblem,
  });
 } catch (error: any) {
  if (error.message === "Problem with this title already exists.") {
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
  const problem = await problemService.getProblemByIdService(problemId);

  res.status(200).json({ problem });
 } catch (error: any) {
  if (error.message === "Problem not found.") {
   return res.status(404).json({ message: error.message });
  }
  console.error(error);
  res.status(500).json({ message: "Internal server error." });
 }
};

export const getProblemByClass = async (req: Request, res: Response) => {
 const { className: problemClass } = req.params;

 if (!problemClass) {
  return res.status(400).json({ message: "Problem class is required." });
 }

 try {
  const orderedProblems = await problemService.getProblemByClassService(
   problemClass
  );

  res.status(200).json({ orderedProblems });
 } catch (error: any) {
  if (error.message === "Invalid problem class.") {
   return res.status(400).json({ message: error.message });
  }
  console.error(error);
  res.status(500).json({ message: "Internal server error." });
 }
};
