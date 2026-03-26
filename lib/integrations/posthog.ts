import { PostHog } from "posthog-node";

import { env } from "@/lib/env";

let client: PostHog | null = null;

function getClient() {
  if (!env.posthogKey) {
    return null;
  }

  if (!client) {
    client = new PostHog(env.posthogKey, {
      host: env.nextPublicPosthogHost || "https://us.i.posthog.com",
      flushAt: 1,
      flushInterval: 0,
    });
  }

  return client;
}

export async function captureServerEvent({
  distinctId,
  event,
  properties,
}: {
  distinctId: string;
  event: string;
  properties?: Record<string, unknown>;
}) {
  const posthog = getClient();

  if (!posthog) {
    return;
  }

  posthog.capture({
    distinctId,
    event,
    properties,
  });
}
