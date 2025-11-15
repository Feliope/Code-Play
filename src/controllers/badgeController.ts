import { Request, Response } from "express";
import * as bagdeService from "../service/badgeService";

export const registerBadge = async (req: Request, res: Response) => {
 const { name, description, problemId } = req.body;

 if (!name) {
  return res.status(400).json({ message: "Badge name is required." });
 }
 if (!description) {
  return res.status(400).json({ message: "Badge description is required." });
 }
 if (!problemId) {
  return res.status(400).json({ message: "Problem ID is required." });
 }

 try {
  const newBadge = await bagdeService.registerBadgeService(
   name,
   description,
   problemId
  );
  res
   .status(201)
   .json({ message: "Badge registered successfully.", badge: newBadge });
 } catch (error: any) {
  if (
   error.message === "Badge name already exists." ||
   error.message === "This problem already has a badge."
  ) {
   return res.status(409).json({ message: error.message });
  }
  console.error(error);
  res.status(500).json({ message: "Internal server error." });
 }
};

export const listBadges = async (req: Request, res: Response) => {
 try {
  const badges = await bagdeService.getAllBadgesService();

  res.status(200).json(badges);
 } catch (error) {
  console.error(error);
  res.status(500).json({ message: "Internal server error." });
 }
};
