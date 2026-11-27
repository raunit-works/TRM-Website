export const OWNER_QR_DATA_URL_PREFIX = "data:image/svg+xml;base64,";

export const OWNER_QR_LIMITS = {
  encodedInput: 4 * 1024 * 1024,
  decodedSvg: 1024 * 1024,
  canonicalOutput: Math.ceil((1024 * 1024 * 4) / 3) + 64,
} as const;

export class InvalidOwnerQrError extends Error {
  constructor() {
    super("invalid_authenticator_response");
    this.name = "InvalidOwnerQrError";
  }
}

function stripBoundaryControls(value: string): string {
  return value.replace(/^[\u0000-\u0020\u007F\uFEFF]+|[\u0000-\u0020\u007F\uFEFF]+$/g, "");
}

function stripSvgPreamble(value: string): string {
  let svg = stripBoundaryControls(value);
  const declaration = /^<\?xml\s+[^>]*\?>/i.exec(svg);
  if (declaration) svg = stripBoundaryControls(svg.slice(declaration[0].length));

  for (let commentCount = 0; commentCount < 8; commentCount += 1) {
    svg = stripBoundaryControls(svg);
    if (!svg.startsWith("<!--")) break;
    const end = svg.indexOf("-->");
    if (end < 0) throw new InvalidOwnerQrError();
    svg = stripBoundaryControls(svg.slice(end + 3));
  }
  return svg;
}

function decodeBase64Svg(payload: string): string {
  const compact = payload.replace(/[\u0000-\u0020\u007F]+/g, "");
  if (compact.length > OWNER_QR_LIMITS.encodedInput) throw new InvalidOwnerQrError();
  const padded =
    compact.length % 4 === 0
      ? compact
      : `${compact}${"=".repeat(4 - (compact.length % 4))}`;
  if (!/^[A-Za-z0-9+/]*={0,2}$/.test(padded)) throw new InvalidOwnerQrError();

  const bytes = Buffer.from(padded, "base64");
  if (bytes.toString("base64").replace(/=+$/, "") !== padded.replace(/=+$/, "")) {
    throw new InvalidOwnerQrError();
  }
  return bytes.toString("utf8");
}

function decodeDataUrlSvg(value: string): string {
  const match = /^data:image\/svg\+xml((?:;[^;,]+)*),([\s\S]*)$/i.exec(value);
  if (!match) throw new InvalidOwnerQrError();

  const allowedParams = new Set(["base64", "utf8", "utf-8", "charset=utf-8"]);
  const params = match[1]
    .split(";")
    .filter(Boolean)
    .map((param) => param.toLowerCase());
  if (params.some((param) => !allowedParams.has(param))) throw new InvalidOwnerQrError();
  if (params.includes("base64")) return decodeBase64Svg(match[2]);
  if (/%[0-9a-f]{2}/i.test(match[2])) {
    try {
      return decodeURIComponent(match[2]);
    } catch {
      throw new InvalidOwnerQrError();
    }
  }
  return match[2];
}

function validateSvg(value: string): string {
  const svg = stripSvgPreamble(value);
  if (!svg || svg.length > OWNER_QR_LIMITS.decodedSvg) throw new InvalidOwnerQrError();
  if (!/^<svg(?:\s|>)/i.test(svg) || !/<\/svg>$/i.test(svg)) {
    throw new InvalidOwnerQrError();
  }

  const lower = svg.toLowerCase();
  if (
    /<!doctype|<!entity|<!\[cdata\[|<script|<foreignobject|<iframe|<image\b|<use\b|<animate|<set\b|<style|<link|<meta|<object|<embed|<audio|<video/i.test(
      lower,
    ) ||
    /&[a-z][a-z0-9]*;|&#/i.test(svg) ||
    /\bon[a-z]+\s*=/i.test(lower) ||
    /href\s*=|xlink:href|url\s*\(|javascript:|data:text\/html|otpauth:\/\//i.test(lower)
  ) {
    throw new InvalidOwnerQrError();
  }

  return svg;
}

export function normalizeOwnerQrDataUrl(value: unknown): string {
  if (typeof value !== "string") throw new InvalidOwnerQrError();

  const trimmed = stripBoundaryControls(value);
  if (!trimmed || trimmed.length > OWNER_QR_LIMITS.encodedInput) throw new InvalidOwnerQrError();

  const svg = validateSvg(/^data:/i.test(trimmed) ? decodeDataUrlSvg(trimmed) : trimmed);
  const canonical = `${OWNER_QR_DATA_URL_PREFIX}${Buffer.from(svg, "utf8").toString("base64")}`;
  if (canonical.length > OWNER_QR_LIMITS.canonicalOutput) throw new InvalidOwnerQrError();
  return canonical;
}
