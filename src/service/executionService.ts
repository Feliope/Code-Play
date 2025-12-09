import { spawn } from "child_process";
import * as fs from "fs";
import * as path from "path";

const TEMP_DIR = path.join(__dirname, "..", "..", "temp");

if (!fs.existsSync(TEMP_DIR)) {
 fs.mkdirSync(TEMP_DIR);
}

const DOCKER_BOOT_OFFSET = 8000;

interface ExecutionResult {
 status: "success" | "wrong_answer" | "time_limit" | "runtime_error";
 message: string;
 results: any[];
 statistics?: {
  total: number;
  passed: number;
  failed: number;
  percentage: number;
  passedCases: number[];
  failedCases: number[];
 };
}

export const executeCode = async (
 code: string,
 language: string,
 testCases: any[],
 timeLimit: number
): Promise<ExecutionResult> => {
 const tempFileName = `solution_${Date.now()}_${Math.floor(
  Math.random() * 1000
 )}.py`;
 const tempFilePath = path.join(TEMP_DIR, tempFileName);

 try {
  fs.writeFileSync(tempFilePath, code);

  const results = [];

  const passedCasesNumbers: number[] = [];
  const failedCasesNumbers: number[] = [];

  for (let i = 0; i < testCases.length; i++) {
   const testCase = testCases[i];
   const caseNumber = i + 1;

   const result = await runDockerContainer(
    tempFilePath,
    testCase.input,
    timeLimit
   );

   if (result.status === "time_limit" || result.status === "runtime_error") {
    return {
     status: result.status,
     message: result.output,
     results: results,
    };
   }

   const actualOutput = result.output?.trim();
   const expectedOutput = testCase.output.trim();

   const isCorrect = actualOutput === expectedOutput;

   if (isCorrect) {
    passedCasesNumbers.push(caseNumber);
   } else {
    failedCasesNumbers.push(caseNumber);
   }

   results.push({
    case: caseNumber,
    status: isCorrect ? "passed" : "failed",
    input: testCase.input,
    expected: expectedOutput,
    received: actualOutput,
   });
  }

  const total = testCases.length;
  const passedCount = passedCasesNumbers.length;
  const failedCount = failedCasesNumbers.length;
  const percentage = total > 0 ? Math.round((passedCount / total) * 100) : 0;

  const finalStatus = passedCount === total ? "success" : "wrong_answer";

  return {
   status: finalStatus,
   message:
    finalStatus === "success"
     ? "All test cases passed!"
     : `Passed ${passedCount} of ${total} test cases`,
   results: results,
   statistics: {
    total,
    passed: passedCount,
    failed: failedCount,
    percentage,
    passedCases: passedCasesNumbers,
    failedCases: failedCasesNumbers,
   },
  };
 } catch (error: any) {
  console.error("Execution error:", error);
  return {
   status: "runtime_error",
   message: "An error occurred during code execution.",
   results: [],
  };
 } finally {
  if (fs.existsSync(tempFilePath)) {
   try {
    fs.unlinkSync(tempFilePath);
   } catch (error: any) {
    console.warn(`[Cleanup] Failed to delete temp file: ${tempFileName}`);

    setTimeout(() => {
     try {
      if (fs.existsSync(tempFilePath)) fs.unlinkSync(tempFilePath);
     } catch (e) {
      console.error("[Cleanup] Error deleting temp file on retry:", e);
     }
    }, 1000);
   }
  }
 }
};

const runDockerContainer = (
 filePath: string,
 input: string,
 timeLimit: number
): Promise<{
 status: "success" | "time_limit" | "runtime_error";
 output: string;
}> => {
 const IMAGE_NAME = "python:3.11-alpine";

 const fileName = path.basename(filePath);

 const dirPath = path.dirname(filePath);

 return new Promise((resolve) => {
  const args = [
   "run",
   "--rm",
   "--read-only",
   "--network",
   "none",
   "--memory=256m",
   //"--cpus=0.5",
   "-i",
   "-v",
   `${dirPath}:/app:ro`,
   "-w",
   "/app",
   IMAGE_NAME,
   "python",
   "-u",
   fileName,
  ];
  const child = spawn("docker", args);

  let stdoutData = "";
  let stderrData = "";
  let timedOut = false;

  const realTimeLimit = timeLimit + DOCKER_BOOT_OFFSET;

  const timer = setTimeout(() => {
   timedOut = true;
   child.kill("SIGKILL");
  }, realTimeLimit);

  if (input) {
   const inputWithNewline = input.endsWith("\n") ? input : input + "\n";
   child.stdin.write(inputWithNewline);
  }
  child.stdin.end();

  child.stdout.on("data", (data) => {
   stdoutData += data.toString();
  });

  child.stderr.on("data", (data) => {
   stderrData += data.toString();
  });

  child.on("close", (code) => {
   clearTimeout(timer);

   if (timedOut) {
    return resolve({
     status: "time_limit",
     output: "Time limit exceeded",
    });
   }

   if (code !== 0) {
    return resolve({
     status: "runtime_error",
     output: stderrData || stdoutData,
    });
   }

   resolve({
    status: "success",
    output: stdoutData,
   });

   child.on("error", (err) => {
    clearTimeout(timer);
    resolve({
     status: "runtime_error",
     output: err.message,
    });
   });
  });
 });
};
