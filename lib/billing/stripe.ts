import Stripe from "stripe";

import { getRequiredEnv } from "@/lib/env";

let stripe: Stripe | null = null;

export function getStripe() {
  if (!stripe) {
    stripe = new Stripe(getRequiredEnv("STRIPE_SECRET_KEY"));
  }

  return stripe;
}
