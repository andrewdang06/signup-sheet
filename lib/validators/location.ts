import { z } from "zod";

import { optionalTrimmedString } from "@/lib/validators/shared";

export const locationSchema = z.object({
  name: z.string().trim().min(2, "Location name is required."),
  code: optionalTrimmedString,
  addressLine1: optionalTrimmedString,
  addressLine2: optionalTrimmedString,
  city: optionalTrimmedString,
  state: optionalTrimmedString,
  postalCode: optionalTrimmedString,
  country: optionalTrimmedString,
  timezone: z.string().trim().min(2, "Timezone is required.").default("America/Chicago"),
});

export type LocationInput = z.infer<typeof locationSchema>;
