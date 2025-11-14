import { Request, Response } from "express";
import { PrismaClient } from "../generated/prisma";
import * as itemService from "../service/itemService";

const prisma = new PrismaClient();

export const registerItem = async (req: Request, res: Response) => {
 const { name, price } = req.body;

 if (!name || !price) {
  return res.status(400).json({ message: "Name and price are required." });
 }

 try {
  const newItem = await itemService.registerItemService(name, price);

  res.status(201).json({
   message: "Item registered successfully.",
   itemId: newItem.id,
   name: newItem.name,
   price: newItem.price,
  });
 } catch (error) {
  res.status(500).json({ message: "Internal server error." });
 }
};

export const getItems = async (res: Response) => {
 try {
  const items = await itemService.getAllItemsService();

  res.status(200).json(items);
 } catch (error) {
  console.log(error);
  res.status(500).json({ message: "Internal server error." });
 }
};

export const purchaseItem = async (req: Request, res: Response) => {
 const itemId = req.body.itemId;
 if (!itemId) {
  return res.status(400).json({ message: "Item ID is required." });
 }

 const userId = req.user!.userId;
 try {
  const result = await itemService.purchaseItemService(userId, itemId);

  res.status(200).json({
   message: "Item purchased successfully.",
   remainingCoins: result.updatedUser.coins,
   item: result.newUserItem.item,
  });
 } catch (error: any) {
  if (
   error.message === "Item not found." ||
   error.message === "User not found."
  ) {
   return res.status(404).json({ message: error.message });
  }
  if (error.message === "Item already owned.") {
   return res.status(409).json({ message: error.message });
  }
  if (error.message === "Insufficient coins.") {
   return res.status(400).json({ message: error.message });
  }
  console.log(error);
  res.status(500).json({ message: "Internal server error." });
 }
};
