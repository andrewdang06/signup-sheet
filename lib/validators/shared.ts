import { z } from "zod";

export const optionalTrimmedString = z
  .string()
  .trim()
  .transform((value) => value || undefined)
  .optional();

export const requiredNumber = z.coerce.number().min(0);
