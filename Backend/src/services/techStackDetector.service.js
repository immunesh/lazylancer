// "mean" and "lamp" are ordinary words, so those two only count in capitals or
// when followed by "stack".
const stacks = {
  mern: [/\bmern\b/i],
  mean: [/\bMEAN\b/, /\bmean[\s-]stack\b/i],
  lamp: [/\bLAMP\b/, /\blamp[\s-]stack\b/i],
  django: [/\bdjango\b/i],
  "spring boot": [/\bspring\s?boot\b/i],
};

const detectTechStack = (text) =>
  Object.keys(stacks).filter((stack) =>
    stacks[stack].some((pattern) => pattern.test(text))
  );

module.exports = detectTechStack;
