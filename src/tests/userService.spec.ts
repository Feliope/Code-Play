import * as userService from '../service/userService';
import { prisma } from '../lib/prisma';
import { DeepMockProxy } from 'jest-mock-extended';
import { PrismaClient, Prisma } from '../generated/prisma';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';

jest.mock('../lib/prisma', () => {
  const { mockDeep } = require('jest-mock-extended');
  
  return {
    __esModule: true,
    prisma: mockDeep(),
  };
});

jest.mock('bcrypt');
jest.mock('jsonwebtoken');

const prismaMock = prisma as unknown as DeepMockProxy<PrismaClient>;
const bcryptMock = bcrypt as jest.Mocked<typeof bcrypt>;
const jwtMock = jwt as jest.Mocked<typeof jwt>;

describe('UserService', () => {
  const userId = 'user-123';
  const email = 'test@example.com';
  const username = 'testuser';
  const password = 'password123';
  const hashedPassword = 'hashed-password-123';
  const token = 'fake-jwt-token';

  beforeEach(() => {
    jest.clearAllMocks();
    process.env.JWT_SECRET = 'secret';
  });

  describe('registerNewUser', () => {
    it('deve registrar um novo usuário com sucesso', async () => {
      prismaMock.user.findUnique.mockResolvedValue(null);

      (bcryptMock.hash as jest.Mock).mockResolvedValue(hashedPassword);

      prismaMock.user.create.mockResolvedValue({
        id: userId,
        email,
        username,
        password: hashedPassword,
      } as any);

      (jwtMock.sign as jest.Mock).mockReturnValue(token);

      const result = await userService.registerNewUser(email, username, password);

      expect(result).toEqual({ userId, username, token });
      expect(prismaMock.user.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: { email, username, password: hashedPassword },
        })
      );
    });

    it('deve falhar se o email já existe', async () => {
      prismaMock.user.findUnique.mockResolvedValue({ id: 'other' } as any);

      await expect(userService.registerNewUser(email, username, password))
        .rejects
        .toThrow('Email already exists.');
    });

    it('deve falhar se o username já existe (Erro do Prisma P2002)', async () => {
      prismaMock.user.findUnique.mockResolvedValue(null);
      (bcryptMock.hash as jest.Mock).mockResolvedValue(hashedPassword);

      const prismaError = new Prisma.PrismaClientKnownRequestError('Error', {
        code: 'P2002',
        clientVersion: '6.0',
        meta: { target: ['username'] },
      });
      prismaMock.user.create.mockRejectedValue(prismaError);

      await expect(userService.registerNewUser(email, username, password))
        .rejects
        .toThrow('Username already exists.');
    });
  });

  describe('authenticateUser', () => {
    it('deve autenticar com sucesso e retornar token', async () => {
      prismaMock.user.findUnique.mockResolvedValue({
        id: userId,
        username,
        password: hashedPassword,
      } as any);

      (bcryptMock.compare as jest.Mock).mockResolvedValue(true);

      (jwtMock.sign as jest.Mock).mockReturnValue(token);

      const result = await userService.authenticateUser(username, password);

      expect(result).toEqual({ userId, username, token });
    });

    it('deve falhar se usuário não existe', async () => {
      prismaMock.user.findUnique.mockResolvedValue(null);

      await expect(userService.authenticateUser(username, password))
        .rejects
        .toThrow('Invalid username');
    });

    it('deve falhar se a senha estiver incorreta', async () => {
      prismaMock.user.findUnique.mockResolvedValue({
        id: userId,
        password: hashedPassword,
      } as any);

      (bcryptMock.compare as jest.Mock).mockResolvedValue(false);

      await expect(userService.authenticateUser(username, password))
        .rejects
        .toThrow('Invalid password.');
    });
  });

  describe('getProfile', () => {
    it('deve retornar os dados do perfil', async () => {
      const userProfile = { username, xp: 100, level: 2, coins: 50 };
      prismaMock.user.findUnique.mockResolvedValue(userProfile as any);

      const result = await userService.getProfile(userId);
      expect(result).toEqual(userProfile);
    });

    it('deve falhar se usuário não encontrado', async () => {
      prismaMock.user.findUnique.mockResolvedValue(null);
      await expect(userService.getProfile(userId)).rejects.toThrow('User not found.');
    });
  });

  describe('updateProfile', () => {
    it('deve atualizar username e retornar dados novos', async () => {
      const newData = { username: 'newname' };
      prismaMock.user.update.mockResolvedValue({
        username: 'newname',
        xp: 100,
        coins: 50,
      } as any);

      const result = await userService.updateProfile(userId, newData);
      expect(result!.username).toBe('newname');
      expect(prismaMock.user.update).toHaveBeenCalledWith({
        where: { id: userId },
        data: { username: 'newname' },
        select: expect.any(Object),
      });
    });

    it('deve retornar dados atuais se nada for enviado para atualizar', async () => {
        prismaMock.user.findUnique.mockResolvedValue({ username, xp: 0, coins: 0 } as any);
        const result = await userService.updateProfile(userId, {});
        
        expect(prismaMock.user.update).not.toHaveBeenCalled();
        expect(prismaMock.user.findUnique).toHaveBeenCalled();
        expect(result).toBeDefined();
    });
  });

  describe('addXpAndCoins', () => {
    it('deve adicionar XP e detectar Level Up', async () => {

      prismaMock.$transaction.mockImplementation((callback: any) => callback(prismaMock));

      prismaMock.user.findUnique.mockResolvedValue({
        id: userId,
        xp: 90,
        level: 1,
        coins: 0,
      } as any);

      prismaMock.user.update.mockResolvedValue({
        id: userId,
        xp: 110,
        level: 2,
        coins: 50,
      } as any);

      const result = await userService.addXpAndCoins(userId, 20, 50);

      expect(result.leveledUp).toBe(true);
      expect(result.currentLevel).toBe(2);
      expect(result.xpGained).toBe(20);
    });
  });

  describe('Listagens do Usuário', () => {
    it('listInventoryUser deve retornar itens', async () => {
      const mockInventory = [{ id: '1', item: { name: 'Sword' } }];
      prismaMock.userItem.findMany.mockResolvedValue(mockInventory as any);

      const result = await userService.listInventoryUser(userId);
      expect(result).toHaveLength(1);
      expect(result[0]!.item.name).toBe('Sword');
    });

    it('listBadgesUser deve retornar badges', async () => {
      const mockBadges = [{ id: '1', badge: { name: 'Bug Hunter' } }];
      prismaMock.userBadge.findMany.mockResolvedValue(mockBadges as any);

      const result = await userService.listBadgesUser(userId);
      expect(result).toHaveLength(1);
      expect(result[0]!.badge.name).toBe('Bug Hunter');
    });

    it('listTrophiesUser deve retornar troféus', async () => {
      const mockTrophies = [{ id: '1', trophy: { name: 'Master' } }];
      prismaMock.userTrophy.findMany.mockResolvedValue(mockTrophies as any);

      const result = await userService.listTrophiesUser(userId);
      expect(result).toHaveLength(1);
      expect(result[0]!.trophy.name).toBe('Master');
    });
  });
});