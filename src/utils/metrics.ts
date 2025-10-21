/**
 * Metrics Collection
 * 
 * Simple metrics collection for observability
 * For production, integrate with Prometheus or similar
 */

import { logger } from './logger.js';

/**
 * Metric types
 */
export interface Metric {
  name: string;
  value: number;
  timestamp: number;
  labels?: Record<string, string>;
}

/**
 * Metrics collector
 */
class MetricsCollector {
  private metrics: Map<string, number> = new Map();
  private histograms: Map<string, number[]> = new Map();

  /**
   * Increment a counter
   */
  increment(name: string, value = 1, labels?: Record<string, string>): void {
    const key = this.buildKey(name, labels);
    const current = this.metrics.get(key) || 0;
    this.metrics.set(key, current + value);
  }

  /**
   * Set a gauge value
   */
  gauge(name: string, value: number, labels?: Record<string, string>): void {
    const key = this.buildKey(name, labels);
    this.metrics.set(key, value);
  }

  /**
   * Record a histogram value (for duration tracking)
   */
  histogram(name: string, value: number, labels?: Record<string, string>): void {
    const key = this.buildKey(name, labels);
    const values = this.histograms.get(key) || [];
    values.push(value);
    this.histograms.set(key, values);
  }

  /**
   * Get all metrics
   */
  getMetrics(): Metric[] {
    const metrics: Metric[] = [];
    const now = Date.now();

    // Counters and gauges
    for (const [key, value] of this.metrics.entries()) {
      metrics.push({
        name: key,
        value,
        timestamp: now,
      });
    }

    // Histograms (with percentiles)
    for (const [key, values] of this.histograms.entries()) {
      if (values.length > 0) {
        const sorted = values.slice().sort((a, b) => a - b);
        const p50 = sorted[Math.floor(sorted.length * 0.5)];
        const p95 = sorted[Math.floor(sorted.length * 0.95)];
        const p99 = sorted[Math.floor(sorted.length * 0.99)];

        metrics.push(
          { name: `${key}_p50`, value: p50, timestamp: now },
          { name: `${key}_p95`, value: p95, timestamp: now },
          { name: `${key}_p99`, value: p99, timestamp: now }
        );
      }
    }

    return metrics;
  }

  /**
   * Get metrics summary
   */
  getSummary(): Record<string, unknown> {
    const summary: Record<string, unknown> = {};

    for (const [key, value] of this.metrics.entries()) {
      summary[key] = value;
    }

    for (const [key, values] of this.histograms.entries()) {
      if (values.length > 0) {
        const sorted = values.slice().sort((a, b) => a - b);
        summary[key] = {
          count: values.length,
          min: sorted[0],
          max: sorted[sorted.length - 1],
          p50: sorted[Math.floor(sorted.length * 0.5)],
          p95: sorted[Math.floor(sorted.length * 0.95)],
          p99: sorted[Math.floor(sorted.length * 0.99)],
        };
      }
    }

    return summary;
  }

  /**
   * Reset all metrics
   */
  reset(): void {
    this.metrics.clear();
    this.histograms.clear();
  }

  /**
   * Build metric key with labels
   */
  private buildKey(name: string, labels?: Record<string, string>): string {
    if (!labels || Object.keys(labels).length === 0) {
      return name;
    }

    const labelStr = Object.entries(labels)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([k, v]) => `${k}="${v}"`)
      .join(',');

    return `${name}{${labelStr}}`;
  }
}

/**
 * Global metrics collector instance
 */
export const metrics = new MetricsCollector();

/**
 * Log metrics summary
 */
export function logMetricsSummary(): void {
  const summary = metrics.getSummary();
  logger.info({ metrics: summary }, 'Metrics summary');
}

/**
 * Measure execution time of a function
 */
export async function measureAsync<T>(
  name: string,
  fn: () => Promise<T>,
  labels?: Record<string, string>
): Promise<T> {
  const start = Date.now();
  try {
    const result = await fn();
    const duration = Date.now() - start;
    metrics.histogram(name, duration, labels);
    return result;
  } catch (error) {
    const duration = Date.now() - start;
    metrics.histogram(name, duration, { ...labels, error: 'true' });
    throw error;
  }
}
