# LazyLancer

![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)
![PRs welcome](https://img.shields.io/badge/PRs-welcome-brightgreen.svg)

**LazyLancer** is an open-source platform that bids on freelance projects on behalf of developers, across different freelance websites.

It builds a profile of a developer's skills from their resume, GitHub and portfolio, and uses that profile to find suitable projects and bid on them automatically, so developers can spend less time hunting for work and more time doing it.

> 🚧 LazyLancer is in active development, and contributions of all sizes are welcome. See [Contributing](#contributing).

## Features

Current and in progress:

- Sign up and log in with email, Google or GitHub
- Upload a resume (PDF) and extract skills from it
- Analyse GitHub repositories and portfolio websites to detect skills, projects and tech stack
- AI-assisted skill and profile analysis
- Dashboard for your developer profile

Planned:

- Connecting freelance platform accounts
- Automatic, personalised bids on matching projects
- Bid history and tracking

Have an idea? [Open a feature request](../../issues/new/choose).

## Tech stack

| Part | Technologies |
| --- | --- |
| Frontend | React, Vite, React Router, Material UI, Tailwind CSS |
| Backend | Node.js, Express, MongoDB (Mongoose), Passport (Google & GitHub OAuth), JWT |
| Analysis | OpenAI API, pdf-parse, Cheerio, Puppeteer |

## Project structure

```
lazylancer/
├── src/                  # React frontend
│   ├── components/       # Reusable UI components (Navbar, Hero, ...)
│   ├── pages/            # Pages (Login, Register, Dashboard)
│   └── styles/
├── public/
├── Backend/              # Express API
│   ├── server.js         # Entry point
│   └── src/
│       ├── config/       # Database and Passport config
│       ├── routes/       # /api/auth, /api/user, /api/portfolio
│       ├── controllers/  # Request handlers
│       ├── services/     # Resume parsing, GitHub/portfolio scraping, AI analysis
│       ├── models/       # Mongoose models
│       └── middlewares/  # Auth and upload middleware
├── CONTRIBUTING.md
└── LICENSE
```

## Running locally

### Prerequisites

- [Node.js](https://nodejs.org/) 18 or newer
- [MongoDB](https://www.mongodb.com/) running locally, or a free MongoDB Atlas cluster
- An [OpenAI API key](https://platform.openai.com/) for the analysis features
- Optional: Google and/or GitHub OAuth apps if you want to work on social login

### 1. Clone the repo

```bash
git clone https://github.com/immunesh/lazylancer.git
cd lazylancer
```

(If you plan to contribute, fork the repo first and clone your fork. See [CONTRIBUTING.md](CONTRIBUTING.md).)

### 2. Start the backend

```bash
cd Backend
npm install
cp .env.example .env    # then fill in your values
npm run dev
```

The API runs on the `PORT` set in `.env` (5000 in the example).

### 3. Start the frontend

In a new terminal, from the project root:

```bash
npm install
npm run dev
```

Vite will print the local URL (usually http://localhost:5173).

### Useful scripts

| Where | Command | What it does |
| --- | --- | --- |
| root | `npm run dev` | Start the frontend dev server |
| root | `npm run build` | Build the frontend for production |
| root | `npm run lint` | Lint the frontend code |
| Backend | `npm run dev` | Start the API with auto-reload (nodemon) |
| Backend | `npm start` | Start the API |

## Contributing

Contributions are very welcome, from first-timers too! 🎉

1. Fork the repository
2. Create a branch: `git checkout -b feat/my-feature`
3. Commit your changes: `git commit -m "feat: add my feature"`
4. Push the branch: `git push origin feat/my-feature`
5. Open a Pull Request

Please read the [Contributing guide](CONTRIBUTING.md) and our [Code of Conduct](CODE_OF_CONDUCT.md) before you start. A good place to begin is any issue labelled **good first issue**.

## License

LazyLancer is released under the [MIT License](LICENSE).
