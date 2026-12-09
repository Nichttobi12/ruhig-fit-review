import path from 'node:path';
import type {NextConfig} from 'next';
const config:NextConfig={
 output:'standalone',
 outputFileTracingRoot:path.resolve('../..'),
 poweredByHeader:false,
 webpack(config){config.resolve.alias['cloudflare:workers']=path.resolve('lib/netcup-cloudflare.ts');return config;},
 experimental:{cpus:2},
};
export default config;
