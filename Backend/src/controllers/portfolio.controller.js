const Portfolio = require("../models/portfolio.model");
const HttpError = require("../utils/httpError");
const { optionalString } = require("../utils/validate");

const scrapePortfolio = require("../services/portfolioScraper.service");
const parsePDF = require("../services/pdfParser.service");
const analyzeSkills = require("../services/skillAnalyzer.service");
const detectProjects = require("../services/projectDetector.service");
const detectTechStack = require("../services/techStackDetector.service");
const extractGithubLinks = require("../services/githubExtractor.service");

exports.uploadPortfolio = async (req, res) => {
  const portfolioUrl = optionalString(req.body?.portfolioUrl, "Portfolio URL", { max: 2000 });

  if (!portfolioUrl && !req.file) {
    throw new HttpError(400, "Upload a PDF or enter a portfolio URL");
  }

  const page = portfolioUrl ? await scrapePortfolio(portfolioUrl) : { text: "", links: [] };
  const pdfText = req.file ? await parsePDF(req.file.buffer) : "";
  const text = [page.text, pdfText].filter(Boolean).join("\n");

  const result = {
    skills: analyzeSkills(text),
    projects: detectProjects(text),
    githubLinks: extractGithubLinks({ links: page.links, text }),
    techStack: detectTechStack(text),
  };

  await Portfolio.create({
    userId: req.user._id,
    portfolioUrl,
    fileName: req.file ? req.file.originalname.slice(0, 255) : "",
    extractedText: text,
    ...result,
  });

  res.json({ message: "Advanced portfolio analysis complete", ...result });
};

exports.getMyPortfolio = async (req, res) => {
  const portfolio = await Portfolio.findOne({ userId: req.user._id })
    .sort({ createdAt: -1 })
    .select("-extractedText");

  res.json(portfolio);
};
