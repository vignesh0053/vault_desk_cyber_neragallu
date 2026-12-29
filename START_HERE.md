# Track 01 — VaultDesk – Fix the account portal

VaultDesk is a fictional company website for login, registration, password recovery, staff information and admin controls. It has **12 intentional bugs**. Find and fix the security problems without breaking the regular features.

## Run the project

Open a terminal in this folder.

```sh
npm install
npm start
```

Open http://localhost:4101 in your browser.

## Demo accounts

These are fictional accounts for this practice app only.

| Username | Password | Role |
|---|---|---|
| admin | VaultAdmin!2026 | admin |
| alice | AliceVault!2026 | user |
| bob | BobVault!2026 | user |
| carol | CarolVault!2026 | auditor |
| deploy-bot | DeployVault!2026 | user |

**Only test your own local copy.** Do not test other websites, systems or teams.

## What must still work

Correct login, new user registration (reject duplicate names), password reset with a valid unexpired token, admin export/stats/secrets, theme and digest preferences, profile editing, staff directory.

## How to work

1. Try the app and find a problem.
2. Find the reason in the code. Fix that reason, not just what you see on the screen.
3. Test the fix and make sure other features still work. Repeat.

## What to submit

- The fixed project in the private GitHub repository assigned by the organizers.
- `REPORT.md`: for each bug, write the problem, cause (file and line), what you changed, and how you tested it.
- `tests/`: one test for each fix that fails before and passes after the fix. `npm test` should run all tests.

## Rules

Keep `data/users.json` unchanged. Do not edit this challenge brief. Do not disable features, hard-code answers or share solutions. AI tools are allowed; be ready to explain every fix yourself.

Accept the organizer’s collaborator invitation and push to your assigned private repository before the deadline. Do not create your own repository. Use the [participant instructions](https://github.com/dhanushveerla/rewind-2026#3-submit-through-github) for the GitHub steps. Finish by pushing the final tag after committing all changes:

```sh
git push
git tag -a final -m "submission"
git push origin final
```
