export function isLocalDevHost(hostname: string): boolean {
  const clean = hostname.trim().toLowerCase();
  return clean === "127.0.0.1" || clean === "localhost";
}

export function isLocalEmulatorAllowed(opts?: {
  isDev?: boolean;
  hostname?: string | null;
}): boolean {
  const hostname =
    opts?.hostname !== undefined
      ? opts.hostname
      : typeof window !== "undefined" && window.location
        ? window.location.hostname
        : null;

  if (hostname !== null) {
    return isLocalDevHost(hostname);
  }
  return Boolean(opts?.isDev);
}

export function parseLocalHostPort(
  raw: string | null | undefined,
  defaultPort: number,
): { host: string; port: number } | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const cleaned = trimmed.replace(/^https?:\/\//i, "").split("/")[0] ?? "";
  if (!cleaned) return null;
  const [host, portStr] = cleaned.split(":");
  if (!host || !isLocalDevHost(host)) return null;
  const port = portStr ? Number(portStr) : defaultPort;
  if (!Number.isInteger(port) || port < 1 || port > 65535) return null;
  return { host: host.toLowerCase(), port };
}

export function parseLocalOrigin(raw: string | null | undefined): string | null {
  if (!raw) return null;
  try {
    const url = new URL(raw.trim());
    if (
      (url.protocol === "http:" || url.protocol === "https:") &&
      isLocalDevHost(url.hostname)
    ) {
      return url.origin;
    }
  } catch {
    // ignore invalid URL
  }
  return null;
}
