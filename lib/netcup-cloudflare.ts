// Sites-only fallback bindings are never available on the netcup deployment.
// Production authentication and persistence must be configured explicitly.
import type {env as bindings} from 'cloudflare:workers';
export const env = new Proxy({}, {get(){throw new Error('Cloudflare fallback unavailable on netcup');}}) as typeof bindings;
