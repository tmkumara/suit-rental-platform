# Local development

Use Node.js 24 LTS and the pnpm version declared in the root manifest. Git and registry access are required. MySQL is optional and the Phase 00 API runs without it.

Run `pnpm install --frozen-lockfile` from the repository root. For overrides, copy `.env.example` to `.env` with `Copy-Item .env.example .env` in PowerShell or `cp .env.example .env` in Linux. The API loads that file during local development.

| Command                | Purpose                                                  |
| ---------------------- | -------------------------------------------------------- |
| `pnpm dev`             | Start API (8085), website (4321) and backoffice (5173)   |
| `pnpm dev:api`         | Start API in watch mode                                  |
| `pnpm dev:website`     | Start the website                                        |
| `pnpm dev:backoffice`  | Start the backoffice                                     |
| `pnpm dev:mobile`      | Start Expo Metro (8081)                                  |
| `pnpm build`           | Build API, website and backoffice                        |
| `pnpm lint`            | Run ESLint                                               |
| `pnpm typecheck`       | Check all workspaces, including mobile                   |
| `pnpm test`            | Run Vitest including Fastify injection tests             |
| `pnpm format`          | Apply Prettier formatting                                |
| `pnpm format:check`    | Check formatting                                         |
| `pnpm validate:mobile` | Resolve Expo configuration and bundle Android JavaScript |

Visit `http://localhost:8085/health`, `http://localhost:8085/api/v1/info`, or `http://localhost:8085/docs/`. Set `CORS_ORIGINS` to a comma-separated list of exact origins when a browser client calls the API.

For a physical mobile device, set `API_HOST=0.0.0.0` in the root environment file and `EXPO_PUBLIC_API_URL=http://<computer-lan-ip>:8085` in `apps/mobile/.env.local`. Put the computer and device on the same trusted LAN and open the app with an Expo Go version compatible with the pinned SDK. For Android emulators, the host address is typically `10.0.2.2`. Static CI validation uses no emulator or native build.

Drizzle configuration lives at `apps/api/drizzle.config.ts`. Run future Drizzle commands from that directory with local database credentials when a migration task is approved.
