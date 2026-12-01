import { useEffect, useState } from 'react';
import type { TimeInterval } from './useMonitoring';
import { fetchAccount, fetchSite, type AccountResponse, type SiteId, type SiteResponse } from '../services/monitoringApi';

const REFRESH_MS = 60_000; // the backend caches answers for 60 seconds, so faster polling gains nothing

/** The Monitoring section is desktop-only, so phones never call the backend. */
const isDesktop = () => typeof window !== 'undefined' && window.matchMedia('(min-width: 1024px)').matches;

/** Live data for one website. Null while loading, when the site is not configured, or when the call fails. */
export function useSiteData(site: SiteId, interval: TimeInterval): SiteResponse | null {
  const [data, setData] = useState<SiteResponse | null>(null);

  useEffect(() => {
    if (!isDesktop()) return;
    const controller = new AbortController();
    let active = true;
    const load = () => {
      fetchSite(site, interval, controller.signal).then((d) => {
        if (active) setData(d);
      });
    };
    load();
    const timer = window.setInterval(load, REFRESH_MS);
    return () => {
      active = false;
      controller.abort();
      window.clearInterval(timer);
    };
  }, [site, interval]);

  return data;
}

/** Certificate and budget. Changes slowly, so it is fetched once per page load. */
export function useAccountData(): AccountResponse | null {
  const [data, setData] = useState<AccountResponse | null>(null);

  useEffect(() => {
    if (!isDesktop()) return;
    const controller = new AbortController();
    let active = true;
    fetchAccount(controller.signal).then((d) => {
      if (active) setData(d);
    });
    return () => {
      active = false;
      controller.abort();
    };
  }, []);

  return data;
}
