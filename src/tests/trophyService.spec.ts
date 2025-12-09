import * as trophyService from '../service/trophyService';
import * as userService from '../service/userService';
import { prisma } from '../lib/prisma';
import { DeepMockProxy } from 'jest-mock-extended';
import { PrismaClient, Prisma, ClassProblem } from '../generated/prisma';

jest.mock('../lib/prisma', () => {
  const { mockDeep } = require('jest-mock-extended');
  return {
    __esModule: true,
    prisma: mockDeep(),
  };
});

jest.mock('../service/userService');

const prismaMock = prisma as unknown as DeepMockProxy<PrismaClient>;
const userServiceMock = userService as jest.Mocked<typeof userService>;

describe('TrophyService', () => {
  const userId = 'user-123';
  const trophyId = 'trophy-loops';
  const problemClass = 'LOOPS' as ClassProblem;
  
  const trophyData = {
    id: trophyId,
    name: 'Mestre dos Loops',
    description: 'Completou tudo!',
    rewardXp: 500,
    rewardCoins: 200,
    class: problemClass,
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('registerTrophyService', () => {
    it('deve registrar um novo troféu com sucesso', async () => {
      prismaMock.trophy.create.mockResolvedValue(trophyData as any);

      const result = await trophyService.registerTrophyService(
        trophyData.name,
        trophyData.description,
        trophyData.rewardXp,
        trophyData.rewardCoins,
        problemClass
      );

      expect(result).toEqual(trophyData);
      expect(prismaMock.trophy.create).toHaveBeenCalledWith({
        data: expect.objectContaining({ name: trophyData.name }),
      });
    });

    it('deve falhar se o nome do troféu já existe', async () => {
      const error = new Prisma.PrismaClientKnownRequestError('Erro', {
        code: 'P2002',
        clientVersion: '5.0',
        meta: { target: ['name'] },
      });
      prismaMock.trophy.create.mockRejectedValue(error);

      await expect(trophyService.registerTrophyService('Nome', 'Desc', 10, 10, 'LOOPS' as any))
        .rejects.toThrow('Trophy name already exists.');
    });

    it('deve falhar se a classe já possui troféu', async () => {
      const error = new Prisma.PrismaClientKnownRequestError('Erro', {
        code: 'P2002',
        clientVersion: '6.0',
        meta: { target: ['class'] },
      });
      prismaMock.trophy.create.mockRejectedValue(error);

      await expect(trophyService.registerTrophyService('Nome', 'Desc', 10, 10, 'LOOPS' as any))
        .rejects.toThrow('This class already has a trophy.');
    });
  });

  describe('getAllTrophiesService', () => {
    it('deve retornar lista de troféus', async () => {
      prismaMock.trophy.findMany.mockResolvedValue([trophyData] as any);

      const result = await trophyService.getAllTrophiesService();
      expect(result).toHaveLength(1);
      expect(result[0]!.name).toBe(trophyData.name);
    });
  });

  describe('checkAndAwardTrophyService', () => {
    
    it('deve conceder o troféu se o usuário completou TODOS os problemas', async () => {

      prismaMock.trophy.findUnique.mockResolvedValue(trophyData as any);
      
      prismaMock.userTrophy.findUnique.mockResolvedValue(null);

      prismaMock.problem.count.mockResolvedValue(5);

      prismaMock.userProblemProgress.count.mockResolvedValue(5);

      prismaMock.userTrophy.create.mockResolvedValue({
        id: 'new-award',
        userId,
        trophyId,
        trophy: trophyData
      } as any);

      userServiceMock.addXpAndCoins.mockResolvedValue({} as any);

      const result = await trophyService.checkAndAwardTrophyService(userId, problemClass);

      expect(result).not.toBeNull();
      expect(result!.trophy.name).toBe(trophyData.name);

      expect(userServiceMock.addXpAndCoins).toHaveBeenCalledWith(
        userId, 
        trophyData.rewardXp, 
        trophyData.rewardCoins
      );

      expect(prismaMock.userTrophy.create).toHaveBeenCalled();
    });

    it('NÃO deve conceder nada se o usuário não completou todos os problemas', async () => {
      
      prismaMock.trophy.findUnique.mockResolvedValue(trophyData as any);
      prismaMock.userTrophy.findUnique.mockResolvedValue(null);
      
      prismaMock.problem.count.mockResolvedValue(5);
      prismaMock.userProblemProgress.count.mockResolvedValue(4);

      const result = await trophyService.checkAndAwardTrophyService(userId, problemClass);

      expect(result).toBeNull();
      expect(userServiceMock.addXpAndCoins).not.toHaveBeenCalled();
      expect(prismaMock.userTrophy.create).not.toHaveBeenCalled();
    });

    it('NÃO deve conceder se o usuário JÁ possui o troféu', async () => {
      prismaMock.trophy.findUnique.mockResolvedValue(trophyData as any);
      
      prismaMock.userTrophy.findUnique.mockResolvedValue({ id: 'existing' } as any);

      const result = await trophyService.checkAndAwardTrophyService(userId, problemClass);

      expect(result).toBeNull();
      expect(prismaMock.problem.count).not.toHaveBeenCalled();
    });

    it('NÃO deve fazer nada se não existir troféu para aquela classe', async () => {
      prismaMock.trophy.findUnique.mockResolvedValue(null);

      const result = await trophyService.checkAndAwardTrophyService(userId, problemClass);

      expect(result).toBeNull();
    });
  });
});