import { useEffect, useRef } from 'react';
import { HealthMonitor } from '../core/HealthMonitor';

export interface UseScreenTrackingOptions {
  /** Override default screen name */
  screenName?: string;
  /** Track re-render count automatically (default: true) */
  trackReRenders?: boolean;
}

/**
 * React hook to automatically measure screen render times and count re-renders.
 */
export function useHealthReport(screenName: string, options: UseScreenTrackingOptions = {}) {
  const { trackReRenders = true } = options;
  const monitor = HealthMonitor.getInstance();
  const startTimeRef = useRef<number>(typeof performance !== 'undefined' && performance.now ? performance.now() : Date.now());
  const isMountedRef = useRef<boolean>(false);

  useEffect(() => {
    const mountTime = typeof performance !== 'undefined' && performance.now ? performance.now() : Date.now();
    const duration = Math.round(mountTime - startTimeRef.current);

    monitor.screenCollector.trackScreenRender(screenName, duration);
    isMountedRef.current = true;
  }, [screenName]);

  // Track re-renders if component updates after mount
  useEffect(() => {
    if (isMountedRef.current && trackReRenders) {
      monitor.screenCollector.trackScreenRender(screenName);
    }
  });

  return {
    getReport: () => monitor.generateReportData(),
    printReport: () => monitor.printReport(),
  };
}
