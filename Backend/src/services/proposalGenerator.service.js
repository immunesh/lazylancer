const analyzeSkills = require("./skillAnalyzer.service");

const joinList = (items) => {
  if (items.length < 2) return items.join("");
  return `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`;
};

// Compares a job description with the skills found in the user's own portfolio.
// matchScore is null when the description names no skill we recognise.
const matchJob = (jobDescription, userSkills) => {
  const required = analyzeSkills(jobDescription);
  const matchedSkills = required.filter((skill) => userSkills.includes(skill));
  const missingSkills = required.filter((skill) => !userSkills.includes(skill));
  return {
    matchedSkills,
    missingSkills,
    matchScore: required.length
      ? Math.round((matchedSkills.length / required.length) * 100)
      : null,
  };
};

// Builds a draft only from facts in the portfolio. Skills the user lacks are
// reported separately and never claimed in the text.
const generateProposal = ({ name, jobTitle, jobDescription, clientName, portfolio }) => {
  const match = matchJob(jobDescription, portfolio.skills || []);
  const projects = (portfolio.projects || []).slice(0, 2);
  const github = (portfolio.githubLinks || [])[0];

  const paragraphs = [
    `Hi ${clientName || "there"},`,
    `I'd like to help with "${jobTitle}".` +
      (match.matchedSkills.length
        ? ` I work with ${joinList(match.matchedSkills)}, which your project calls for.`
        : ""),
  ];
  if (projects.length) paragraphs.push(`Related work of mine: ${joinList(projects)}.`);
  if (github) paragraphs.push(`You can see my code here: ${github}`);
  paragraphs.push(
    "Could you tell me more about your timeline and what a successful result looks like? I can then suggest a first milestone.",
    `Best regards,\n${name}`
  );

  return { ...match, proposal: paragraphs.join("\n\n") };
};

module.exports = generateProposal;
