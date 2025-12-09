import * as badgeService from '../service/badgeService';
import { prisma } from '../lib/prisma';
import { DeepMockProxy } from 'jest-mock-extended';
import { PrismaClient, Prisma } from '../generated/prisma';

// 1. Mock do Prisma
jest.mock('../lib/prisma', () => {
  const { mockDeep } = require('jest-mock-extended');
  return {
    __esModule: true,
    prisma: mockDeep(),
  };
});

const prismaMock = prisma as unknown as DeepMockProxy<PrismaClient>;

describe('BadgeService', () => {
  const userId = 'user-123';
  const problemId = 'problem-sort-001';
  const badgeId = 'badge-speedster';
  
  const badgeData = {
    id: badgeId,
    name: 'Speedster',
    description: 'Resolveu muito rápido!',
    problemId: problemId,
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('registerBadgeService', () => {
    it('deve registrar uma nova badge com sucesso', async () => {
      prismaMock.badge.create.mockResolvedValue(badgeData as any);

      const result = await badgeService.registerBadgeService(
        badgeData.name,
        badgeData.description,
        badgeData.problemId
      );

      expect(result).toEqual(badgeData);
      expect(prismaMock.badge.create).toHaveBeenCalledWith({
        data: {
          name: badgeData.name,
          description: badgeData.description,
          problemId: badgeData.problemId,
        },
      });
    });

    it('deve falhar se o nome da badge já existe', async () => {
      const error = new Prisma.PrismaClientKnownRequestError('Erro', {
        code: 'P2002',
        clientVersion: '5.0',
        meta: { target: ['name'] },
      });
      prismaMock.badge.create.mockRejectedValue(error);

      await expect(badgeService.registerBadgeService('Nome', 'Desc', 'ProbId'))
        .rejects.toThrow('Badge name already exists.');
    });

    it('deve falhar se o problema já possui uma badge', async () => {
      const error = new Prisma.PrismaClientKnownRequestError('Erro', {
        code: 'P2002',
        clientVersion: '5.0',
        meta: { target: ['problemId'] },
      });
      prismaMock.badge.create.mockRejectedValue(error);

      await expect(badgeService.registerBadgeService('Nome', 'Desc', 'ProbId'))
        .rejects.toThrow('This problem already has a badge.');
    });
  });

  describe('getAllBadgesService', () => {
    it('deve retornar a lista de badges ordenada por nome', async () => {
      const mockBadges = [badgeData];
      prismaMock.badge.findMany.mockResolvedValue(mockBadges as any);

      const result = await badgeService.getAllBadgesService();

      expect(result).toHaveLength(1);
      expect(result[0]!.name).toBe(badgeData.name);
      
      expect(prismaMock.badge.findMany).toHaveBeenCalledWith(
        expect.objectContaining({ orderBy: { name: 'asc' } })
      );
    });
  });

  describe('awardBadgeForProblemService', () => {
    it('deve conceder a badge se o problema tiver uma e o usuário ainda não a possuir', async () => {
      prismaMock.badge.findUnique.mockResolvedValue(badgeData as any);
      
      prismaMock.userBadge.findFirst.mockResolvedValue(null);

      const newUserBadge = { id: 'ub-1', userId, badgeId };
      prismaMock.userBadge.create.mockResolvedValue(newUserBadge as any);

      const result = await badgeService.awardBadgeForProblemService(userId, problemId);

      expect(result).toEqual(newUserBadge);
      expect(prismaMock.userBadge.create).toHaveBeenCalledWith({
        data: { userId, badgeId },
      });
    });

    it('NÃO deve fazer nada se o problema não tiver badge cadastrada', async () => {

      prismaMock.badge.findUnique.mockResolvedValue(null);

      const result = await badgeService.awardBadgeForProblemService(userId, problemId);

      expect(result).toBeUndefined();
      expect(prismaMock.userBadge.create).not.toHaveBeenCalled();
    });

    it('NÃO deve conceder novamente se o usuário JÁ possui a badge', async () => {
      prismaMock.badge.findUnique.mockResolvedValue(badgeData as any);
      
      prismaMock.userBadge.findFirst.mockResolvedValue({ id: 'existing' } as any);

      const result = await badgeService.awardBadgeForProblemService(userId, problemId);

      expect(result).toBeUndefined();
      expect(prismaMock.userBadge.create).not.toHaveBeenCalled();
    });
  });
});