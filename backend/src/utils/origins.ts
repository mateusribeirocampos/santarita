const FIXED_ORIGINS = [
  'http://localhost:3000',
  'http://localhost:5173',
  'https://igrejasantaritaourofino.vercel.app',
  'https://santa-rita-front-git-main-mateusribeirocampos-projects.vercel.app'
];

const frontendUrl = (): string => (process.env.FRONTEND_URL || 'http://localhost:3000').replace(/\/+$/, '');

export const isAllowedOrigin = (origin: string): boolean =>
  origin === frontendUrl() || FIXED_ORIGINS.includes(origin);

// Base das URLs de retorno do Stripe: nunca um domínio desconhecido
export const resolveReturnOrigin = (origin: string | undefined): string =>
  origin && isAllowedOrigin(origin) ? origin : frontendUrl();
