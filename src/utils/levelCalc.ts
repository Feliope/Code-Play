export const calculateLevel = (xp: number): number => {
  const Difficulty_Constant = 0.1;

  return Math.floor(Difficulty_Constant * Math.sqrt(xp)) + 1;
};

export const xpForNextLevel = (currentLevel: number): number => {
  const Difficulty_Constant = 0.1;

  return Math.pow(currentLevel / Difficulty_Constant, 2);
}