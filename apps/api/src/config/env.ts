export interface AppEnvironment {
  appEnv: string;
  port: number;
  apiPrefix: string;
  accessSecret: string;
  refreshSecret: string;
  accessTtlSeconds: number;
  refreshTtlSeconds: number;
  otpExpirySeconds: number;
  otpResendCooldownSeconds: number;
  otpMaxAttempts: number;
  showDevOtp: boolean;
  corsOrigins: string[];
  defaultTimezone: string;
}

function integer(value: string | undefined, fallback: number): number {
  const parsed = Number.parseInt(value ?? '', 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

export function environment(): AppEnvironment {
  const appEnv = process.env.APP_ENV ?? process.env.NODE_ENV ?? 'development';
  const configuredAccessSecret = process.env.JWT_ACCESS_SECRET;
  const configuredRefreshSecret = process.env.JWT_REFRESH_SECRET;
  const accessSecret = configuredAccessSecret ?? 'development-access-secret-change-before-production';
  const refreshSecret = configuredRefreshSecret ?? 'development-refresh-secret-change-before-production';

  if (
    appEnv === 'production' &&
    (!configuredAccessSecret ||
      !configuredRefreshSecret ||
      accessSecret.length < 32 ||
      refreshSecret.length < 32 ||
      accessSecret === refreshSecret)
  ) {
    throw new Error(
      'Production JWT_ACCESS_SECRET and JWT_REFRESH_SECRET are required, distinct, and at least 32 characters long.',
    );
  }

  return {
    appEnv,
    port: integer(process.env.PORT, 4000),
    apiPrefix: process.env.API_PREFIX ?? 'api/v1',
    accessSecret,
    refreshSecret,
    accessTtlSeconds: integer(process.env.JWT_ACCESS_TTL_SECONDS, 900),
    refreshTtlSeconds: integer(process.env.JWT_REFRESH_TTL_SECONDS, 2_592_000),
    otpExpirySeconds: integer(process.env.OTP_EXPIRY_SECONDS, 300),
    otpResendCooldownSeconds: integer(process.env.OTP_RESEND_COOLDOWN_SECONDS, 60),
    otpMaxAttempts: integer(process.env.OTP_MAX_ATTEMPTS, 5),
    showDevOtp: process.env.SHOW_DEV_OTP === 'true',
    corsOrigins: (process.env.CORS_ORIGINS ?? 'http://localhost:3000,http://localhost:3001')
      .split(',')
      .map((origin) => origin.trim())
      .filter(Boolean),
    defaultTimezone: process.env.DEFAULT_TIMEZONE ?? 'Asia/Kolkata',
  };
}
