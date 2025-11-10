import { Request, Response } from "express";
import { PrismaClient } from "../generated/prisma";

const prisma = new PrismaClient();

export const registerItem = async (req: Request, res: Response) => {
 const { name, price } = req.body;

 if (!name || !price) {
  return res.status(400).json({ message: "Name and price are required." });
 }

 try {
  const newItem = await prisma.item.create({
   data: {
    name,
    price,
   },
  });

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

export const getItems = async (req: Request, res: Response) => {
 const items = await prisma.item.findMany({
  select: {
   id: true,
   name: true,
   price: true,
  },
  orderBy: {
   price: "asc",
  },
 });

 res.status(200).json(items);
};

export const purchaseItem = async (req: Request, res: Response) => {
 try {
  const itemId = req.body.itemId;
  if (!itemId) {
   return res.status(400).json({ message: "Item ID is required." });
  }

  const userId = (req as any).user.userId;
  if (!userId) {
   return res.status(400).json({ message: "Unauthorized access." });
  }

  const [user, item] = await Promise.all([
   prisma.user.findUnique({
    where: { id: userId },
    include: { inventory: true },
   }),
   prisma.item.findUnique({
    where: { id: itemId },
   }),
  ]);

  if (!item) {
   return res.status(404).json({ message: "Item not found." });
  }
  if (!user) {
   return res.status(404).json({ message: "User not found." });
  }

  const alreadyOwned = await prisma.userItem.findFirst({
   where: {
    userId,
    itemId,
   },
  });
  if (alreadyOwned) {
   return res.status(400).json({ message: "Item already owned." });
  }

  if (user.coins < item.price) {
   return res.status(400).json({ message: "Insufficient coins." });
  }

  const updatedUser = await prisma.user.update({
   where: { id: userId },
   data: {
    coins: {
     decrement: item.price,
    },
   },
  });

  const newUserItem = await prisma.userItem.create({
   data: {
    userId,
    itemId,
   },
   include: {
    item: true,
   },
  });

  res.status(200).json({
   message: "Item purchased successfully.",
   remainingCoins: updatedUser.coins,
   item: newUserItem.item,
  });
 } catch (error) {
  res.status(500).json({ message: "Internal server error." });
 }
};
