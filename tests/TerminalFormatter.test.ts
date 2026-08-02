import { describe, expect, it } from 'vitest';
import { TerminalFormatter } from '../src/formatters/TerminalFormatter';
import { HealthReportData } from '../src/core/Types';

describe('TerminalFormatter', () => {
  it('should format report matching user example output structure', () => {
    const data: HealthReportData = {
      appName: 'Demo App',
      generatedAt: '2026-08-02',
      timestamp: 12345,
      score: {
        overallScore: 92,
        grade: 'A',
        categoryScores: { startup: 100, fps: 100, freeze: 100, screen: 85, network: 80, memory: 80 },
      },
      metrics: [
        { id: '1', label: 'Startup', category: 'startup', value: 1200, unit: 's', formattedValue: '1.2 s', status: 'pass', timestamp: 1 },
        { id: '2', label: 'Home Screen', category: 'screen', value: 320, unit: 'ms', formattedValue: '320 ms', status: 'pass', timestamp: 1 },
        { id: '3', label: 'Average FPS', category: 'fps', value: 59, unit: 'FPS', formattedValue: '59', status: 'pass', timestamp: 1 },
        { id: '4', label: 'Login Screen', category: 'screen', value: 18, unit: 'times', formattedValue: 'Rendered 18 times', status: 'warn', renderCount: 18, timestamp: 1 },
        { id: '5', label: 'Users API', category: 'network', value: 2400, unit: 's', formattedValue: '2.4 s', status: 'warn', timestamp: 1 },
        { id: '6', label: 'Memory', category: 'memory', value: 145, unit: 'MB', formattedValue: '145 MB', status: 'warn', timestamp: 1 },
        { id: '7', label: 'JS Freezes', category: 'freeze', value: 0, unit: 'ms', formattedValue: 'No JS freezes', status: 'pass', timestamp: 1 },
      ],
      recommendations: [
        {
          id: 'rec_1',
          metricId: '4',
          category: 'screen',
          severity: 'warning',
          title: 'Excessive Re-renders: Login Screen',
          suggestion: 'Screen re-rendered 18 times. Wrap component with React.memo().',
        },
      ],
      summary: { totalMetrics: 7, passCount: 4, warnCount: 3, failCount: 0 },
    };

    const output = TerminalFormatter.format(data, { useColors: false });

    expect(output).toContain('APP HEALTH REPORT');
    expect(output).toContain('Health Score');
    expect(output).toContain('92/100');
    expect(output).toContain('✓ Startup\n1.2 s');
    expect(output).toContain('✓ Home Screen\n320 ms');
    expect(output).toContain('✓ Average FPS\n59');
    expect(output).toContain('⚠ Login Screen\nRendered 18 times');
    expect(output).toContain('⚠ Users API\n2.4 s');
    expect(output).toContain('⚠ Memory\n145 MB');
    expect(output).toContain('✓ JS Freezes\nNo JS freezes');
    expect(output).toContain('ACTIONABLE RECOMMENDATIONS');
  });
});
