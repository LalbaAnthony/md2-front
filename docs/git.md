# Git usage

### Branching

We use a Git workflow based on two main branches:

| Branch    | Purpose                                                            |
| --------- | ------------------------------------------------------------------ |
| `main`    | Production-ready code. Every push to `main` deploys to production. |
| `develop` | A development branch for ongoing work.                             |

For non-main branches, use prefixes to clarify the purpose:

| Prefix  | When to use                 | Example              |
| ------- | --------------------------- | -------------------- |
| `feat/` | New feature                 | `feat/url-import`    |
| `fix/`  | Bug fix                     | `fix/size-counter`   |
| `ref/`  | Code refactoring or cleanup | `ref/settings-store` |
| `docs/` | Documentation changes       | `docs/deployment`    |
| `test/` | Adding or updating tests    | `test/toolbar-e2e`   |

All contributions go through pull requests. Direct pushes to `main` are not allowed. The `ci` workflow runs on every pull request to `develop` and `main`.

### Commits

- Conventional Commits (https://www.conventionalcommits.org/)
  - `feat: add the URL import dialog`
  - `fix: announce the size counter only on state change`
  - `chore: update dependencies`
- No emoji, no en dash, no em dash: the `commit-msg` hook rejects them once `npm run prepare` has activated the hooks.

### Workflows

In any case, make sure you're up to date with the remote repo before starting any work using `git fetch`/`git pull`.

Working on a new feature or bugfix? Here's the standard workflow:

```sh
git fetch

# Create a new branch from develop
git checkout develop
git pull origin develop
git pull origin main # To keep develop up to date with main
git checkout -b feat/my-new-feature

# Make your changes, then stage and commit them, and push to the remote branch
git add . ; git commit -m "feat: add new feature"
git push

# Merge to develop via a pull request on GitHub, get it reviewed and approved, then merge it.

# Merge to main via a pull request on GitHub, get it reviewed and approved, then merge it.

# Delete the feature branch if it's no longer needed
git branch -d feat/my-new-feature

# Switch back to develop for the next work
git checkout develop
```

Update `main` using `develop`:

```sh
git fetch

# Keep main up to date with develop
git checkout develop
git pull --rebase
git pull origin main
git push

git checkout main
git pull --rebase
git pull origin develop
git push

# Switch back to develop for the next work
git checkout develop
```
