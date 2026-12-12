// Review paths and environment with the server operator before use.
module.exports = {
  apps: [
    {
      name: "suit-rental-api",
      cwd: "/srv/suit-rental/apps/api",
      script: "dist/server.js",
      instances: 1,
      kill_timeout: 10000,
      env: {
        NODE_ENV: "production",
        API_HOST: "127.0.0.1",
        API_PORT: "8085",
      },
    },
  ],
};
