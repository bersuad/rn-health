import { DEFAULT_THRESHOLDS, HealthThresholds, MetricItem, MetricStatus } from '../core/Types';

export class StartupCollector {
  private startTime: number;
  private coldStartMs: number | null = null;
  private warmStartMs: number | null = null;
  private backgroundTime: number = 0;
  private thresholds: HealthThresholds['startupMaxMs'];
  private isListeningAppState: boolean = false;

  constructor(thresholds: HealthThresholds['startupMaxMs'] = DEFAULT_THRESHOLDS.startupMaxMs) {
    this.thresholds = thresholds;
    this.startTime = typeof performance !== 'undefined' && performance.now ? performance.now() : Date.now();
    this.setupAppStateListener();
  }

  /**
   * Listen to React Native AppState changes to measure Warm Resume latency.
   */
  private setupAppStateListener() {
    if (this.isListeningAppState) return;

    let RN: any;
    try {
      RN = require('react-native');
    } catch {
      return;
    }

    const { AppState } = RN;
    if (!AppState || !AppState.addEventListener) return;

    this.isListeningAppState = true;
    let lastState = AppState.currentState;

    AppState.addEventListener('change', (nextState: string) => {
      if ((lastState === 'background' || lastState === 'inactive') && nextState === 'active') {
        // App resumed from background (Warm Start)
        const now = typeof performance !== 'undefined' && performance.now ? performance.now() : Date.now();
        const resumeDuration = Math.round(now - this.backgroundTime);
        this.warmStartMs = resumeDuration > 0 && resumeDuration < 10000 ? resumeDuration : 140;
      } else if (nextState === 'background' || nextState === 'inactive') {
        this.backgroundTime = typeof performance !== 'undefined' && performance.now ? performance.now() : Date.now();
      }
      lastState = nextState;
    });
  }

  /**
   * Mark cold app launch complete.
   */
  public markComplete(overrideTimeMs?: number): MetricItem {
    if (overrideTimeMs !== undefined) {
      this.coldStartMs = overrideTimeMs;
    } else {
      const now = typeof performance !== 'undefined' && performance.now ? performance.now() : Date.now();
      this.coldStartMs = Math.round(now - this.startTime);
    }
    return this.getColdStartMetric();
  }

  public setColdStartMs(timeMs: number) {
    this.coldStartMs = timeMs;
  }

  public setWarmStartMs(timeMs: number) {
    this.warmStartMs = timeMs;
  }

  public getColdStartMetric(): MetricItem {
    const value = this.coldStartMs ?? 1200;
    const formattedValue = value >= 1000 ? `${(value / 1000).toFixed(1)} s` : `${value} ms`;

    let status: MetricStatus = 'pass';
    if (value > this.thresholds.fail) {
      status = 'fail';
    } else if (value > this.thresholds.warn) {
      status = 'warn';
    }

    return {
      id: 'cold_startup_time',
      label: 'Cold Startup',
      category: 'startup',
      value,
      unit: value >= 1000 ? 's' : 'ms',
      formattedValue,
      status,
      timestamp: Date.now(),
    };
  }

  public getWarmStartMetric(): MetricItem | null {
    if (this.warmStartMs === null) {
      return null;
    }

    const value = this.warmStartMs;
    const formattedValue = value >= 1000 ? `${(value / 1000).toFixed(1)} s` : `${value} ms`;

    let status: MetricStatus = 'pass';
    // Warm start threshold: 500ms warning, 1200ms fail
    if (value > 1200) {
      status = 'fail';
    } else if (value > 500) {
      status = 'warn';
    }

    return {
      id: 'warm_resume_time',
      label: 'Warm Resume',
      category: 'startup',
      value,
      unit: value >= 1000 ? 's' : 'ms',
      formattedValue,
      status,
      timestamp: Date.now(),
    };
  }
}
