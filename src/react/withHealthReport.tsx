import React, { ComponentType, useEffect, useRef } from 'react';
import { HealthMonitor } from '../core/HealthMonitor';

/**
 * Higher-Order Component (HOC) that automatically tracks render times and re-render counts for screens.
 * 
 * Usage:
 * export default withHealthReport(HomeScreen, 'Home Screen');
 */
export function withHealthReport<P extends object>(
  WrappedComponent: ComponentType<P>,
  screenName?: string
): ComponentType<P> {
  const componentName = screenName || WrappedComponent.displayName || WrappedComponent.name || 'Unknown Screen';

  const WithHealthReportComponent: React.FC<P> = (props) => {
    const monitor = HealthMonitor.getInstance();
    const startTimeRef = useRef<number>(typeof performance !== 'undefined' && performance.now ? performance.now() : Date.now());
    const isMountedRef = useRef<boolean>(false);

    useEffect(() => {
      const mountTime = typeof performance !== 'undefined' && performance.now ? performance.now() : Date.now();
      const duration = Math.round(mountTime - startTimeRef.current);

      monitor.screenCollector.trackScreenRender(componentName, duration);
      isMountedRef.current = true;
    }, []);

    useEffect(() => {
      if (isMountedRef.current) {
        monitor.screenCollector.trackScreenRender(componentName);
      }
    });

    return <WrappedComponent {...props} />;
  };

  WithHealthReportComponent.displayName = `WithHealthReport(${componentName})`;
  return WithHealthReportComponent;
}
