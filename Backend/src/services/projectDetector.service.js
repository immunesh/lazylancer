const IGNORED = /\b(education|skills|experience|masters|bachelor|featured projects|about me)\b/i;
const PROJECT = /\b(systems?|apps?|applications?|dashboards?|websites?|platforms?)\b/i;

const MAX_LINE_LENGTH = 80;
const MAX_PROJECTS = 5;

const detectProjects = (text) => {
  const projects = text
    .split("\n")
    .map((line) => line.trim())
    .filter(
      (line) =>
        line.length >= 3 &&
        line.length < MAX_LINE_LENGTH &&
        PROJECT.test(line) &&
        !IGNORED.test(line)
    );

  return [...new Set(projects)].slice(0, MAX_PROJECTS);
};

module.exports = detectProjects;
