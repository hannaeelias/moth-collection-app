## Project

Moth Collection is a browser-based application for managing a personal collection of moths.

The application uses HTML, CSS and JavaScript. Collection data is stored in the browser using `localStorage`.

The project specification is located at `docs/specificatie.md`. Follow this specification when making changes.

## Project structure

## Project structure

- `index.html` – Root entry point.
- `README.md` – Project documentation and instructions.
- `LICENSE` – Project licence.
- `AGENTS.md` – Instructions for working on the project.
- `.github/skills/` – Custom Copilot skills.
- `moth-bug-investigator/SKILL.md`
- `docs/` – Project documentation.
- `specification.md` – Application specification.
- `beslissingen/` – Architecture and design decisions.
- `bugs/` – Bug reports.
- `pages/` – Application pages, styling and assets.
- `JS/` – JavaScript application logic.
- `moth-logic.test.js` – Automated tests.


## Commands

Run the automated tests with:

```bash
node --test tests\moth-logic.test.js
```

Follow the startup instructions in `README.md` to run the application locally.

## Coding conventions

- Use JavaScript and follow the existing module structure.
- Keep functions focused and readable.
- Use clear names and avoid unnecessary nesting.
- Reuse existing helpers and business logic.
- Keep business logic separate from the user interface.
- Follow the existing coding and formatting style.
- Keep changes focused on the requested task.

## Restrictions

- Do not introduce a backend or database.
- Do not replace `localStorage` with another storage solution without an approved decision.
- Do not remove or change existing functionality unrelated to the requested task.
- Do not add unnecessary dependencies or files.
- Do not change the project specification without discussing the change first.
- Do not claim tests passed without actually running them.
- Inspect existing tests before adding duplicate coverage.