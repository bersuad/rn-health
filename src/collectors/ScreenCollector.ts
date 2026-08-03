import { DEFAULT_THRESHOLDS, HealthThresholds, MetricItem, MetricStatus, NavigationTrailItem } from '../core/Types';

export interface ScreenData {
  name: string;
  coldLoadTimeMs: number;
  warmLoadTimeMs?: number;
  renderCount: number;
  visitCount: number;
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
   * Tracks a screen render event. Differentiates between Cold initial mount and Warm re-visitation.
   */
  public trackScreenRender(screenName: string, loadTimeMs?: number): MetricItem {
    const existing = this.screens.get(screenName);
    const isCold = !existing;

    let coldTime = existing?.coldLoadTimeMs || (loadTimeMs || 0);
    let warmTime = existing?.warmLoadTimeMs;

    if (!isCold && loadTimeMs !== undefined) {
      warmTime = loadTimeMs;
    }

    const screenData: ScreenData = {
      name: screenName,
      coldLoadTimeMs: coldTime,
      warmLoadTimeMs: warmTime,
      renderCount: (existing?.renderCount || 0) + 1,
      visitCount: (existing?.visitCount || 0) + 1,
      lastUpdated: Date.now(),
    };

    this.screens.set(screenName, screenData);
    this.recordNavigation(screenName, loadTimeMs, isCold);
    return this.createMetricItem(screenData);
  }

  /**
   * Directly record a screen metric for testing or manual logging.
   */
  public recordScreen(screenName: string, loadTimeMs: number, renderCount: number = 1, isWarm: boolean = false): MetricItem {
    const existing = this.screens.get(screenName);
    const screenData: ScreenData = {
      name: screenName,
      coldLoadTimeMs: isWarm ? (existing?.coldLoadTimeMs || loadTimeMs * 2) : loadTimeMs,
      warmLoadTimeMs: isWarm ? loadTimeMs : existing?.warmLoadTimeMs,
      renderCount,
      visitCount: (existing?.visitCount || 0) + 1,
      lastUpdated: Date.now(),
    };
    this.screens.set(screenName, screenData);
    this.recordNavigation(screenName, loadTimeMs, !isWarm);
    return this.createMetricItem(screenData);
  }

  public recordNavigation(screenName: string, loadTimeMs?: number, isCold: boolean = true) {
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
      isColdStart: isCold,
      isWarmStart: !isCold,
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
      const primaryTime = screen.coldLoadTimeMs;
      const warmStr = screen.warmLoadTimeMs ? ` (Warm: ${Math.round(screen.warmLoadTimeMs)} ms)` : '';
      const coldStr = primaryTime >= 1000 ? `${(primaryTime / 1000).toFixed(1)} s` : `${Math.round(primaryTime)} ms`;
      
      formattedValue = `${coldStr}${warmStr}`;
      value = primaryTime;

      if (primaryTime > this.screenThresholds.fail) {
        status = 'fail';
      } else if (primaryTime > this.screenThresholds.warn) {
        status = 'warn';
      }
    }

    return {
      id: `screen_${screen.name.toLowerCase().replace(/\s+/g, '_')}`,
      label: screen.name,
      category: 'screen',
      value,
      unit: isRenderCountIssue ? 'times' : 'ms',
      formattedValue,
      status,
      renderCount: screen.renderCount,
      timestamp: screen.lastUpdated,
    };
  }
}
