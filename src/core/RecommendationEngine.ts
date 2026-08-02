import { MetricItem, Recommendation } from './Types';

export class RecommendationEngine {
  /**
   * Generates actionable recommendations based on metric warnings and failures.
   */
  public static generateRecommendations(metrics: MetricItem[]): Recommendation[] {
    const recommendations: Recommendation[] = [];

    for (const metric of metrics) {
      if (metric.status === 'pass') {
        continue; // Skip passing metrics
      }

      const rec = this.createRecommendation(metric);
      if (rec) {
        recommendations.push(rec);
      }
    }

    return recommendations;
  }

  private static createRecommendation(metric: MetricItem): Recommendation | null {
    const severity = metric.status === 'fail' ? 'critical' : 'warning';
    const id = `rec_${metric.id}_${metric.timestamp}`;

    switch (metric.category) {
      case 'screen': {
        if (metric.renderCount && metric.renderCount > 10) {
          return {
            id,
            metricId: metric.id,
            category: 'screen',
            severity,
            title: `Excessive Re-renders: ${metric.label}`,
            suggestion: `${metric.label} re-rendered ${metric.renderCount} times. Consider memoizing props with React.memo(), using useCallback for handler functions, or selecting specific state slices with Zustand/Redux selectors.`,
            codeSnippet: `export const ${this.cleanName(metric.label)} = React.memo(BaseComponent);`,
          };
        }
        return {
          id,
          metricId: metric.id,
          category: 'screen',
          severity,
          title: `Slow Screen Mount: ${metric.label}`,
          suggestion: `${metric.label} took ${metric.formattedValue} to load. Defer non-critical UI components or data fetching until after screen transition finishes using InteractionManager.runAfterInteractions().`,
          codeSnippet: `useEffect(() => {\n  const task = InteractionManager.runAfterInteractions(() => {\n    loadScreenData();\n  });\n  return () => task.cancel();\n}, []);`,
        };
      }

      case 'network': {
        return {
          id,
          metricId: metric.id,
          category: 'network',
          severity,
          title: `Slow Network Response: ${metric.label}`,
          suggestion: `Network call ${metric.label} took ${metric.formattedValue}. Consider prefetching on touch start, implementing response caching (React Query / SWR), or enabling response GZIP/Brotli compression.`,
          codeSnippet: `const { data } = useQuery(['${this.cleanName(metric.label)}'], fetcher, { staleTime: 5000 });`,
        };
      }

      case 'fps': {
        return {
          id,
          metricId: metric.id,
          category: 'fps',
          severity,
          title: `Frame Drops Detected (${metric.formattedValue})`,
          suggestion: `Average frame rate dropped to ${metric.formattedValue}. Ensure smooth UI animations by using Native Driver (useNativeDriver: true) or React Native Reanimated worklets. Avoid heavy JS calculations on the UI thread.`,
          codeSnippet: `Animated.timing(fadeAnim, {\n  toValue: 1,\n  duration: 300,\n  useNativeDriver: true,\n}).start();`,
        };
      }

      case 'freeze': {
        return {
          id,
          metricId: metric.id,
          category: 'freeze',
          severity,
          title: `JS Event Loop Freeze (${metric.formattedValue})`,
          suggestion: `JS thread was blocked for ${metric.formattedValue}. Large JSON parses, heavy list mapping, or synchronous state updates freeze the app UI. Split long tasks into async micro-tasks using setTimeout or requestAnimationFrame.`,
          codeSnippet: `// Chunk heavy operations across animation frames\nrequestAnimationFrame(() => processNextChunk());`,
        };
      }

      case 'memory': {
        return {
          id,
          metricId: metric.id,
          category: 'memory',
          severity,
          title: `High Memory Footprint (${metric.formattedValue})`,
          suggestion: `Heap memory reached ${metric.formattedValue}. Audit for uncleaned subscriptions, event listeners, intervals, or large unresized images loaded directly into memory without fast-image caching.`,
          codeSnippet: `useEffect(() => {\n  const sub = eventEmitter.addListener('update', handler);\n  return () => sub.remove(); // Cleanup listener\n}, []);`,
        };
      }

      case 'startup': {
        return {
          id,
          metricId: metric.id,
          category: 'startup',
          severity,
          title: `App Startup Delay (${metric.formattedValue})`,
          suggestion: `App initial startup time was ${metric.formattedValue}. Enable Hermes JS Engine, configure RAM bundles / inlineRequires in metro.config.js, and defer non-essential initializations to background tasks.`,
          codeSnippet: `// metro.config.js\nmodule.exports = {\n  transformer: {\n    getTransformOptions: async () => ({\n      transform: { inlineRequires: true },\n    }),\n  },\n};`,
        };
      }

      default:
        return null;
    }
  }

  private static cleanName(label: string): string {
    return label.replace(/[^a-zA-Z0-9]/g, '');
  }
}
