import { Request, Response } from "express";
import * as trophyService from "../service/trophyService";

export const registerTrophy = async (req: Request, res: Response) => {
 const { name, description, rewardXp, rewardCoins, classTrophy } = req.body;

 if (!name) {
  return res.status(400).json({ message: "Trophy name is required." });
 }
 if (!description) {
  return res.status(400).json({ message: "Trophy description is required." });
 }
 if (!rewardXp) {
  return res.status(400).json({ message: "Trophy reward XP is required." });
 }
 if (!rewardCoins) {
  return res.status(400).json({ message: "Trophy reward coins are required." });
 }
 if (!classTrophy) {
  return res.status(400).json({ message: "Trophy class is required." });
 }

 try {
  const newTrophy = await trophyService.registerTrophyService(
   name,
   description,
   rewardXp,
   rewardCoins,
   classTrophy
  );
  res.status(201).json({
   message: "Trophy registered successfully.",
   trophy: newTrophy,
  });
 } catch (error: any) {
  if (
   error.message === "Trophy name already exists." ||
   error.message === "This class already has a trophy."
  ) {
   return res.status(409).json({ message: error.message });
  }
  console.error(error);
  res.status(500).json({ message: "Internal server error." });
 }
};

export const listTrophies = async (req: Request, res: Response) => {
 try {
  const trophies = await trophyService.getAllTrophiesService();

  res.status(200).json(trophies);
 } catch (error) {
  console.error(error);
  res.status(500).json({ message: "Internal server error." });
 }
};
