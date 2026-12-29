import { getStore } from '@netlify/blobs';
import { handle } from '../../rsvps.mjs';

export default (request) => handle(request, {
  store: getStore({ name: 'rsvps', consistency: 'strong' }),
  passcode: process.env.RSVP_PASSCODE,
  site: 'https://dylanandjessica.github.io',
});

export const config = { path: '/rsvps', rateLimit: { windowLimit: 30, windowSize: 60, aggregateBy: ['ip', 'domain'] } };
