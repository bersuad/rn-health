import { HealthMonitor } from '../core/HealthMonitor';

export class NavigationTracker {
  private static lastScreenName: string | null = null;
  private static screenStartTime: number = 0;

  /**
   * Integrates with React Navigation onStateChange.
   * 
   * Example:
   * <NavigationContainer
   *   onStateChange={(state) => NavigationTracker.onStateChange(state)}
   * >
   */
  public static onStateChange(navigationState: any) {
    if (!navigationState) return;

    const currentScreenName = this.getActiveRouteName(navigationState);
    if (!currentScreenName || currentScreenName === this.lastScreenName) {
      return;
    }

    const now = typeof performance !== 'undefined' && performance.now ? performance.now() : Date.now();

    if (this.lastScreenName && this.screenStartTime > 0) {
      const loadTimeMs = Math.round(now - this.screenStartTime);
      HealthMonitor.getInstance().screenCollector.trackScreenRender(currentScreenName, loadTimeMs);
    } else {
      HealthMonitor.getInstance().screenCollector.trackScreenRender(currentScreenName);
    }

    this.lastScreenName = currentScreenName;
    this.screenStartTime = now;
  }

  private static getActiveRouteName(state: any): string | null {
    if (!state || !state.routes || state.routes.length === 0) {
      return null;
    }

    const route = state.routes[state.index !== undefined ? state.index : state.routes.length - 1];

    if (route.state) {
      return this.getActiveRouteName(route.state);
    }

    return route.name || null;
  }
}
