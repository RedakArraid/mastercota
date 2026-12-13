/** Pays supportés pour l'authentification WhatsApp et les contributions Wave. */
export type CountryDial = {
  iso: string;
  name: string;
  flag: string;
  dial: string;
  /** Longueur du numéro national (chiffres saisis, hors indicatif) */
  nationalLength: number;
  placeholder: string;
};

export const PAYSTACK_COUNTRIES: CountryDial[] = [
  {
    iso: "CI",
    name: "Côte d'Ivoire",
    flag: "🇨🇮",
    dial: "+225",
    nationalLength: 10,
    placeholder: "0700000000",
  },
  {
    iso: "SN",
    name: "Sénégal",
    flag: "🇸🇳",
    dial: "+221",
    nationalLength: 9,
    placeholder: "771234567",
  },
  {
    iso: "ML",
    name: "Mali",
    flag: "🇲🇱",
    dial: "+223",
    nationalLength: 8,
    placeholder: "70123456",
  },
  {
    iso: "BF",
    name: "Burkina Faso",
    flag: "🇧🇫",
    dial: "+226",
    nationalLength: 8,
    placeholder: "70123456",
  },
  {
    iso: "BJ",
    name: "Bénin",
    flag: "🇧🇯",
    dial: "+229",
    nationalLength: 10,
    placeholder: "0197000000",
  },
  {
    iso: "TG",
    name: "Togo",
    flag: "🇹🇬",
    dial: "+228",
    nationalLength: 8,
    placeholder: "90123456",
  },
  {
    iso: "NE",
    name: "Niger",
    flag: "🇳🇪",
    dial: "+227",
    nationalLength: 8,
    placeholder: "90123456",
  },
  {
    iso: "CM",
    name: "Cameroun",
    flag: "🇨🇲",
    dial: "+237",
    nationalLength: 9,
    placeholder: "670123456",
  },
  {
    iso: "GN",
    name: "Guinée",
    flag: "🇬🇳",
    dial: "+224",
    nationalLength: 9,
    placeholder: "620123456",
  },
  {
    iso: "GA",
    name: "Gabon",
    flag: "🇬🇦",
    dial: "+241",
    nationalLength: 8,
    placeholder: "06123456",
  },
  {
    iso: "FR",
    name: "France",
    flag: "🇫🇷",
    dial: "+33",
    nationalLength: 9,
    placeholder: "612345678",
  },
  {
    iso: "BE",
    name: "Belgique",
    flag: "🇧🇪",
    dial: "+32",
    nationalLength: 9,
    placeholder: "470123456",
  },
  {
    iso: "CH",
    name: "Suisse",
    flag: "🇨🇭",
    dial: "+41",
    nationalLength: 9,
    placeholder: "791234567",
  },
  {
    iso: "CA",
    name: "Canada",
    flag: "🇨🇦",
    dial: "+1",
    nationalLength: 10,
    placeholder: "5141234567",
  },
  {
    iso: "US",
    name: "États-Unis",
    flag: "🇺🇸",
    dial: "+1",
    nationalLength: 10,
    placeholder: "2025550123",
  },
  {
    iso: "GB",
    name: "Royaume-Uni",
    flag: "🇬🇧",
    dial: "+44",
    nationalLength: 10,
    placeholder: "7700900077",
  },
  {
    iso: "NG",
    name: "Nigeria",
    flag: "🇳🇬",
    dial: "+234",
    nationalLength: 10,
    placeholder: "8012345678",
  },
  {
    iso: "GH",
    name: "Ghana",
    flag: "🇬🇭",
    dial: "+233",
    nationalLength: 9,
    placeholder: "241234567",
  },
  {
    iso: "KE",
    name: "Kenya",
    flag: "🇰🇪",
    dial: "+254",
    nationalLength: 9,
    placeholder: "712345678",
  },
  {
    iso: "ZA",
    name: "Afrique du Sud",
    flag: "🇿🇦",
    dial: "+27",
    nationalLength: 9,
    placeholder: "821234567",
  },
  {
    iso: "EG",
    name: "Égypte",
    flag: "🇪🇬",
    dial: "+20",
    nationalLength: 10,
    placeholder: "1001234567",
  },
];

export const DEFAULT_COUNTRY_ISO = "CI";

export function getCountryByIso(iso: string): CountryDial {
  return (
    PAYSTACK_COUNTRIES.find((c) => c.iso === iso) ?? PAYSTACK_COUNTRIES[0]
  );
}

export function getCountryByDial(dial: string): CountryDial | undefined {
  const normalized = dial.startsWith("+") ? dial : `+${dial}`;
  return PAYSTACK_COUNTRIES.find((c) => c.dial === normalized);
}

/** Construit un numéro E.164 à partir de l'indicatif et du national. */
export function buildE164(country: CountryDial, national: string): string {
  const digits = national.replace(/\D/g, "");
  return `${country.dial}${digits}`;
}

export function isValidNational(
  country: CountryDial,
  national: string
): boolean {
  const digits = national.replace(/\D/g, "");
  return digits.length === country.nationalLength;
}

export function isoFromE164(e164: string): string | null {
  const digits = e164.replace(/\D/g, "");
  const sorted = [...PAYSTACK_COUNTRIES].sort(
    (a, b) => b.dial.length - a.dial.length
  );
  for (const c of sorted) {
    const dialDigits = c.dial.replace(/\D/g, "");
    if (digits.startsWith(dialDigits)) return c.iso;
  }
  return null;
}

export function nationalFromE164(e164: string, iso?: string): string {
  const digits = e164.replace(/\D/g, "");
  const country = getCountryByIso(iso || isoFromE164(e164) || DEFAULT_COUNTRY_ISO);
  const dialDigits = country.dial.replace(/\D/g, "");
  if (digits.startsWith(dialDigits)) return digits.slice(dialDigits.length);
  return digits;
}
