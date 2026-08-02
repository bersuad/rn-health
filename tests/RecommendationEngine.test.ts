import { describe, expect, it } from 'vitest';
import { RecommendationEngine } from '../src/core/RecommendationEngine';
import { MetricItem } from '../src/core/Types';

describe('RecommendationEngine', () => {
  it('should generate specific actionable recommendations for warnings', () => {
    const metrics: MetricItem[] = [
      { id: '1', label: 'Login Screen', category: 'screen', value: 18, unit: 'times', formattedValue: 'Rendered 18 times', status: 'warn', renderCount: 18, timestamp: 1 },
      { id: '2', label: 'Users API', category: 'network', value: 2400, unit: 's', formattedValue: '2.4 s', status: 'warn', timestamp: 1 },
      { id: '3', label: 'Memory', category: 'memory', value: 145, unit: 'MB', formattedValue: '145 MB', status: 'warn', timestamp: 1 },
    ];

    const recommendations = RecommendationEngine.generateRecommendations(metrics);

    expect(recommendations.length).toBe(3);
    expect(recommendations[0].title).toContain('Excessive Re-renders');
    expect(recommendations[0].suggestion).toContain('React.memo');

    expect(recommendations[1].title).toContain('Slow Network Response');
    expect(recommendations[1].suggestion).toContain('React Query');

    expect(recommendations[2].title).toContain('High Memory Footprint');
    expect(recommendations[2].suggestion).toContain('uncleaned subscriptions');
  });

  it('should return empty recommendations if all metrics pass', () => {
    const metrics: MetricItem[] = [
      { id: '1', label: 'Startup', category: 'startup', value: 1200, unit: 's', formattedValue: '1.2 s', status: 'pass', timestamp: 1 },
    ];

    const recommendations = RecommendationEngine.generateRecommendations(metrics);
    expect(recommendations.length).toBe(0);
  });
});
