const skillDatabase = {
  javascript: ["javascript", "js", "es6"],
  typescript: ["typescript"],
  react: ["react", "reactjs", "react.js"],
  nextjs: ["next.js", "nextjs"],
  vue: ["vue", "vuejs", "vue.js"],
  angular: ["angular", "angularjs"],
  node: ["node", "nodejs", "node.js"],
  express: ["express", "expressjs", "express.js"],
  mongodb: ["mongodb", "mongo"],
  postgresql: ["postgresql", "postgres"],
  mysql: ["mysql"],
  redis: ["redis"],
  graphql: ["graphql"],
  python: ["python"],
  django: ["django"],
  flask: ["flask"],
  java: ["java"],
  "spring boot": ["spring boot", "springboot"],
  php: ["php"],
  laravel: ["laravel"],
  "c++": ["c++", "cpp"],
  "c#": ["c#", "csharp"],
  html: ["html", "html5"],
  css: ["css", "css3"],
  tailwind: ["tailwind", "tailwindcss"],
  docker: ["docker"],
  kubernetes: ["kubernetes", "k8s"],
  aws: ["aws", "amazon web services"],
  figma: ["figma"],
  wordpress: ["wordpress"],
  shopify: ["shopify"],
};

const escapeRegExp = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// \b does not work for names such as "c++" or "node.js", so the characters
// allowed next to a skill are spelled out.
const patterns = Object.entries(skillDatabase).map(([skill, aliases]) => [
  skill,
  new RegExp(`(?<![\\w.+#])(?:${aliases.map(escapeRegExp).join("|")})(?![\\w+#])`, "i"),
]);

const analyzeSkills = (text) =>
  patterns.filter(([, pattern]) => pattern.test(text)).map(([skill]) => skill);

module.exports = analyzeSkills;
