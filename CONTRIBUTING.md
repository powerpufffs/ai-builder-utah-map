# Contributing

## Setup

Use Node from `.nvmrc` and pnpm from `package.json`.

```bash
nvm use
corepack enable
pnpm install
cp .env.template .env
```

## Daily Commands

```bash
pnpm run dev
pnpm run fix
pnpm run check
pnpm run ci
```

If you have `just` installed, the `Justfile` mirrors the same commands:

```bash
just dev
just fix
just ci
```

## Commits

Commits use Conventional Commits:

```text
feat: add company profile shell
fix: handle empty sector filter
chore: update drizzle guardrails
```

Hooks run automatically after `pnpm install` via Husky:

- `pre-commit`: format/lint staged files and typecheck.
- `commit-msg`: enforce Conventional Commits.
- `pre-push`: run full CI checks.
