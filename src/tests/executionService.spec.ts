import { executeCode } from '../service/executionService';
import * as fs from 'fs';
import * as child_process from 'child_process';
import { EventEmitter } from 'events';

jest.mock('fs');
jest.mock('child_process');

describe('ExecutionService', () => {
  const DOCKER_BOOT_OFFSET = 8000; 

  beforeEach(() => {
    jest.clearAllMocks();
    
    (fs.existsSync as jest.Mock).mockReturnValue(true);
    (fs.mkdirSync as jest.Mock).mockImplementation(() => {});
    (fs.writeFileSync as jest.Mock).mockImplementation(() => {});
    (fs.unlinkSync as jest.Mock).mockImplementation(() => {});
  });

  const createMockProcess = () => {
    const processMock = new EventEmitter() as any;
    processMock.stdin = { write: jest.fn(), end: jest.fn() };
    processMock.stdout = new EventEmitter();
    processMock.stderr = new EventEmitter();
    processMock.kill = jest.fn();
    return processMock;
  };

  it('deve retornar SUCCESS quando o código passa no teste', async () => {
    const processMock = createMockProcess();
    (child_process.spawn as jest.Mock).mockReturnValue(processMock);

    setTimeout(() => {
      processMock.stdout.emit('data', '30');
      processMock.emit('close', 0);
    }, 10);

    const result = await executeCode(
      "print(10+20)",
      "python",
      [{ input: "10 20", output: "30" }],
      1000 
    );
    expect(result.status).toBe('success');
    expect(result.statistics?.passed).toBe(1);
    expect(result.results[0].status).toBe('passed');
  });

  it('deve retornar WRONG_ANSWER se o output for diferente', async () => {
    const processMock = createMockProcess();
    (child_process.spawn as jest.Mock).mockReturnValue(processMock);

    setTimeout(() => {
      processMock.stdout.emit('data', '99');
      processMock.emit('close', 0);
    }, 10);

    const result = await executeCode(
      "print(99)",
      "python",
      [{ input: "10 20", output: "30" }],
      1000
    );

    expect(result.status).toBe('wrong_answer');
    expect(result.results[0].received).toBe('99');
  });

  it('deve identificar TIME_LIMIT e matar o processo com SIGKILL', async () => {
    jest.useFakeTimers();
    const processMock = createMockProcess();
    (child_process.spawn as jest.Mock).mockReturnValue(processMock);

    const timeLimit = 1000;

    const totalWaitTime = timeLimit + DOCKER_BOOT_OFFSET;

    const executionPromise = executeCode(
      "while True: pass",
      "python",
      [{ input: "", output: "" }],
      timeLimit
    );

    jest.advanceTimersByTime(totalWaitTime + 100);

    processMock.emit('close', null); 

    const result = await executionPromise;

    expect(result.status).toBe('time_limit');
    
    expect(processMock.kill).toHaveBeenCalledWith('SIGKILL');

    jest.useRealTimers();
  });

  it('deve tratar RUNTIME_ERROR (Ex: erro de sintaxe)', async () => {

    const processMock = createMockProcess();
    (child_process.spawn as jest.Mock).mockReturnValue(processMock);

    setTimeout(() => {
      processMock.stderr.emit('data', 'SyntaxError: invalid syntax');
      processMock.emit('close', 1);
    }, 10);

    const result = await executeCode(
      "print(", 
      "python",
      [{ input: "", output: "" }],
      1000
    );

    // VALIDAÇÃO
    expect(result.status).toBe('runtime_error');
    expect(result.message).toContain('SyntaxError');
  });

  it('deve adicionar quebra de linha (\\n) no input se não houver', async () => {
    const processMock = createMockProcess();
    (child_process.spawn as jest.Mock).mockReturnValue(processMock);

    setTimeout(() => {
      processMock.emit('close', 0);
    }, 10);

    await executeCode(
      "code",
      "python",
      [{ input: "entrada_sem_enter", output: "" }],
      1000
    );

    expect(processMock.stdin.write).toHaveBeenCalledWith("entrada_sem_enter\n");
  });
});