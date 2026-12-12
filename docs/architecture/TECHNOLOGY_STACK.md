# Technology stack

| Area                        | Choice                                                          |
| --------------------------- | --------------------------------------------------------------- |
| Runtime and workspace       | Node.js 24.24.0 LTS, pnpm 10.30.3 and TypeScript 5.9.3 (strict) |
| Customer site               | Astro 6.4.8 static output and Tailwind CSS 4.3.5                |
| Backoffice                  | React 19.2.3, Vite 7.3.8 and Tailwind CSS 4.3.5                 |
| Mobile                      | Expo 58.1.3, React Native 0.88.2 and React 19.3.0               |
| Backend                     | Fastify 5.12.9, Zod 4.6.7 and OpenAPI with Swagger UI 5.2.6     |
| Persistence                 | MySQL 8 with Drizzle ORM 0.45.4 and MySQL2 3.26.6               |
| Quality                     | ESLint, Prettier 3.10.2, Vitest 4.1.12 and GitHub Actions       |
| Planned production services | Existing Nginx, PM2 and MySQL                                   |

The workspace lockfile records the resolved dependency versions. Mobile dependencies follow the Expo SDK compatibility matrix. A single API process and static web assets fit the intended VPS topology. Resource use will be measured before deployment planning is finalized.
