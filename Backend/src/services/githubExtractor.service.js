const URL_PATTERN = /(?:https?:\/\/)?(?:www\.)?github\.com\/[\w.-]+(?:\/[\w.-]+)*/gi;

const isGithubUrl = (link) => {
  try {
    const { protocol, hostname } = new URL(link);
    return (
      ["http:", "https:"].includes(protocol) &&
      ["github.com", "www.github.com"].includes(hostname)
    );
  } catch {
    return false;
  }
};

// Finds GitHub links in page anchors and in plain text such as a parsed resume.
const extractGithubLinks = ({ links = [], text = "" }) => {
  const fromText = (text.match(URL_PATTERN) || []).map((match) => {
    const link = match.replace(/[.-]+$/, "");
    return /^https?:/i.test(link) ? link : `https://${link}`;
  });
  return [...new Set([...links, ...fromText].filter(isGithubUrl))].slice(0, 100);
};

module.exports = extractGithubLinks;
