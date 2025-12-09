import { Request, Response } from "express";
import * as executionService from "../service/executionService";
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
  timeLimit,
 } = req.body;

 if (
  !title ||
  !description ||
  !difficulty ||
  !problemClass ||
  !exampleTestCase ||
  !testCases ||
  !rewardXp ||
  !rewardCoins ||
  !timeLimit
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
   rewardCoins,
   timeLimit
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

export const submitSolution = async (req: Request, res: Response) => {
 const problemId = req.params.id!;
 const { code, language } = req.body;
 const userId = req.user!.userId;

 if (!code || !language) {
  return res.status(400).json({ message: "Code and language are required." });
 }

 try {
  const problem = await problemService.getProblemByIdService(problemId);

  if (!problem || !problem.testCases) {
   return res.status(404).json({ message: "Problem or test cases not found." });
  }

  const timeLimit = problem.timeLimit || 5000;

  const executionResult = await executionService.executeCode(
   code,
   language,
   problem.testCases as any[],
   timeLimit
  );
  if (executionResult.status === "success") {
   const rewards = await problemService.processCorrectSolutionService(
    userId,
    problemId
   );

   return res.status(200).json({
    status: "success",
    message: executionResult.message,
    stats: executionResult.statistics,
    rewards: rewards,
    results: executionResult.results,
   });
  } else if (executionResult.status === "wrong_answer") {
   return res.status(200).json({
    status: "wrong_answer",
    message: executionResult.message,
    states: executionResult.statistics,
    results: executionResult.results,
   });
  } else {
   return res.status(200).json({
    status: executionResult.status,
    message: executionResult.message,
    results: executionResult.results,
   });
  }
 } catch (error: any) {
  console.error(error);
  res.status(500).json({ message: "Internal server error." });
 }
};
