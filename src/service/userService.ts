import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { Prisma } from "../generated/prisma";
import { prisma } from "../lib/prisma";
import { calculateLevel } from "../utils/levelCalc";

export const registerNewUser = async (
 email: string,
 username: string,
 password: string
) => {
 const existingUser = await prisma.user.findUnique({ where: { email } });

 if (existingUser) {
  throw new Error("Email already exists.");
 }

 const hashedPassword = await bcrypt.hash(password, 10);

 let newUser;
 try {
  newUser = await prisma.user.create({
   data: {
    email,
    username,
    password: hashedPassword,
   },
  });
 } catch (error: any) {
  if (
   error instanceof Prisma.PrismaClientKnownRequestError &&
   error.code === "P2002"
  ) {
   const field = (error.meta?.target as string[])[0];
   if (field === "username") {
    throw new Error("Username already exists.");
   }
  }
  throw error;
 }

 const token = jwt.sign(
  { userId: newUser.id, email: newUser.email },
  process.env.JWT_SECRET!,
  { expiresIn: "1d" }
 );

 return {
  userId: newUser.id,
  username: newUser.username,
  token,
 };
};

export const authenticateUser = async (username: string, password: string) => {
 const user = await prisma.user.findUnique({ where: { username } });

 if (!user) {
  throw new Error("Invalid username");
 }

 const passwordMatch = await bcrypt.compare(password, user.password);
 if (!passwordMatch) {
  throw new Error("Invalid password.");
 }

 const token = jwt.sign(
  { userId: user.id, username: user.username },
  process.env.JWT_SECRET!,
  { expiresIn: "1d" }
 );

 return {
  userId: user.id,
  username: user.username,
  token,
 };
};

export const getProfile = async (userId: string) => {
 const user = await prisma.user.findUnique({
  where: { id: userId },
  select: {
   username: true,
   xp: true,
   level: true,
   coins: true,
  },
 });

 if (!user) {
  throw new Error("User not found.");
 }

 return user;
};

interface ProfileUpdateData {
 username?: string;
 xp?: number;
 coins?: number;
}

export const updateProfile = async (
 userId: string,
 data: ProfileUpdateData
) => {
 const dataToUpdate: ProfileUpdateData = {};
 if (data.username) dataToUpdate.username = data.username;
 if (data.xp !== undefined) dataToUpdate.xp = data.xp;
 if (data.coins !== undefined) dataToUpdate.coins = data.coins;

 if (Object.keys(dataToUpdate).length === 0) {
  return prisma.user.findUnique({
   where: { id: userId },
   select: { username: true, xp: true, coins: true },
  });
 }
 try {
  const updatedUser = await prisma.user.update({
   where: { id: userId },
   data: dataToUpdate,
   select: {
    username: true,
    xp: true,
    coins: true,
   },
  });
  return updatedUser;
 } catch (error) {
  if (
   error instanceof Prisma.PrismaClientKnownRequestError &&
   error.code === "P2002"
  ) {
   const field = (error.meta?.target as string[])[0];
   if (field === "username") {
    throw new Error("Username already exists.");
   }
  }
  throw new Error("Failed to update profile.");
 }
};

export const addXpAndCoins = async (
  userId: string,
  xpAmount: number,
  coinsAmount: number
) => {
  return await prisma.$transaction(async (tx) => {
    const user = await tx.user.findUnique({
      where: { id: userId },
      select: { xp: true, level: true, coins: true },
    });

    if (!user) throw new Error("User not found.");

    const newXp = user.xp + xpAmount;
    const newLevel = calculateLevel(newXp);

    const currentLevel = user.level;
    const leveledUp = newLevel > currentLevel;

    const updatedUser = await tx.user.update({
      where: { id: userId },
      data: {
        xp: newXp,
        level: newLevel,
        coins: { increment: coinsAmount },
      },
      select: {
        xp: true,
        level: true,
        coins: true,
      }
    });

    return {
      currentXp: updatedUser.xp,
      currentLevel: updatedUser.level,
      currentCoins: updatedUser.coins,
      leveledUp,
      xpGained: xpAmount,
      coinsGained: coinsAmount
    };
  });
};

export const listInventoryUser = async (userId: string) => {
 const inventory = await prisma.userItem.findMany({
  where: { userId },
  include: { item: true },
 });
 return inventory;
};

export const equipItem = async (userId: string, itemId: string, equipped: boolean) => {
  const userItem = await prisma.userItem.findUnique({
    where: { userId_itemId: { userId, itemId } },
    include: { item: true },
  });

  if (!userItem) {
    throw new Error("Item not found in user's inventory.");
  }

  if (equipped) {
    const itemsToUnequip = await prisma.userItem.findMany({
      where: {
        userId,
        equipped: true,
        item: { category: userItem.item.category },
      }
    });

    if (itemsToUnequip.length > 0) {
      await prisma.userItem.updateMany({
        where: {
          userId,
          equipped: true,
          item: { category: userItem.item.category },
        },
        data: { equipped: false },
      })
    }

    const updateUserItem = await prisma.userItem.update({
      where: { userId_itemId: { userId, itemId } },
      data: { equipped: true },
      include: { item: true },
    });

    return updateUserItem;
  }
}

export const listBadgesUser = async (userId: string) => {
 const badges = await prisma.userBadge.findMany({
  where: { userId },
  include: { badge: true },
 });
 return badges;
};

export const listTrophiesUser = async (userId: string) => {
 const trophies = await prisma.userTrophy.findMany({
  where: { userId },
  include: { trophy: true },
 });
 return trophies;
};
