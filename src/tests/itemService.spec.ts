import * as itemService from '../service/itemService';
import { prisma } from '../lib/prisma';
import { DeepMockProxy } from 'jest-mock-extended';
import { PrismaClient } from '../generated/prisma';

jest.mock('../lib/prisma', () => {
  const { mockDeep } = require('jest-mock-extended');
  return {
    __esModule: true,
    prisma: mockDeep(),
  };
});

const prismaMock = prisma as unknown as DeepMockProxy<PrismaClient>;

describe('ItemService', () => {
  const userId = 'user-123';
  const itemId = 'item-sword-001';
  const itemName = 'Espada Lendária';
  const itemPrice = 50;

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('registerItemService', () => {
    it('deve registrar um novo item com sucesso', async () => {
      prismaMock.item.create.mockResolvedValue({
        id: itemId,
        name: itemName,
        price: itemPrice,
      } as any);

      const result = await itemService.registerItemService(itemName, itemPrice);

      expect(result).toEqual({
        id: itemId,
        name: itemName,
        price: itemPrice,
      });
      expect(prismaMock.item.create).toHaveBeenCalledWith({
        data: { name: itemName, price: itemPrice },
      });
    });
  });

  describe('getAllItemsService', () => {
    it('deve retornar a lista de itens ordenada por nome', async () => {
      const mockItems = [
        { id: '1', name: 'Axe', price: 100 },
        { id: '2', name: 'Bow', price: 80 },
      ];
      
      prismaMock.item.findMany.mockResolvedValue(mockItems as any);

      const result = await itemService.getAllItemsService();

      expect(result).toHaveLength(2);
      expect(result[0]!.name).toBe('Axe');
      
      expect(prismaMock.item.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          orderBy: { name: 'asc' },
        })
      );
    });
  });

  describe('purchaseItemService', () => {
    it('deve realizar a compra com sucesso (Saldo suficiente + Item não possuído)', async () => {   

      prismaMock.user.findUnique.mockResolvedValue({ id: userId, coins: 100 } as any);
      prismaMock.item.findUnique.mockResolvedValue({ id: itemId, price: 50 } as any);

      prismaMock.userItem.findFirst.mockResolvedValue(null);

      prismaMock.user.update.mockResolvedValue({ id: userId, coins: 50 } as any);

      prismaMock.userItem.create.mockResolvedValue({ 
        id: 'new-relation', 
        userId, 
        itemId,
        item: { name: itemName } 
      } as any);

      const result = await itemService.purchaseItemService(userId, itemId);

      expect(result.updatedUser.coins).toBe(50);
      expect(result.newUserItem.userId).toBe(userId);
      
      expect(prismaMock.user.update).toHaveBeenCalledWith({
        where: { id: userId },
        data: { coins: { decrement: 50 } },
      });
    });

    it('deve falhar se o Item não existir', async () => {
      prismaMock.user.findUnique.mockResolvedValue({ id: userId } as any);
      prismaMock.item.findUnique.mockResolvedValue(null); // Item não achado

      await expect(itemService.purchaseItemService(userId, itemId))
        .rejects
        .toThrow('Item not found.');
    });

    it('deve falhar se o Usuário não existir', async () => {
      prismaMock.user.findUnique.mockResolvedValue(null); // User não achado
      prismaMock.item.findUnique.mockResolvedValue({ id: itemId } as any);

      await expect(itemService.purchaseItemService(userId, itemId))
        .rejects
        .toThrow('User not found.');
    });

    it('deve falhar se o usuário JÁ possui o item', async () => {
      prismaMock.user.findUnique.mockResolvedValue({ id: userId, coins: 1000 } as any);
      prismaMock.item.findUnique.mockResolvedValue({ id: itemId, price: 50 } as any);

      prismaMock.userItem.findFirst.mockResolvedValue({ id: 'existing' } as any);

      await expect(itemService.purchaseItemService(userId, itemId))
        .rejects
        .toThrow('Item already owned.');
      
      expect(prismaMock.user.update).not.toHaveBeenCalled();
    });

    it('deve falhar se o usuário não tiver moedas suficientes', async () => {

      prismaMock.user.findUnique.mockResolvedValue({ id: userId, coins: 10 } as any);
      prismaMock.item.findUnique.mockResolvedValue({ id: itemId, price: 50 } as any);
      prismaMock.userItem.findFirst.mockResolvedValue(null);
      await expect(itemService.purchaseItemService(userId, itemId))
        .rejects
        .toThrow('Insufficient coins.');

      expect(prismaMock.user.update).not.toHaveBeenCalled();
    });
  });
});