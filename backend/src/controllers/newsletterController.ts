import { Request, Response } from 'express';
import { prisma } from '@/utils/prisma';
import { handleError, ValidationError } from '@/utils/errors';
import { successResponse } from '@/utils/response';
import { Validator } from '@/utils/validation';

export const subscribe = async (req: Request, res: Response): Promise<void> => {
  try {
    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    if (!Validator.isEmail(email)) {
      throw new ValidationError('Informe um e-mail válido');
    }

    await prisma.newsletter.upsert({
      where: { email },
      create: { email },
      update: { isActive: true }
    });

    // Mesma resposta para e-mail novo ou já cadastrado
    successResponse(res, undefined, 'Inscrição registrada');
  } catch (error: any) {
    handleError(error, res);
  }
};
