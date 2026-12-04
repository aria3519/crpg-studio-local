import { defineCloudflareConfig } from '@opennextjs/cloudflare';

// The Cloudflare Workers build of the beta (T46): `npm run cf:deploy`. Defaults: no incremental cache (every page is dynamic).
export default defineCloudflareConfig();
