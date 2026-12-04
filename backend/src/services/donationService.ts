import Stripe from 'stripe';
import { DonationStatus, DonationType } from '@prisma/client';
import { prisma } from '@/utils/prisma';

interface DonationRecord {
  stripeId: string;
  amountInCents: number;
  currency: string;
  donationType: DonationType;
  status: DonationStatus;
  donorEmail?: string | null;
  donorName?: string | null;
}

// upsert: o Stripe pode reenviar o mesmo evento
const saveDonation = async ({ stripeId, amountInCents, currency, ...data }: DonationRecord): Promise<void> => {
  const record = { ...data, amount: amountInCents / 100, currency: currency.toUpperCase() };
  await prisma.donation.upsert({
    where: { stripeId },
    create: { stripeId, ...record },
    update: record
  });
};

const fromSession = (session: Stripe.Checkout.Session, status: DonationStatus): DonationRecord => ({
  stripeId: session.id,
  amountInCents: session.amount_total ?? 0,
  currency: session.currency ?? 'brl',
  donationType: session.mode === 'subscription' ? 'MONTHLY' : 'ONCE',
  status,
  donorEmail: session.customer_details?.email,
  donorName: session.customer_details?.name
});

export const recordStripeEvent = async (event: Stripe.Event): Promise<void> => {
  switch (event.type) {
    case 'checkout.session.completed':
    case 'checkout.session.async_payment_succeeded': {
      const session = event.data.object as Stripe.Checkout.Session;
      await saveDonation(fromSession(session, session.payment_status === 'paid' ? 'PAID' : 'PENDING'));
      break;
    }
    case 'checkout.session.async_payment_failed':
      await saveDonation(fromSession(event.data.object as Stripe.Checkout.Session, 'CANCELLED'));
      break;
    case 'invoice.paid': {
      const invoice = event.data.object as Stripe.Invoice;
      // A primeira cobrança da assinatura já é registrada pelo checkout
      if (invoice.billing_reason !== 'subscription_cycle') break;
      await saveDonation({
        stripeId: invoice.id,
        amountInCents: invoice.amount_paid,
        currency: invoice.currency,
        donationType: 'MONTHLY',
        status: 'PAID',
        donorEmail: invoice.customer_email,
        donorName: invoice.customer_name
      });
      break;
    }
  }
};
