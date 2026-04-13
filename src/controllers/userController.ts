import { Request, Response } from "express";
import * as userService from "../service/userService";

export const registerUser = async (req: Request, res: Response) => {
 const { email, username, password } = req.body;

 if (!email || !username || !password) {
  return res
   .status(400)
   .json({ message: "Email, username and password are required." });
 }

 try {
  const result = await userService.registerNewUser(email, username, password);

  res.status(201).json({
   message: "User registered successfully.",
   userId: result.userId,
   username: result.username,
   token: result.token,
  });
 } catch (error: any) {
  if (
   error.message === "Email already exists." ||
   error.message === "Username already exists."
  ) {
   return res.status(409).json({ message: error.message });
  }
  console.error(error);
  res.status(500).json({ message: "Internal server error." });
 }
};

export const loginUser = async (req: Request, res: Response) => {
 const { username, password } = req.body;

 if (!username || !password) {
  return res
   .status(400)
   .json({ message: "Username and password are required." });
 }

 try {
  const result = await userService.authenticateUser(username, password);

  res.status(200).json({
   message: "Login successful.",
   user: {
    userId: result.userId,
    username: result.username,
    token: result.token,
   },
  });
 } catch (error: any) {
  if (
   error.message === "Invalid username" ||
   error.message === "Invalid password"
  ) {
   return res.status(401).json({ message: error.message });
  }
  console.log(error);
  res.status(500).json({ message: "Internal server error." });
 }
};

export const getUserProfile = async (req: Request, res: Response) => {
 const userId = req.user!.userId;

 try {
  const user = await userService.getProfile(userId);

  res.status(200).json({ user });
 } catch (error: any) {
  if (error.message === "User not found.") {
   return res.status(404).json({ message: error.message });
  }
  console.error(error);
  res.status(500).json({ message: "Internal server error." });
 }
};

export const updateUserProfile = async (req: Request, res: Response) => {
 const userId = req.user!.userId;
 const { username, coins } = req.body;

 try {
  const updatedUser = await userService.updateProfile(userId, {
   username,
   coins,
  });

  res.status(200).json({
   message: "User profile updated successfully.",
   user: updatedUser,
  });
 } catch (error: any) {
  if (error.message === "Username already exists.") {
   return res.status(409).json({ message: error.message });
  }
  console.error(error);
  res.status(500).json({ message: "Internal server error." });
 }
};

export const listInventory = async (req: Request, res: Response) => {
 const userId = req.user!.userId;

 try {
  const inventory = await userService.listInventoryUser(userId);
  res.status(200).json(inventory);
 } catch (error) {
  console.error(error);
  res.status(500).json({ message: "Internal server error." });
 }
};

export const equipItem = async (req: Request, res: Response) => {
  const userId = req.user!.userId;
  const { itemId, equipped } = req.body;

  if (!itemId) {
    return res.status(400).json({ message: "Item ID is required." });
  }

  if (typeof equipped !== "boolean") {
    return res.status(400).json({ message: "equipped must be a boolean." });
  }

  try {
    const result = await userService.equipItem(userId, itemId, equipped);

    if (!result) {
      return res.status(404).json({ message: "Item not found in inventory." });
    }

    res.status(200).json({
      message: equipped ? "Item equipped." : "Item unequipped.",
      item: result.item,
      equipped: result.equipped,
    });
  } catch (error: any) {
    if (error.message === "Item not found in inventory.") {
      return res.status(404).json({ message: error.message });
    }
    console.log(error);
    res.status(500).json({ message: "Internal server error." });
  }
};

export const listBadgesUser = async (req: Request, res: Response) => {
 const userId = req.user!.userId;

 try {
  const badges = await userService.listBadgesUser(userId);
  res.status(200).json(badges);
 } catch (error) {
  console.error(error);
  res.status(500).json({ message: "Internal server error." });
 }
};

export const listTrophiesUser = async (req: Request, res: Response) => {
 const userId = req.user!.userId;

 try {
  const trophies = await userService.listTrophiesUser(userId);
  res.status(200).json(trophies);
 } catch (error) {
  console.error(error);
  res.status(500).json({ message: "Internal server error." });
 }
};
