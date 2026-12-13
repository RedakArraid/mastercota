export async function paystackFetch(path: string, init?: RequestInit) {
  const secret = process.env.PAYSTACK_SECRET_KEY;
  if (!secret) throw new Error("PAYSTACK_SECRET_KEY manquant");
  const res = await fetch(`https://api.paystack.co${path}`, {
    ...init,
    signal: AbortSignal.timeout(20000),
    headers: {
      Authorization: `Bearer ${secret}`,
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
  });
  const text = await res.text();
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let data: any;
  try {
    data = text ? JSON.parse(text) : {};
  } catch {
    return {
      ok: false,
      status: res.status,
      data: { status: false, message: "Réponse prestataire invalide" },
    };
  }
  return { ok: res.ok && data?.status === true, status: res.status, data };
}
