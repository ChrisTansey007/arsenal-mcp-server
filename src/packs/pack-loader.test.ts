/**
 * Pack Loader Tests
 */

import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { writeFile, mkdir, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { loadPack } from './pack-loader.js';
import { NotFoundError } from '../utils/errors.js';

describe('Pack Loader', () => {
  const testDir = join(tmpdir(), `pack-test-${Date.now()}`);
  const packsDir = join(testDir, 'packs');

  beforeEach(async () => {
    await mkdir(packsDir, { recursive: true });
  });

  afterEach(async () => {
    await rm(testDir, { recursive: true, force: true });
  });

  it('should load valid pack file', async () => {
    const packContent = `include:
  - mem.overview
  - rule.style
  - prm.changelog
`;
    await writeFile(join(packsDir, 'test.yml'), packContent, 'utf-8');

    const pack = await loadPack('test', testDir);

    expect(pack.include).toEqual(['mem.overview', 'rule.style', 'prm.changelog']);
  });

  it('should throw NotFoundError for missing pack', async () => {
    await expect(loadPack('nonexistent', testDir)).rejects.toThrow(NotFoundError);
  });

  it('should throw error for invalid YAML', async () => {
    const packContent = 'invalid: yaml: structure: [unclosed';
    await writeFile(join(packsDir, 'invalid.yml'), packContent, 'utf-8');

    await expect(loadPack('invalid', testDir)).rejects.toThrow();
  });

  it('should throw error for pack without include array', async () => {
    const packContent = 'other: field';
    await writeFile(join(packsDir, 'noinc.yml'), packContent, 'utf-8');

    await expect(loadPack('noinc', testDir)).rejects.toThrow(/missing or invalid "include"/);
  });

  it('should handle empty include array', async () => {
    const packContent = 'include: []';
    await writeFile(join(packsDir, 'empty.yml'), packContent, 'utf-8');

    const pack = await loadPack('empty', testDir);

    expect(pack.include).toEqual([]);
  });
});
