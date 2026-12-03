import { z } from "zod";
import { CSP_NONCE_PLACEHOLDER, CSP_NONCE_SELECTOR } from "../constants";

const NONCE_PATTERN = /^[A-Za-z0-9+/_-]+=*$/;

const cspNonceSchema = z
  .string()
  .regex(NONCE_PATTERN)
  .refine((nonce) => nonce !== CSP_NONCE_PLACEHOLDER);

export const parseCspNonce = (raw: unknown): string | null => {
  const parsed = cspNonceSchema.safeParse(raw);
  return parsed.success ? parsed.data : null;
};

export const readCspNonce = (root: Document): string | null => {
  const element = root.querySelector(CSP_NONCE_SELECTOR);
  return element instanceof HTMLElement ? parseCspNonce(element.nonce) : null;
};
