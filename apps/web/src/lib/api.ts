import { createAbiumClient } from '@abium/api-client';
import { site } from './site';

export const api = createAbiumClient(site.apiUrl);
