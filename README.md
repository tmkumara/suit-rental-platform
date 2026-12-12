# Suit Rental Platform

Lightweight wedding suit rental management platform.

| Application                          | Local command         | Default port |
| ------------------------------------ | --------------------- | ------------ |
| Public website (Astro)               | `pnpm dev:website`    | 4321         |
| Shop backoffice (React and Vite)     | `pnpm dev:backoffice` | 5173         |
| Staff mobile (React Native and Expo) | `pnpm dev:mobile`     | 8081 (Metro) |
| REST API (Fastify)                   | `pnpm dev:api`        | 8085         |

Install Node.js 24 LTS and the pnpm version in `package.json`. Run `pnpm install --frozen-lockfile` and then `pnpm dev` to start the two web applications and API together. Launch Metro separately for mobile. API development documentation is available at [localhost:8085/docs](http://localhost:8085/docs/).

## Project status

Phase 00 establishes the technical scaffold. Architecture and business requirements are drafts, subject to confirmation.

- [Local development](docs/development/LOCAL_DEVELOPMENT.md)
- [Architecture](docs/architecture/ARCHITECTURE.md)
- [Technology stack](docs/architecture/TECHNOLOGY_STACK.md)
- [Project scope](docs/requirements/PROJECT_SCOPE.md)
- [Deployment strategy](docs/deployment/DEPLOYMENT_STRATEGY.md)
- [Changelog](docs/CHANGELOG.md)
- [Google Drive project folder](https://drive.google.com/drive/folders/1osvpxQqHz3hATIoSJv_WdH8WXlbRDugo)
