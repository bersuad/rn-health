import { DEFAULT_THRESHOLDS, HealthThresholds, MetricItem, MetricStatus, NavigationTrailItem } from '../core/Types';

export interface ScreenData {
  name: string;
  loadTimeMs: number;
  renderCount: number;
  lastUpdated: number;
}

export class ScreenCollector {
  private screens: Map<string, ScreenData> = new Map();
  private navigationTrail: NavigationTrailItem[] = [];
  private screenThresholds: HealthThresholds['screenLoadMaxMs'];
  private renderThresholds: HealthThresholds['screenRenderMaxCount'];

  constructor(
    screenThresholds: HealthThresholds['screenLoadMaxMs'] = DEFAULT_THRESHOLDS.screenLoadMaxMs,
    renderThresholds: HealthThresholds['screenRenderMaxCount'] = DEFAULT_THRESHOLDS.screenRenderMaxCount
  ) {
    this.screenThresholds = screenThresholds;
    this.renderThresholds = renderThresholds;
  }

  /**
   * Tracks a screen render event. Increment render count and update load duration.
   */
  public trackScreenRender(screenName: string, loadTimeMs?: number): MetricItem {
    const existing = this.screens.get(screenName);
    const newRenderCount = (existing?.renderCount || 0) + 1;
    const duration = loadTimeMs !== undefined ? loadTimeMs : (existing?.loadTimeMs || 0);

    const screenData: ScreenData = {
      name: screenName,
      loadTimeMs: duration,
      renderCount: newRenderCount,
      lastUpdated: Date.now(),
    };

    this.screens.set(screenName, screenData);
    this.recordNavigation(screenName, duration);
    return this.createMetricItem(screenData);
  }

  /**
   * Directly record a screen metric for testing or manual logging.
   */
  public recordScreen(screenName: string, loadTimeMs: number, renderCount: number = 1): MetricItem {
    const screenData: ScreenData = {
      name: screenName,
      loadTimeMs,
      renderCount,
      lastUpdated: Date.now(),
    };
    this.screens.set(screenName, screenData);
    this.recordNavigation(screenName, loadTimeMs);
    return this.createMetricItem(screenData);
  }

  public recordNavigation(screenName: string, loadTimeMs?: number) {
    const now = Date.now();
    
    // Update time spent on previous screen in trail if exists
    if (this.navigationTrail.length > 0) {
      const prev = this.navigationTrail[this.navigationTrail.length - 1];
      if (prev.screenName === screenName) {
        // Same screen re-render / refresh, don't duplicate sequence item
        return;
      }
      prev.timeSpentMs = now - prev.timestamp;
    }

    this.navigationTrail.push({
      id: `nav_${now}_${this.navigationTrail.length + 1}`,
      screenName,
      timestamp: now,
      loadTimeMs,
    });
  }

  public getNavigationTrail(): NavigationTrailItem[] {
    return [...this.navigationTrail];
  }

  public getMetrics(): MetricItem[] {
    const items: MetricItem[] = [];
    for (const screenData of this.screens.values()) {
      items.push(this.createMetricItem(screenData));
    }
    return items;
  }

  private createMetricItem(screen: ScreenData): MetricItem {
    // If render count is excessive, format as "Rendered X times", else load time format e.g. "320 ms"
    const isRenderCountIssue = screen.renderCount >= this.renderThresholds.warn;
    
    let formattedValue: string;
    let status: MetricStatus = 'pass';
    let value: number;

    if (isRenderCountIssue) {
      formattedValue = `Rendered ${screen.renderCount} times`;
      value = screen.renderCount;
      if (screen.renderCount > this.renderThresholds.fail) {
        status = 'fail';
      } else {
        status = 'warn';
      }
    } else {
      formattedValue = screen.loadTimeMs >= 1000 ? `${(screen.loadTimeMs / 1000).toFixed(1)} s` : `${Math.round(screen.loadTimeMs)} ms`;
      value = screen.loadTimeMs;

      if (screen.loadTimeMs > this.screenThresholds.fail) {
        status = 'fail';
      } else if (screen.loadTimeMs > this.screenThresholds.warn) {
        status = 'warn';
      }
    }

    return {
      id: `screen_${screen.name.toLowerCase().replace(/\s+/g, '_')}`,
      label: screen.name,
      category: 'screen',
      value,
      unit: isRenderCountIssue ? 'times' : (screen.loadTimeMs >= 1000 ? 's' : 'ms'),
      formattedValue,
      status,
      renderCount: screen.renderCount,
      timestamp: screen.lastUpdated,
    };
  }
}
