import { Request, Response } from 'express';
import Stripe from 'stripe';
import he from 'he';
import { handleError, ValidationError } from '@/utils/errors';
import { successResponse } from '@/utils/response';
import { StripeCheckoutRequest, StripeCheckoutResponse } from '@/types';
import { recordStripeEvent } from '@/services/donationService';
import { resolveReturnOrigin } from '@/utils/origins';

const MIN_DONATION_CENTS = 100; // R$ 1,00
const MAX_DONATION_CENTS = 1_000_000; // R$ 10.000,00

export class StripeController {
  private stripe: Stripe | null;

  constructor() {
    const stripeKey = process.env.STRIPE_SECRET_KEY;
    
    // Check if Stripe key is properly configured (not just placeholder values)
    if (!stripeKey || 
        stripeKey === 'sk_test_sua_chave_secreta' || 
        stripeKey === 'sk_test_your_stripe_secret_key' ||
        stripeKey.startsWith('sk_test_your_') ||
        stripeKey.length < 20) {
      console.warn('⚠️  STRIPE_SECRET_KEY not properly configured. Stripe functionality will be disabled.');
      this.stripe = null;
      return;
    }
    
    try {
      this.stripe = new Stripe(stripeKey);
      console.log('✅ Stripe initialized successfully');
    } catch (error) {
      console.error('❌ Failed to initialize Stripe:', error);
      this.stripe = null;
    }
  }

  async createCheckoutSession(req: Request, res: Response): Promise<void> {
    try {
      if (!this.stripe) {
        throw new ValidationError('Stripe payment system is not configured. Please contact the administrator to set up payment processing.');
      }

      const { amount, donationType }: StripeCheckoutRequest = req.body;
      
      if (!amount || !donationType) {
        throw new ValidationError('Amount and donationType are required');
      }

      const amountInCents = Math.round(Number(amount) * 100);

      if (!Number.isFinite(amountInCents) || amountInCents < MIN_DONATION_CENTS || amountInCents > MAX_DONATION_CENTS) {
        throw new ValidationError('O valor deve estar entre R$ 1,00 e R$ 10.000,00');
      }

      if (donationType !== 'once' && donationType !== 'monthly') {
        throw new ValidationError('donationType must be once or monthly');
      }

      const returnOrigin = resolveReturnOrigin(req.headers.origin);

      const session = await this.stripe.checkout.sessions.create({
        payment_method_types: ['card'],
        line_items: [
          {
            price_data: {
              currency: 'brl',
              product_data: {
                name: donationType === 'monthly' ? 'Dízimo Mensal' : 'Dízimo Único',
                description: 'Dízimo para Igreja Santa Rita',
              },
              unit_amount: amountInCents,
              recurring: donationType === 'monthly' ? { interval: 'month' } : undefined,
            },
            quantity: 1,
          },
        ],
        mode: donationType === 'monthly' ? 'subscription' : 'payment',
        success_url: `${returnOrigin}/success?session_id={CHECKOUT_SESSION_ID}`,
        cancel_url: `${returnOrigin}/tithe`,
      });

      const response: StripeCheckoutResponse = { id: session.id };
      res.json(response);
    } catch (error: any) {
      console.error('Erro ao criar sessão:', error);
      handleError(error, res);
    }
  }

  async getCheckoutSession(req: Request, res: Response): Promise<void> {
    try {
      if (!this.stripe) {
        throw new ValidationError('Stripe payment system is not configured.');
      }

      const { sessionId } = req.query;

      if (!sessionId || typeof sessionId !== 'string') {
        throw new ValidationError('sessionId is required');
      }

      const session = await this.stripe.checkout.sessions.retrieve(sessionId);

      res.json({
        id: session.id,
        payment_status: session.payment_status,
        amount_total: session.amount_total,
        currency: session.currency,
      });
    } catch (error: any) {
      handleError(error, res);
    }
  }

  async handleWebhook(req: Request, res: Response): Promise<void> {
    try {
      if (!this.stripe) {
        throw new ValidationError('Stripe payment system is not configured. Please contact the administrator to set up payment processing.');
      }

      const sig = req.headers['stripe-signature'];
      const endpointSecret = process.env.STRIPE_WEBHOOK_SECRET;
      
      if (!sig || !endpointSecret) {
        throw new ValidationError('Missing webhook signature or secret');
      }
      
      let event: Stripe.Event;
      
      try {
        event = this.stripe.webhooks.constructEvent(
          req.body, 
          sig as string, 
          endpointSecret
        );
      } catch (err: any) {
        console.error(`Erro de webhook: ${err.message}`);
        res.status(400).send(`Webhook Error: ${he.escape(err.message)}`);
        return;
      }
      
      // Falha ao gravar responde 500, e o Stripe reenvia o evento
      await recordStripeEvent(event);
      
      res.json({ received: true });
    } catch (error: any) {
      console.error('Webhook error:', error);
      handleError(error, res);
    }
  }
}

export default new StripeController();