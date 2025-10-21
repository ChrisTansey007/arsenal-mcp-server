/**
 * Configuration Loader
 * 
 * Loads and validates configuration from multiple sources with precedence:
 * 1. Project: .windsurf/arsenal.json
 * 2. User: ~/.arsenal/config.json
 * 3. Environment variables
 */

import { readFile } from 'node:fs/promises';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { Config, ConfigSchema, DEFAULT_CONFIG, ENV_VAR_MAPPINGS } from '../models/config.js';

/**
 * Load configuration from all sources with proper precedence
 */
export async function loadConfig(projectDir?: string): Promise<Config> {
  let config = { ...DEFAULT_CONFIG };

  // 1. Load user config from ~/.arsenal/config.json
  try {
    const userConfigPath = join(homedir(), '.arsenal', 'config.json');
    const userConfigData = await readFile(userConfigPath, 'utf-8');
    const userConfig = JSON.parse(userConfigData) as Partial<Config>;
    config = mergeConfig(config, userConfig);
  } catch (error) {
    // User config is optional
  }

  // 2. Load project config from .windsurf/arsenal.json
  if (projectDir) {
    try {
      const projectConfigPath = join(projectDir, '.windsurf', 'arsenal.json');
      const projectConfigData = await readFile(projectConfigPath, 'utf-8');
      const projectConfig = JSON.parse(projectConfigData) as Partial<Config>;
      config = mergeConfig(config, projectConfig);
    } catch (error) {
      // Project config is optional
    }
  }

  // 3. Apply environment variable overrides
  config = applyEnvOverrides(config);

  // 4. Expand home directory in arsenalsDir
  if (config.arsenalsDir.startsWith('~')) {
    config.arsenalsDir = join(homedir(), config.arsenalsDir.slice(1));
  }

  // 5. Validate final config
  const validatedConfig = ConfigSchema.parse(config);

  return validatedConfig;
}

/**
 * Deep merge two config objects
 */
function mergeConfig(base: Config, override: Partial<Config>): Config {
  return {
    ...base,
    ...override,
    bind: {
      ...base.bind,
      ...override.bind,
      ws: {
        ...base.bind.ws,
        ...override.bind?.ws,
      },
    },
    embeddings: {
      ...base.embeddings,
      ...override.embeddings,
    },
    index: {
      ...base.index,
      ...override.index,
    },
  };
}

/**
 * Apply environment variable overrides
 */
function applyEnvOverrides(config: Config): Config {
  const result = { ...config };

  // ARSENAL_DIR
  if (process.env.ARSENAL_DIR) {
    result.arsenalsDir = process.env.ARSENAL_DIR;
  }

  // ARSENAL_WS_PORT
  if (process.env.ARSENAL_WS_PORT) {
    const port = parseInt(process.env.ARSENAL_WS_PORT, 10);
    if (!isNaN(port)) {
      result.bind.ws.port = port;
    }
  }

  // ARSENAL_EMBED_MODEL
  if (process.env.ARSENAL_EMBED_MODEL) {
    result.embeddings.model = process.env.ARSENAL_EMBED_MODEL;
  }

  // ARSENAL_INDEX_WATCH
  if (process.env.ARSENAL_INDEX_WATCH) {
    result.index.watch = process.env.ARSENAL_INDEX_WATCH === 'true';
  }

  return result;
}
