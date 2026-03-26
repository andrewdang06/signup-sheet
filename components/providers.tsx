"use client";

import { useEffect } from "react";
import posthog from "posthog-js";
import { PostHogProvider } from "posthog-js/react";

import { env } from "@/lib/env";

export function Providers({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    if (!env.nextPublicPosthogKey || typeof window === "undefined") {
      return;
    }

    posthog.init(env.nextPublicPosthogKey, {
      api_host: env.nextPublicPosthogHost || "https://us.i.posthog.com",
      capture_pageview: true,
      capture_pageleave: true,
      persistence: "localStorage",
      person_profiles: "identified_only",
    });
  }, []);

  return <PostHogProvider client={posthog}>{children}</PostHogProvider>;
}
