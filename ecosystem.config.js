module.exports = {
  apps: [{
    name: 'dataviva',
    script: 'server/index.ts',
    interpreter: 'tsx',
    instances: 1,
    exec_mode: 'fork',
    env: {
      NODE_ENV: 'production',
      PORT: process.env.PORT || 3003,
      CORS_ORIGIN: process.env.CORS_ORIGIN || '*',
      AUTH_ENABLED: process.env.AUTH_ENABLED || 'false',
      JWT_SECRET: process.env.JWT_SECRET || 'your-secret-key',
      SESSION_SECRET: process.env.SESSION_SECRET || 'your-session-secret',
      RATE_LIMIT_ENABLED: process.env.RATE_LIMIT_ENABLED || 'true',
      RATE_LIMIT_WINDOW: process.env.RATE_LIMIT_WINDOW || '900000',
      RATE_LIMIT_MAX: process.env.RATE_LIMIT_MAX || '100',
      MONITORING_ENABLED: process.env.MONITORING_ENABLED || 'true',
      DASHBOARD_DATA_PATH: process.env.DASHBOARD_DATA_PATH || ''
    },
    error_file: './logs/pm2-error.log',
    out_file: './logs/pm2-out.log',
    log_date_format: 'YYYY-MM-DD HH:mm:ss Z',
    merge_logs: true,
    autorestart: true,
    watch: false,
    max_memory_restart: '1G',
    min_uptime: '10s',
    max_restarts: 10
  }]
};
