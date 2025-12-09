import * as problemService from '../service/problemService';
import * as userService from '../service/userService';
import * as badgeService from '../service/badgeService';
import * as trophyService from '../service/trophyService';
import { prisma } from '../lib/prisma';
import { DeepMockProxy } from 'jest-mock-extended';
import { PrismaClient, Prisma, ClassProblem, DifficultyProblem } from '../generated/prisma';

jest.mock('../lib/prisma', () => {
  const { mockDeep } = require('jest-mock-extended');
  return {
    __esModule: true,
    prisma: mockDeep(),
  };
});

jest.mock('../service/userService');
jest.mock('../service/badgeService');
jest.mock('../service/trophyService');

const prismaMock = prisma as unknown as DeepMockProxy<PrismaClient>;
const userServiceMock = userService as jest.Mocked<typeof userService>;
const badgeServiceMock = badgeService as jest.Mocked<typeof badgeService>;
const trophyServiceMock = trophyService as jest.Mocked<typeof trophyService>;

describe('ProblemService', () => {
  const userId = 'user-123';
  const problemId = 'prob-fatorial';
  
  const problemData = {
    id: problemId,
    title: 'Fatorial',
    description: 'Calcule o fatorial',
    difficulty: 'MEDIUM' as DifficultyProblem,
    class: 'RECURSION' as ClassProblem,
    testCases: ['case1'],
    exampleTestCase: 'example',
    rewardXp: 100,
    rewardCoins: 50,
    timeLimit: 1000,
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('createProblemService', () => {
    it('deve criar um problema com sucesso', async () => {
      prismaMock.problem.create.mockResolvedValue(problemData as any);

      const result = await problemService.createProblemService(
        problemData.title,
        problemData.description,
        problemData.difficulty,
        problemData.class,
        problemData.exampleTestCase,
        problemData.testCases,
        problemData.rewardXp,
        problemData.rewardCoins,
        problemData.timeLimit
      );

      expect(result).toEqual(problemData);
      expect(prismaMock.problem.create).toHaveBeenCalledWith({
        data: expect.objectContaining({ title: problemData.title }),
      });
    });

    it('deve falhar se o título já existe', async () => {
      const error = new Prisma.PrismaClientKnownRequestError('Erro', {
        code: 'P2002',
        clientVersion: '5.0',
        meta: {},
      });
      prismaMock.problem.create.mockRejectedValue(error);

      await expect(problemService.createProblemService(
        'Titulo Duplicado', 'Desc', 'EASY', 'LOOPS', 'Ex', [], 10, 10, 1000
      )).rejects.toThrow('Problem with this title already exists.');
    });
  });

  describe('getProblemByIdService', () => {
    it('deve retornar o problema se existir', async () => {
      prismaMock.problem.findUnique.mockResolvedValue(problemData as any);

      const result = await problemService.getProblemByIdService(problemId);
      expect(result).toBeDefined();
      expect(result.title).toBe(problemData.title);
    });

    it('deve falhar se o problema não existir', async () => {
      prismaMock.problem.findUnique.mockResolvedValue(null);

      await expect(problemService.getProblemByIdService('id-inexistente'))
        .rejects.toThrow('Problem not found.');
    });
  });

  describe('getProblemByClassService', () => {
    it('deve retornar problemas ordenados (Easy -> Medium -> Hard)', async () => {

      const easyProbs = [{ id: '1', difficulty: 'EASY' }];
      const mediumProbs = [{ id: '2', difficulty: 'MEDIUM' }];
      const hardProbs = [{ id: '3', difficulty: 'HARD' }];

      prismaMock.problem.findMany
        .mockResolvedValueOnce(easyProbs as any)
        .mockResolvedValueOnce(mediumProbs as any)
        .mockResolvedValueOnce(hardProbs as any);

      const result = await problemService.getProblemByClassService('LOOPS');

      expect(result).toHaveLength(3);
      expect(result[0].difficulty).toBe('EASY');
      expect(result[1].difficulty).toBe('MEDIUM');
      expect(result[2].difficulty).toBe('HARD');
    });

    it('deve falhar se a classe for inválida', async () => {
      await expect(problemService.getProblemByClassService('CLASSE_QUE_NAO_EXISTE'))
        .rejects.toThrow('Invalid problem class.');
    });
  });

  describe('processCorrectSolutionService', () => {
    it('deve salvar progresso E chamar serviços de recompensa (XP, Badge, Trophy)', async () => {
      prismaMock.problem.findUnique.mockResolvedValue(problemData as any);

      prismaMock.userProblemProgress.upsert.mockResolvedValue({ solved: true } as any);

      const mockUserProgress = { currentXp: 100, leveledUp: false };
      userServiceMock.addXpAndCoins.mockResolvedValue(mockUserProgress as any);

      const mockBadge = { id: 'badge-1', name: 'Nova Badge' };
      badgeServiceMock.awardBadgeForProblemService.mockResolvedValue(mockBadge as any);

      const mockTrophy = null;
      trophyServiceMock.checkAndAwardTrophyService.mockResolvedValue(mockTrophy);

      const result = await problemService.processCorrectSolutionService(userId, problemId);

      expect(result.userProgresss).toEqual(mockUserProgress);
      expect(result.newBadge).toEqual(mockBadge);
      expect(result.newTrophy).toBeNull();

      expect(prismaMock.userProblemProgress.upsert).toHaveBeenCalledWith({
        where: { userId_problemId: { userId, problemId } },
        update: expect.any(Object),
        create: expect.any(Object),
      });

      expect(userServiceMock.addXpAndCoins).toHaveBeenCalledWith(
        userId,
        problemData.rewardXp,
        problemData.rewardCoins
      );

      expect(badgeServiceMock.awardBadgeForProblemService).toHaveBeenCalledWith(userId, problemId);

      expect(trophyServiceMock.checkAndAwardTrophyService).toHaveBeenCalledWith(userId, problemData.class);
    });

    it('deve falhar se o problema não for encontrado ao processar', async () => {
      prismaMock.problem.findUnique.mockResolvedValue(null);

      await expect(problemService.processCorrectSolutionService(userId, problemId))
        .rejects.toThrow('Problem not found.');
      
      expect(userServiceMock.addXpAndCoins).not.toHaveBeenCalled();
    });
  });
});