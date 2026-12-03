import * as amplitude from '@amplitude/analytics-browser';
import { sessionReplayPlugin } from '@amplitude/plugin-session-replay-browser';

export const API_KEY = 'f8aa3f3025af2c1dd319da17129c5279';
export const DATASET = 'nextbet-20261203-v1';
export type Properties = Record<string, string | number | boolean | string[] | undefined>;
export const eventLog: { name: string; at: string; properties: Properties; delivery: string }[] = [];
let initialized = false;
export function initAnalytics() {
  if (initialized) return;
  initialized = true;
  amplitude.add(sessionReplayPlugin({ sampleRate: 1, privacyConfig: {
    defaultMaskLevel: 'conservative',
    // Only static product copy and synthetic public markets are readable.
    // Account details, notifications and all form inputs keep conservative masking.
    unmaskSelector: ['.logo', '.announcement', '.brand-tagline', '.top-nav', '.side-link', '.sidebar-card', '.sidebar-foot', '.nav-label', '.hero', '.next-up', '.quick-categories', '.section-heading', '.market-card', '.page-title', '.event-hero', '.result-card', '.perks-banner', '.welcome-card', '.footer', '.slip-title', '.slip-tabs', '.empty-slip', '.slip-selection', '.play-safely', '.slip-disclaimer', '.form-heading', '.progress-steps'],
  } }));
  amplitude.init(API_KEY, { serverZone: 'US', autocapture: { pageViews: true, sessions: true, attribution: true, elementInteractions: true, formInteractions: false }, defaultTracking: { sessions: true }, flushIntervalMillis: 1000 });
}
export function identifyCustomer(id: string, properties: Properties = {}) {
  amplitude.setUserId(id);
  const identity = new amplitude.Identify();
  Object.entries(properties).forEach(([key, value]) => { if (value !== undefined) identity.set(key, value); });
  amplitude.identify(identity);
}
export function resetIdentity() { amplitude.reset(); }
export function track(name: string, properties: Properties = {}) {
  const params = new URLSearchParams(location.search);
  const p: Properties = { dataset: DATASET, synthetic: true, environment: 'nextbet_demo', currency: 'AUD', surface: 'web', device_type: window.innerWidth < 768 ? 'Mobile' : 'Desktop', acquisition_source: params.get('utm_source') || 'Direct', data_origin: 'live_demo', ...properties };
  const entry = { name, at: new Date().toISOString(), properties: p, delivery: 'Queued' };
  eventLog.unshift(entry);
  eventLog.splice(40);
  amplitude.track(name, p).promise.then(result => {
    entry.delivery = result.code === 200 ? 'Delivered' : `Delivery ${result.code}: ${result.message}`;
  }).catch(() => { entry.delivery = 'Delivery failed'; });
}
export async function flushAnalytics() { await amplitude.flush().promise; }
