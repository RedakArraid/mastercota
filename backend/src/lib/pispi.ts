import { createHmac, timingSafeEqual } from "node:crypto";
import { readFileSync } from "node:fs";
import https from "node:https";

const DEFAULT_TIMEOUT_MS = 20_000;
const ECOMMERCE_CATEGORY = "521";
const WRITE_SCOPE = "demande_paiement.write";
const READ_SCOPE = "demande_paiement.read";

type PispiToken = {
  access_token?: string;
  expires_in?: number;
  token_type?: string;
};

export type PispiRequestToPay = {
  txId: string;
  payeurAlias?: string;
  payeAlias?: string;
  montant?: number;
  statut?: string;
  statutRaison?: string;
  end2endId?: string;
  endToEndId?: string;
  dateDemande?: string;
  dateIrrevocabilite?: string;
  [key: string]: unknown;
};

export class PispiApiError extends Error {
  constructor(message: string, public readonly status: number, public readonly data?: unknown) {
    super(message);
    this.name = "PispiApiError";
  }
}

type PispiConfig = {
  baseUrl: string;
  tokenUrl: string;
  clientId: string;
  clientSecret: string;
  apiKey: string;
  payeeAlias: string;
  webhookSecret: string;
  scopePrefix: string;
  apiKeyHeader: string;
  mtlsOnToken: boolean;
  environment: "sandbox" | "production";
};

const tokenCache = new Map<string, { value: string; expiresAt: number }>();

function env(name: string): string {
  return (process.env[name] || "").trim();
}

export function isPispiMtlsConfigured(): boolean {
  const hasP12 = Boolean(env("PISPI_MTLS_P12_PATH") || env("PISPI_MTLS_P12_BASE64"));
  const hasPem =
    Boolean(env("PISPI_MTLS_CERT_PATH") || env("PISPI_MTLS_CERT_BASE64")) &&
    Boolean(env("PISPI_MTLS_KEY_PATH") || env("PISPI_MTLS_KEY_BASE64"));
  return hasP12 || hasPem;
}

type MtlsCredentials = {
  pfx?: Buffer;
  cert?: Buffer;
  key?: Buffer;
  ca?: Buffer;
  passphrase?: string;
};

function readCredential(pathVar: string, b64Var: string): Buffer | undefined {
  const b64 = env(b64Var);
  if (b64) return Buffer.from(b64, "base64");
  const filePath = env(pathVar);
  if (filePath) return readFileSync(filePath);
  return undefined;
}

function loadMtlsCredentials(): MtlsCredentials | null {
  if (!isPispiMtlsConfigured()) return null;
  const passphrase = env("PISPI_MTLS_PASSPHRASE") || undefined;
  const ca = readCredential("PISPI_MTLS_CA_PATH", "PISPI_MTLS_CA_BASE64");
  const pfx = readCredential("PISPI_MTLS_P12_PATH", "PISPI_MTLS_P12_BASE64");
  if (pfx) return { pfx, ...(ca ? { ca } : {}), ...(passphrase ? { passphrase } : {}) };
  const cert = readCredential("PISPI_MTLS_CERT_PATH", "PISPI_MTLS_CERT_BASE64");
  const key = readCredential("PISPI_MTLS_KEY_PATH", "PISPI_MTLS_KEY_BASE64");
  if (!cert || !key) return null;
  return { cert, key, ...(ca ? { ca } : {}), ...(passphrase ? { passphrase } : {}) };
}

async function transportFetch(
  url: string,
  init: { method?: string; headers?: Record<string, string>; body?: string },
  useMtls: boolean
): Promise<{ ok: boolean; status: number; text: string }> {
  const mtls = useMtls ? loadMtlsCredentials() : null;
  if (!mtls) {
    const response = await fetch(url, {
      method: init.method ?? "GET",
      signal: AbortSignal.timeout(DEFAULT_TIMEOUT_MS),
      headers: init.headers,
      body: init.body,
    });
    return { ok: response.ok, status: response.status, text: await response.text() };
  }

  const parsed = new URL(url);
  return new Promise((resolve, reject) => {
    const req = https.request(
      {
        protocol: parsed.protocol,
        hostname: parsed.hostname,
        port: parsed.port || 443,
        path: `${parsed.pathname}${parsed.search}`,
        method: init.method ?? "GET",
        headers: init.headers,
        timeout: DEFAULT_TIMEOUT_MS,
        rejectUnauthorized: true,
        ...mtls,
      },
      (res) => {
        const chunks: Buffer[] = [];
        res.on("data", (chunk: Buffer) => chunks.push(chunk));
        res.on("end", () => {
          const status = res.statusCode ?? 0;
          resolve({
            ok: status >= 200 && status < 300,
            status,
            text: Buffer.concat(chunks).toString("utf8"),
          });
        });
      }
    );
    req.on("timeout", () => {
      req.destroy(new Error("PI-SPI request timeout"));
    });
    req.on("error", reject);
    if (init.body) req.write(init.body);
    req.end();
  });
}

function requireHttps(name: string, value: string): string {
  if (!value) throw new Error(`${name} manquant`);
  const url = new URL(value);
  if (url.protocol !== "https:") throw new Error(`${name} doit utiliser HTTPS`);
  return value.replace(/\/$/, "");
}

export function pispiConfig(): PispiConfig {
  const environment = (env("PISPI_ENVIRONMENT") || "sandbox").toLowerCase();
  if (environment !== "sandbox" && environment !== "production") {
    throw new Error("PISPI_ENVIRONMENT doit valoir sandbox ou production");
  }
  if (environment === "production" && !isPispiMtlsConfigured()) {
    throw new Error("PI-SPI production nécessite le mTLS/PICERT du participant; l’adaptateur actuel est limité au sandbox");
  }
  return {
    baseUrl: requireHttps("PISPI_API_BASE_URL", env("PISPI_API_BASE_URL")),
    tokenUrl: requireHttps("PISPI_TOKEN_URL", env("PISPI_TOKEN_URL")),
    clientId: env("PISPI_CLIENT_ID") || (() => { throw new Error("PISPI_CLIENT_ID manquant"); })(),
    clientSecret: env("PISPI_CLIENT_SECRET") || (() => { throw new Error("PISPI_CLIENT_SECRET manquant"); })(),
    apiKey: env("PISPI_API_KEY") || (() => { throw new Error("PISPI_API_KEY manquante"); })(),
    payeeAlias: env("PISPI_PAYEE_ALIAS") || (() => { throw new Error("PISPI_PAYEE_ALIAS manquant"); })(),
    webhookSecret: env("PISPI_WEBHOOK_SECRET"),
    scopePrefix: env("PISPI_SCOPE_PREFIX") || "piz/",
    apiKeyHeader: env("PISPI_API_KEY_HEADER") || "X-API-Key",
    mtlsOnToken: env("PISPI_MTLS_TOKEN").toLowerCase() !== "false",
    environment,
  };
}

function scopeValue(config: PispiConfig, scopes: string[]): string {
  return scopes.map(scope => scope.includes("/") ? scope : `${config.scopePrefix}${scope}`).join(" ");
}

async function accessToken(scopes: string[]): Promise<string> {
  const config = pispiConfig();
  const scope = scopeValue(config, scopes);
  const cacheKey = `${config.tokenUrl}|${config.clientId}|${scope}`;
  const cached = tokenCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now() + 60_000) {
    return cached.value;
  }
  const body = new URLSearchParams({
    grant_type: "client_credentials",
    client_id: config.clientId,
    client_secret: config.clientSecret,
    scope,
  });
  const response = await transportFetch(
    config.tokenUrl,
    {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: body.toString(),
    },
    config.mtlsOnToken
  );
  let data: PispiToken & { error?: string; error_description?: string };
  try {
    data = JSON.parse(response.text) as PispiToken & { error?: string; error_description?: string };
  } catch {
    throw new Error("Réponse OAuth2 PI-SPI invalide");
  }
  if (!response.ok || !data.access_token) {
    throw new Error(data.error_description || data.error || "Authentification PI-SPI indisponible");
  }
  tokenCache.set(cacheKey, {
    value: data.access_token,
    expiresAt: Date.now() + Math.max(60, Number(data.expires_in || 300)) * 1000,
  });
  return data.access_token;
}

async function apiFetch(path: string, init: { method?: string; headers?: Record<string, string>; body?: string } | undefined, scopes: string[]) {
  const config = pispiConfig();
  const token = await accessToken(scopes);
  const response = await transportFetch(
    `${config.baseUrl}${path}`,
    {
      method: init?.method,
      body: init?.body,
      headers: {
        Authorization: `Bearer ${token}`,
        [config.apiKeyHeader]: config.apiKey,
        "Content-Type": "application/json",
        ...(init?.headers || {}),
      },
    },
    true
  );
  let data: any = null;
  try { data = JSON.parse(response.text); } catch { /* handled below */ }
  return { ok: response.ok, status: response.status, data };
}

export async function createPispiRequestToPay(options: {
  txId: string;
  payerAlias: string;
  amount: number;
  purpose: "create" | "extend";
  cotisationId: string;
}) {
  const config = pispiConfig();
  if (!/^[0-9a-f-]{36}$/i.test(options.payerAlias)) throw new Error("Alias PI-SPI payeur invalide");
  const amount = Math.round(Number(options.amount));
  if (!Number.isSafeInteger(amount) || amount <= 0) throw new Error("Montant PI-SPI invalide");
  const dateLimitePaiement = new Date(Date.now() + 2 * 60_000).toISOString();
  const payload = {
    txId: options.txId,
    confirmation: false,
    categorie: ECOMMERCE_CATEGORY,
    payeurAlias: options.payerAlias,
    payeAlias: config.payeeAlias,
    montant: amount,
    dateLimitePaiement,
    motif: options.purpose === "extend" ? "Prolongation Mastercota" : "Frais Mastercota",
    refDocType: "CINV",
    refDocNumero: `MC-${options.cotisationId}`,
  };
  const result = await apiFetch("/demandes-paiements", {
    method: "POST",
    body: JSON.stringify(payload),
  }, [WRITE_SCOPE]);
  if (!result.ok || !result.data) {
    throw new PispiApiError(result.data?.message || result.data?.detail || "Création de la demande PI-SPI impossible", result.status, result.data);
  }
  const created = result.data as PispiRequestToPay;
  if (pispiStatus(created) === "REJETE" && String(created.statutRaison || "").toUpperCase() === "DU03") {
    return getPispiRequestToPay(options.txId);
  }
  return created;
}

export async function getPispiRequestToPay(txId: string): Promise<PispiRequestToPay> {
  const result = await apiFetch(`/demandes-paiements/${encodeURIComponent(txId)}`, undefined, [READ_SCOPE]);
  if (!result.ok || !result.data) {
    throw new PispiApiError(result.data?.message || result.data?.detail || "Vérification PI-SPI indisponible", result.status, result.data);
  }
  return result.data as PispiRequestToPay;
}

export function pispiStatus(value: PispiRequestToPay): string {
  return String(value.statut || "").toUpperCase();
}

export function pispiEndToEndId(value: PispiRequestToPay): string | null {
  const id = value.end2endId || value.endToEndId;
  return typeof id === "string" && id ? id : null;
}

export function verifyPispiWebhookSignature(rawBody: string, signature: string | null | undefined): boolean {
  const secret = env("PISPI_WEBHOOK_SECRET");
  if (!secret || !signature) return false;
  const received = signature.trim().replace(/^sha256=/i, "").toLowerCase();
  if (!/^[a-f0-9]{64}$/.test(received)) return false;
  const expected = createHmac("sha256", secret).update(rawBody).digest("hex");
  return timingSafeEqual(Buffer.from(expected, "hex"), Buffer.from(received, "hex"));
}

export function pispiWebhookTxIds(payload: unknown): string[] {
  if (!payload || typeof payload !== "object") return [];
  const root = payload as Record<string, unknown>;
  const items = Array.isArray(root.data) ? root.data : [root];
  const ids = new Set<string>();
  for (const item of items) {
    if (!item || typeof item !== "object") continue;
    const txId = (item as Record<string, unknown>).txId;
    if (typeof txId === "string" && txId) ids.add(txId);
  }
  return [...ids];
}

export function resetPispiTokenCacheForTests() {
  tokenCache.clear();
}
