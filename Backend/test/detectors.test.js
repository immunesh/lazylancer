const { test } = require("node:test");
const assert = require("node:assert/strict");
const analyzeSkills = require("../src/services/skillAnalyzer.service");
const detectTechStack = require("../src/services/techStackDetector.service");
const detectProjects = require("../src/services/projectDetector.service");
const extractGithubLinks = require("../src/services/githubExtractor.service");
const { isPublicAddress } = require("../src/services/egressProxy.service");

test("skills are matched as whole names", () => {
  assert.deepEqual(analyzeSkills("Next.js, C++, C#, HTML5 and TailwindCSS."), [
    "nextjs", "c++", "c#", "html", "tailwind",
  ]);
  assert.deepEqual(analyzeSkills("JavaScript"), ["javascript"]);
  assert.deepEqual(analyzeSkills("Java."), ["java"]);
  assert.deepEqual(analyzeSkills("reactive overreact"), []);
});

test("ordinary words are not tech stacks", () => {
  assert.deepEqual(detectTechStack("What I mean is that the meaning of lamp is clear"), []);
  assert.deepEqual(detectTechStack("MERN, MEAN stack, LAMP, Django"), [
    "mern", "mean", "lamp", "django",
  ]);
});

test("ordinary words are not projects", () => {
  assert.deepEqual(detectProjects("I am happy to help\nChat app\nSkills: web apps"), ["Chat app"]);
});

test("only real GitHub links are kept", () => {
  const links = [
    "https://github.com/a",
    "https://evil.example/github.com",
    "https://github.com.evil.example/a",
    "javascript:alert('github.com')",
  ];
  assert.deepEqual(extractGithubLinks({ links, text: "See github.com/b/c." }), [
    "https://github.com/a",
    "https://github.com/b/c",
  ]);
});

test("private address ranges are recognised", () => {
  ["127.0.0.1", "10.1.1.1", "172.16.0.1", "192.168.0.1", "169.254.169.254", "0.0.0.0",
    "100.64.0.1", "::1", "::", "fc00::1", "fe80::1", "::ffff:10.0.0.1", "64:ff9b::7f00:1", "junk",
  ].forEach((address) => assert.equal(isPublicAddress(address), false, address));
  ["8.8.8.8", "2606:4700:4700::1111"].forEach((address) =>
    assert.equal(isPublicAddress(address), true, address)
  );
});
