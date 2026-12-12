# Deployment strategy

The planned target is the existing Ubuntu 24.04 VPS with 1 vCPU, approximately 2 GB RAM, 1 GB swap and 16 GB available disk, shared with other production applications. Phase 00 introduces no deployment.

Build artifacts off-server. Plan to serve the static website and backoffice through Nginx and forward API traffic to a single PM2-managed Fastify process bound to loopback on port 8085. Keep credentials in protected host configuration. Provision a dedicated database and restricted account within the existing MySQL 8 service when persistence is approved.

Before a separately approved deployment, confirm DNS, TLS, route ownership, port availability and spare capacity. Review example configurations with the server operator, record current resource usage, and define rollback to the previous application artifacts and proxy configuration. Verify health and API routing after rollout and track impact on existing services.

CI builds and validates the workspace. Release and deployment are manual and require approval.
