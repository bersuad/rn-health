import { DEFAULT_THRESHOLDS, HealthThresholds, MetricItem, MetricStatus } from '../core/Types';

export class FpsCollector {
  private fpsSamples: number[] = [];
  private longestFreezeMs: number = 0;
  private freezeCount: number = 0;
  private isMonitoring: boolean = false;
  private lastFrameTime: number = 0;
  private animationFrameId: number | null = null;
  private fpsThresholds: HealthThresholds['fpsMin'];
  private freezeThresholds: HealthThresholds['freezeMaxMs'];

  constructor(
    fpsThresholds: HealthThresholds['fpsMin'] = DEFAULT_THRESHOLDS.fpsMin,
    freezeThresholds: HealthThresholds['freezeMaxMs'] = DEFAULT_THRESHOLDS.freezeMaxMs
  ) {
    this.fpsThresholds = fpsThresholds;
    this.freezeThresholds = freezeThresholds;
  }

  public start() {
    if (this.isMonitoring) return;
    this.isMonitoring = true;
    this.lastFrameTime = typeof performance !== 'undefined' && performance.now ? performance.now() : Date.now();

    const requestFrame = typeof requestAnimationFrame !== 'undefined' ? requestAnimationFrame : null;

    if (!requestFrame) {
      // Node or non-browser fallback
      return;
    }

    let frameCount = 0;
    let lastSecond = this.lastFrameTime;

    const tick = () => {
      if (!this.isMonitoring) return;
      const now = typeof performance !== 'undefined' && performance.now ? performance.now() : Date.now();
      const delta = now - this.lastFrameTime;

      // Check for JS thread freeze (>100ms delay between frames)
      if (delta > this.freezeThresholds.warn) {
        this.freezeCount++;
        if (delta > this.longestFreezeMs) {
          this.longestFreezeMs = Math.round(delta);
        }
      }

      this.lastFrameTime = now;
      frameCount++;

      if (now - lastSecond >= 1000) {
        const fps = Math.min(60, Math.round((frameCount * 1000) / (now - lastSecond)));
        this.fpsSamples.push(fps);
        frameCount = 0;
        lastSecond = now;
      }

      this.animationFrameId = requestFrame(tick);
    };

    this.animationFrameId = requestFrame(tick);
  }

  public stop() {
    this.isMonitoring = false;
    if (this.animationFrameId !== null && typeof cancelAnimationFrame !== 'undefined') {
      cancelAnimationFrame(this.animationFrameId);
      this.animationFrameId = null;
    }
  }

  /**
   * Manually record FPS sample or freeze metrics (useful for testing or non-rAF envs).
   */
  public recordFps(fps: number) {
    this.fpsSamples.push(fps);
  }

  public recordFreeze(durationMs: number) {
    this.freezeCount++;
    if (durationMs > this.longestFreezeMs) {
      this.longestFreezeMs = durationMs;
    }
  }

  public getCurrentFps(): number {
    return this.fpsSamples.length > 0 ? this.fpsSamples[this.fpsSamples.length - 1] : 60;
  }

  public getAverageFps(): number {
    return this.fpsSamples.length > 0
      ? Math.round(this.fpsSamples.reduce((a, b) => a + b, 0) / this.fpsSamples.length)
      : 58;
  }

  public getFpsMetric(): MetricItem {
    const avgFps = this.getAverageFps();
    const currentFps = this.getCurrentFps();

    let status: MetricStatus = 'pass';
    if (avgFps < this.fpsThresholds.fail) {
      status = 'fail';
    } else if (avgFps < this.fpsThresholds.warn) {
      status = 'warn';
    }

    return {
      id: 'avg_fps',
      label: 'FPS',
      category: 'fps',
      value: avgFps,
      unit: 'FPS',
      formattedValue: `Current: ${currentFps}, Average: ${avgFps}`,
      status,
      timestamp: Date.now(),
    };
  }

  public getFreezeMetric(): MetricItem {
    const hasFreezes = this.longestFreezeMs > this.freezeThresholds.warn || this.freezeCount > 0;
    
    let status: MetricStatus = 'pass';
    let formattedValue = 'No JS freezes';
    
    if (this.longestFreezeMs > this.freezeThresholds.fail) {
      status = 'fail';
      formattedValue = `${(this.longestFreezeMs / 1000).toFixed(1)} s freeze`;
    } else if (hasFreezes) {
      status = 'warn';
      formattedValue = `${this.longestFreezeMs} ms freeze`;
    }

    return {
      id: 'js_freezes',
      label: 'JS Freezes',
      category: 'freeze',
      value: this.longestFreezeMs,
      unit: 'ms',
      formattedValue,
      status,
      timestamp: Date.now(),
    };
  }
}
