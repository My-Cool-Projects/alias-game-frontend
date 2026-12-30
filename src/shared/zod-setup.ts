import { z } from 'zod';

// Zod compiles schemas with `new Function` where it may. The Content-Security-Policy of the site
// forbids that, and even the attempt is reported as a violation.
z.config({ jitless: true });
