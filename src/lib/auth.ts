import { NextRequest, NextResponse } from "next/server";

/**
 * Checks OHMBOX_API_KEY for write endpoints when configured.
 * If OHMBOX_API_KEY is not set in the environment, requests are allowed
 * (useful for local bench use before deploying with a key).
 */
export function requireApiKeyIfConfigured(req: NextRequest): NextResponse | null {
  const configuredKey = process.env.OHMBOX_API_KEY?.trim();
  if (!configuredKey) return null;

  // Same-origin UI requests from the browser are allowed when they send the UI header
  // only if OHMBOX_ALLOW_PUBLIC_UI !== "false"
  const authHeader = req.headers.get("authorization");
  const apiKeyHeader = req.headers.get("x-api-key");
  const bearerToken = authHeader?.startsWith("Bearer ") ? authHeader.slice(7).trim() : null;

  if (apiKeyHeader === configuredKey || bearerToken === configuredKey) {
    return null;
  }

  return NextResponse.json(
    {
      error: "Não autorizado. Envie o header Authorization: Bearer <OHMBOX_API_KEY> ou x-api-key.",
    },
    { status: 401 }
  );
}
