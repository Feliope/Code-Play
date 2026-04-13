import { prisma } from "../lib/prisma";

export const registerItemService = async (name: string, price: number, slug: string, category: string) => {
  const newItem = await prisma.item.create({
    data: {
      name,
      price,
      slug,
      category,
    },
  });

  return newItem;
};

export const getAllItemsService = async () => {
  const items = await prisma.item.findMany({
    select: {
      id: true,
      name: true,
      price: true,
      slug: true,
      category: true,
    },
    orderBy: {
      name:"asc",
    }
  })

  return items;
};

export const purchaseItemService = async (userId: string, itemId: string) => {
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
   throw new Error ("Item not found.");
  }
  if (!user) {
   throw new Error ("User not found.");
  }

  const alreadyOwned = await prisma.userItem.findFirst({
   where: {
    userId,
    itemId,
   },
  });

  if (alreadyOwned) {
   throw new Error ("Item already owned.");
  }

  if (user.coins < item.price) {
   throw new Error ("Insufficient coins.");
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

  return { updatedUser, newUserItem };
}