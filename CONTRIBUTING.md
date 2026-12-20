# Contributing to LazyLancer

Thanks for your interest in LazyLancer! Everyone is welcome to contribute, whether it's fixing a bug, building a feature, improving the docs or polishing the UI.

## Ways to contribute

- **Pick up an issue.** Look for issues labelled `good first issue` or `help wanted`. Comment on the issue so others know you're working on it.
- **Report a bug.** Open an issue using the *Bug report* template.
- **Suggest a feature.** Open an issue using the *Feature request* template.
- **Improve the docs.** README fixes, setup notes and code comments all help.

For large changes, please open an issue first so we can agree on the approach before you spend time on it.

## Getting the code

1. **Fork** this repository using the *Fork* button at the top right of the repo page.
2. **Clone** your fork:

   ```bash
   git clone https://github.com/<your-username>/lazylancer.git
   cd lazylancer
   ```

3. **Add the original repo as `upstream`** so you can stay in sync:

   ```bash
   git remote add upstream https://github.com/immunesh/lazylancer.git
   ```

4. **Set up the project** by following the *Running locally* section of the [README](README.md).

## Making a change

1. Sync your fork with the latest code:

   ```bash
   git checkout main
   git pull upstream main
   ```

2. Create a branch for your work. Use a short, descriptive name with a prefix:

   ```bash
   git checkout -b feat/bid-templates
   ```

   Prefixes: `feat/`, `fix/`, `docs/`, `refactor/`, `chore/`.

3. Make your changes. Keep each pull request focused on one thing.
4. Check your work:
   - Frontend: run `npm run lint` in the project root and make sure `npm run dev` still starts.
   - Backend: make sure `npm run dev` in `Backend/` starts without errors and the routes you touched still work.
5. Commit with a clear message, for example:

   ```
   feat: add bid template editor
   fix: handle empty resume upload
   docs: explain GitHub OAuth setup
   ```

6. Push your branch to your fork:

   ```bash
   git push origin feat/bid-templates
   ```

7. Open a **Pull Request** from your branch to `immunesh/lazylancer` `main`. Fill in the pull request template and link the issue it fixes (for example `Closes #12`).

## Guidelines

- **Never commit secrets.** No `.env` files, API keys, OAuth secrets or database URLs. If you add a new environment variable, add it (without a real value) to `Backend/.env.example`.
- **Don't commit generated or personal files** such as `node_modules/`, build output or files in `Backend/uploads/` (resumes, PDFs).
- **Follow the existing structure.**
  - Backend: `routes` → `controllers` → `services`, with database models in `models` and config in `config`.
  - Frontend: pages in `src/pages`, reusable components in `src/components`.
- **Keep pull requests small** and easy to review. Several small PRs are better than one huge one.
- **Add screenshots** to your PR for any UI change.
- **Be respectful.** Please read our [Code of Conduct](CODE_OF_CONDUCT.md).

## Review process

A maintainer will review your pull request and may ask for changes. Please respond to the comments and push updates to the same branch; the PR updates automatically. Once it's approved, it will be merged.

## License

By contributing, you agree that your contributions will be licensed under the [MIT License](LICENSE).
