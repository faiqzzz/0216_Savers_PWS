module.exports = {
  apps: [
    {
      name: "savers-api",
      script: "./server.js",
      cwd: "/var/www/savers-web-service/backend",
      instances: 1,
      exec_mode: "fork",
      autorestart: true,
      watch: false,
      max_memory_restart: "512M",
      env: {
        NODE_ENV: "production",
        PORT: 4000,
      },
      error_file: "/var/log/pm2/savers-api-error.log",
      out_file: "/var/log/pm2/savers-api-out.log",
      merge_logs: true,
      time: true,
    },
  ],
};
