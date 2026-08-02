import { describe, expect, it } from 'vitest';
import { ScoreCalculator } from '../src/core/ScoreCalculator';
import { MetricItem } from '../src/core/Types';

describe('ScoreCalculator', () => {
  it('should return 100 score and A+ grade when all metrics pass', () => {
    const metrics: MetricItem[] = [
      { id: '1', label: 'Startup', category: 'startup', value: 1200, unit: 's', formattedValue: '1.2 s', status: 'pass', timestamp: 1 },
      { id: '2', label: 'Home Screen', category: 'screen', value: 320, unit: 'ms', formattedValue: '320 ms', status: 'pass', timestamp: 1 },
      { id: '3', label: 'Average FPS', category: 'fps', value: 59, unit: 'FPS', formattedValue: '59', status: 'pass', timestamp: 1 },
    ];

    const result = ScoreCalculator.calculateScore(metrics);
    expect(result.overallScore).toBe(100);
    expect(result.grade).toBe('A+');
  });

  it('should deduct points for warnings and compute weighted overall score', () => {
    const metrics: MetricItem[] = [
      { id: '1', label: 'Startup', category: 'startup', value: 1200, unit: 's', formattedValue: '1.2 s', status: 'pass', timestamp: 1 },
      { id: '2', label: 'Home Screen', category: 'screen', value: 320, unit: 'ms', formattedValue: '320 ms', status: 'pass', timestamp: 1 },
      { id: '3', label: 'Average FPS', category: 'fps', value: 59, unit: 'FPS', formattedValue: '59', status: 'pass', timestamp: 1 },
      { id: '4', label: 'Login Screen', category: 'screen', value: 18, unit: 'times', formattedValue: 'Rendered 18 times', status: 'warn', timestamp: 1 },
      { id: '5', label: 'Users API', category: 'network', value: 2400, unit: 's', formattedValue: '2.4 s', status: 'warn', timestamp: 1 },
      { id: '6', label: 'Memory', category: 'memory', value: 145, unit: 'MB', formattedValue: '145 MB', status: 'warn', timestamp: 1 },
      { id: '7', label: 'JS Freezes', category: 'freeze', value: 0, unit: 'ms', formattedValue: 'No JS freezes', status: 'pass', timestamp: 1 },
    ];

    const result = ScoreCalculator.calculateScore(metrics);
    expect(result.overallScore).toBeGreaterThanOrEqual(85);
    expect(result.overallScore).toBeLessThan(98);
    expect(['A+', 'A', 'B']).toContain(result.grade);
  });
});
