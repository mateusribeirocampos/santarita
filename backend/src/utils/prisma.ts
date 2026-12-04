import { PrismaClient } from '@prisma/client';

// Uma única instância (e um único pool de conexões) para toda a aplicação
export const prisma = new PrismaClient();
