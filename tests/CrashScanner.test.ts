import { describe, expect, it } from 'vitest';
import { CrashScanner } from '../src/diagnostics/CrashScanner';
import { DEFAULT_THRESHOLDS, MetricItem } from '../src/core/Types';

describe('CrashScanner', () => {
  it('should identify infinite re-render loop as critical crash risk', () => {
    const scanner = new CrashScanner();
    const metrics: MetricItem[] = [
      {
        id: 'screen_login',
        label: 'Login Screen',
        category: 'screen',
        value: 28,
        unit: 'times',
        formattedValue: 'Rendered 28 times',
        status: 'fail',
        renderCount: 28,
        timestamp: Date.now(),
      },
    ];

    const report = scanner.scanRisks(metrics, DEFAULT_THRESHOLDS);

    expect(report.totalRisksDetected).toBeGreaterThanOrEqual(1);
    expect(report.criticalCount).toBeGreaterThanOrEqual(1);
    expect(report.riskLevel).toBe('CRITICAL');
    expect(report.risks[0].category).toBe('re_render_loop');
    expect(report.risks[0].suggestedFix).toContain('React.memo');
  });

  it('should identify caught JS exceptions from ErrorBoundary', () => {
    const scanner = new CrashScanner();
    scanner.recordCrash('Profile Screen', new TypeError("Cannot read properties of undefined (reading 'name')"));

    const report = scanner.scanRisks([], DEFAULT_THRESHOLDS);

    expect(report.crashesCaught.length).toBe(1);
    expect(report.crashesCaught[0].errorName).toBe('TypeError');
    expect(report.risks.some((r) => r.category === 'uncaught_exception')).toBe(true);
  });
});
