/**
 * Health Check
 * 
 * System health monitoring utilities
 */

import type { IndexBuilder } from '../index/index.js';
import type { HybridSearchEngine } from '../search/search.js';
import { getDatabaseStats } from '../index/schema.js';
import { logger } from './logger.js';

/**
 * Health status
 */
export type HealthStatus = 'healthy' | 'degraded' | 'unhealthy';

/**
 * Health check result
 */
export interface HealthCheckResult {
  status: HealthStatus;
  timestamp: string;
  uptime: number;
  components: {
    index: ComponentHealth;
    search: ComponentHealth;
    cache: ComponentHealth;
  };
  stats?: {
    totalItems?: number;
    indexSize?: number;
    cacheSize?: number;
  };
}

/**
 * Component health status
 */
export interface ComponentHealth {
  status: HealthStatus;
  message?: string;
  lastCheck?: string;
}

/**
 * Health checker class
 */
export class HealthChecker {
  private startTime: number;
  private indexBuilder: IndexBuilder;
  private searchEngine: HybridSearchEngine;

  constructor(indexBuilder: IndexBuilder, searchEngine: HybridSearchEngine) {
    this.startTime = Date.now();
    this.indexBuilder = indexBuilder;
    this.searchEngine = searchEngine;
  }

  /**
   * Perform health check
   */
  async check(): Promise<HealthCheckResult> {
    const now = new Date().toISOString();
    const uptime = Math.floor((Date.now() - this.startTime) / 1000);

    // Check components
    const indexHealth = this.checkIndex();
    const searchHealth = this.checkSearch();
    const cacheHealth = this.checkCache();

    // Determine overall status
    const statuses = [indexHealth.status, searchHealth.status, cacheHealth.status];
    const overallStatus = this.aggregateStatus(statuses);

    // Get statistics
    const stats = this.getStats();

    const result: HealthCheckResult = {
      status: overallStatus,
      timestamp: now,
      uptime,
      components: {
        index: indexHealth,
        search: searchHealth,
        cache: cacheHealth,
      },
      stats,
    };

    logger.debug({ health: result }, 'Health check completed');
    return result;
  }

  /**
   * Check index health
   */
  private checkIndex(): ComponentHealth {
    try {
      const db = this.indexBuilder.getDatabase();
      const stats = getDatabaseStats(db);

      if (stats.totalItems === 0) {
        return {
          status: 'degraded',
          message: 'Index is empty',
          lastCheck: new Date().toISOString(),
        };
      }

      return {
        status: 'healthy',
        message: `${stats.totalItems} items indexed`,
        lastCheck: new Date().toISOString(),
      };
    } catch (error) {
      return {
        status: 'unhealthy',
        message: error instanceof Error ? error.message : 'Index check failed',
        lastCheck: new Date().toISOString(),
      };
    }
  }

  /**
   * Check search engine health
   */
  private checkSearch(): ComponentHealth {
    try {
      // Simple check - just verify search engine is accessible
      const cacheStats = this.searchEngine.getCacheStats();

      return {
        status: 'healthy',
        message: `Cache: ${cacheStats.size}/${cacheStats.maxSize}`,
        lastCheck: new Date().toISOString(),
      };
    } catch (error) {
      return {
        status: 'unhealthy',
        message: error instanceof Error ? error.message : 'Search check failed',
        lastCheck: new Date().toISOString(),
      };
    }
  }

  /**
   * Check cache health
   */
  private checkCache(): ComponentHealth {
    try {
      const stats = this.searchEngine.getCacheStats();
      const utilizationPercent = (stats.size / stats.maxSize) * 100;

      if (utilizationPercent > 90) {
        return {
          status: 'degraded',
          message: `Cache ${utilizationPercent.toFixed(0)}% full`,
          lastCheck: new Date().toISOString(),
        };
      }

      return {
        status: 'healthy',
        message: `Cache ${utilizationPercent.toFixed(0)}% utilized`,
        lastCheck: new Date().toISOString(),
      };
    } catch (error) {
      return {
        status: 'unhealthy',
        message: error instanceof Error ? error.message : 'Cache check failed',
        lastCheck: new Date().toISOString(),
      };
    }
  }

  /**
   * Get system statistics
   */
  private getStats(): HealthCheckResult['stats'] {
    try {
      const db = this.indexBuilder.getDatabase();
      const dbStats = getDatabaseStats(db);
      const cacheStats = this.searchEngine.getCacheStats();

      return {
        totalItems: dbStats.totalItems,
        indexSize: dbStats.databaseSize,
        cacheSize: cacheStats.size,
      };
    } catch (error) {
      logger.warn({ error: String(error) }, 'Failed to get stats');
      return {};
    }
  }

  /**
   * Aggregate multiple health statuses
   */
  private aggregateStatus(statuses: HealthStatus[]): HealthStatus {
    if (statuses.some((s) => s === 'unhealthy')) {
      return 'unhealthy';
    }
    if (statuses.some((s) => s === 'degraded')) {
      return 'degraded';
    }
    return 'healthy';
  }
}
