import { networkInterfaces } from 'node:os';
/** Tailscale assigns addresses from the CGNAT range 100.64.0.0/10. */
function isTailscaleAddress(ip) {
    const octets = ip.split('.').map(Number);
    return octets[0] === 100 && (octets[1] ?? 0) >= 64 && (octets[1] ?? 0) <= 127;
}
/**
 * Addresses to bind the HTTP server to.
 *
 * Default: loopback plus the Tailscale interface address if one is up.
 * This keeps the dashboard reachable from this machine and from devices on
 * the user's private tailnet, without listening on LAN or public interfaces.
 *
 * HOST env var overrides the list entirely (single address).
 */
export function getBindAddresses() {
    const override = process.env.HOST;
    if (override) {
        if (override === '0.0.0.0' || override === '::') {
            console.warn('[net] WARNING: HOST=%s listens on ALL interfaces. The dashboard has no ' +
                'authentication — only do this on a trusted network.', override);
        }
        return { addresses: [override], tailscaleIp: null };
    }
    const addresses = ['127.0.0.1'];
    let tailscaleIp = null;
    for (const [name, infos] of Object.entries(networkInterfaces())) {
        for (const info of infos ?? []) {
            if (info.family !== 'IPv4' || info.internal)
                continue;
            if (name.startsWith('tailscale') || isTailscaleAddress(info.address)) {
                tailscaleIp = info.address;
                addresses.push(info.address);
            }
        }
    }
    return { addresses, tailscaleIp };
}
//# sourceMappingURL=net.js.map