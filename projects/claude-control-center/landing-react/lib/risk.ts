/**
 * The kinds of risk Claude Control Center flags on a permission request (from its README:
 * sudo, recursive delete, remote scripts piped to a shell, secrets paths, force push).
 * These patterns are this page's approximation, used for the demo only.
 */
const RULES: Array<{ flag: string; test: RegExp }> = [
  { flag: 'sudo', test: /(^|[\s;&|])sudo\s/ },
  { flag: 'recursive delete', test: /\brm\s+(-[a-z]*r[a-z]*f|-[a-z]*f[a-z]*r|-r\s+-f|-f\s+-r|--recursive)/i },
  { flag: 'remote script', test: /\b(curl|wget)\b[^|]*\|\s*(sudo\s+)?(ba|z|da)?sh\b/ },
  { flag: 'secrets', test: /(\.env\b|id_rsa|id_ed25519|\.ssh\/|\bsecrets?\b|credentials|\.pem\b)/i },
  { flag: 'force push', test: /\bgit\s+push\b.*(\s-f\b|--force)/ },
];

export function riskFlags(command: string): string[] {
  return RULES.filter((r) => r.test.test(command)).map((r) => r.flag);
}
