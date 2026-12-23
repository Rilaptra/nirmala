# Changelog

## [0.4.0] - 2026-08-02

- 🚀 Added GitHub Actions workflow to automate publishing to NPM upon release
- ⚙️ Configured Bun as the package manager within the CI pipeline
- 📦 Updated package.json with repository, homepage, and bugs tracking metadata

## [0.3.0] - 2026-08-02

- 🚀 Migrate package to @rilaptra/nirmala-engine and enable distribution via npm.
- 📦 Update build process to generate a single bundled executable using 'bun build --compile'.
- ⚙️ Introduce Plugin System with lifecycle hooks (beforeBuild/afterBuild/beforeCompile/afterCompile).
- 🗄️ Add native support for Drizzle ORM via nirmala/db adapter.
- 🧹 Refactor CLI to use bunx for project initialization and local development execution.
- 📖 Update documentation for NPM usage and engine contributor workflow.

## [0.2.0] - 2026-08-02

- 🚀 Added GitHub Actions workflow for cross-platform binary builds (Windows, Linux, macOS).
- 📦 Configured automated artifacts release upon tag creation.
- 🛠 Updated .gitignore to exclude build artifacts and generated files.
- ⚙️ Implemented build-engine.ts for cross-target binary compilation.
- 📖 Added architecture documentation (DOCS.md) and project roadmap (PLAN.md).
- ⚡️ Refactored engine build process to support programmatic Vite builds for SSR.
