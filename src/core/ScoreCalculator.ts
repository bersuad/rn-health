import { HealthScoreBreakdown, MetricCategory, MetricItem } from './Types';

const CATEGORY_WEIGHTS: Record<MetricCategory, number> = {
  startup: 0.18,
  fps: 0.18,
  freeze: 0.18,
  screen: 0.15,
  network: 0.15,
  memory: 0.10,
  battery: 0.03,
  cpu: 0.03,
};

export class ScoreCalculator {
  /**
   * Calculates the overall health score (0-100), category scores, and letter grade.
   */
  public static calculateScore(metrics: MetricItem[]): HealthScoreBreakdown {
    if (metrics.length === 0) {
      return {
        overallScore: 100,
        grade: 'A+',
        categoryScores: {
          startup: 100,
          fps: 100,
          freeze: 100,
          screen: 100,
          network: 100,
          memory: 100,
          battery: 100,
          cpu: 100,
        },
      };
    }

    // Group metrics by category
    const groupedMetrics: Partial<Record<MetricCategory, MetricItem[]>> = {};
    for (const metric of metrics) {
      if (!groupedMetrics[metric.category]) {
        groupedMetrics[metric.category] = [];
      }
      groupedMetrics[metric.category]!.push(metric);
    }

    const categoryScores: Record<MetricCategory, number> = {
      startup: 100,
      fps: 100,
      freeze: 100,
      screen: 100,
      network: 100,
      memory: 100,
      battery: 100,
      cpu: 100,
    };

    // Calculate score for each category present
    for (const categoryKey of Object.keys(CATEGORY_WEIGHTS) as MetricCategory[]) {
      const catMetrics = groupedMetrics[categoryKey];
      if (!catMetrics || catMetrics.length === 0) {
        categoryScores[categoryKey] = 100;
        continue;
      }

      let categoryTotalScore = 0;
      for (const m of catMetrics) {
        if (m.status === 'pass') {
          categoryTotalScore += 100;
        } else if (m.status === 'warn') {
          categoryTotalScore += 65;
        } else if (m.status === 'fail') {
          categoryTotalScore += 30;
        }
      }

      categoryScores[categoryKey] = Math.round(categoryTotalScore / catMetrics.length);
    }

    // Calculate weighted overall score
    let weightedSum = 0;
    let totalWeight = 0;

    for (const [cat, weight] of Object.entries(CATEGORY_WEIGHTS) as [MetricCategory, number][]) {
      // Only include weight if we have metrics for this category or use full weight
      weightedSum += categoryScores[cat] * weight;
      totalWeight += weight;
    }

    const overallScore = Math.min(100, Math.max(0, Math.round(weightedSum / totalWeight)));

    return {
      overallScore,
      grade: this.getGrade(overallScore),
      categoryScores,
    };
  }

  private static getGrade(score: number): 'A+' | 'A' | 'B' | 'C' | 'D' | 'F' {
    if (score >= 95) return 'A+';
    if (score >= 90) return 'A';
    if (score >= 80) return 'B';
    if (score >= 70) return 'C';
    if (score >= 60) return 'D';
    return 'F';
  }
}
