/**
 * Front-Matter Parser Tests
 */

import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { writeFile, mkdir, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { parseFrontMatter } from './frontmatter.js';

describe('Front-Matter Parser', () => {
  const testDir = join(tmpdir(), `arsenal-test-${Date.now()}`);

  beforeEach(async () => {
    await mkdir(testDir, { recursive: true });
  });

  afterEach(async () => {
    await rm(testDir, { recursive: true, force: true });
  });

  it('should parse standard markdown front-matter', async () => {
    const content = `---
id: test.prompt
type: prompt
title: Test Prompt
tags: [test, demo]
version: 1
---
This is the body content.
`;

    const filePath = join(testDir, 'test.md');
    await writeFile(filePath, content, 'utf-8');

    const result = await parseFrontMatter(filePath);

    expect(result.frontMatter.id).toBe('test.prompt');
    expect(result.frontMatter.type).toBe('prompt');
    expect(result.frontMatter.title).toBe('Test Prompt');
    expect(result.frontMatter.tags).toEqual(['test', 'demo']);
    expect(result.frontMatter.version).toBe(1);
    expect(result.body).toBe('This is the body content.');
  });

  it('should parse script front-matter with # delimiters', async () => {
    const content = `#---
#id: test.script
#type: script
#title: Test Script
#tags: [test, shell]
#dangerous: true
#---
#!/bin/bash
echo "Hello World"
`;

    const filePath = join(testDir, 'test.sh');
    await writeFile(filePath, content, 'utf-8');

    const result = await parseFrontMatter(filePath);

    expect(result.frontMatter.id).toBe('test.script');
    expect(result.frontMatter.type).toBe('script');
    expect(result.frontMatter.title).toBe('Test Script');
    expect(result.frontMatter.dangerous).toBe(true);
    expect(result.body).toContain('#!/bin/bash');
    expect(result.body).toContain('echo "Hello World"');
  });

  it('should parse variable definitions', async () => {
    const content = `---
id: test.prompt
type: prompt
title: Test Prompt
vars:
  - name: repo
    required: true
    description: Repository name
  - name: ticket
    required: false
    default: ""
    secure: false
---
Test body with \${repo} and \${ticket}
`;

    const filePath = join(testDir, 'test.md');
    await writeFile(filePath, content, 'utf-8');

    const result = await parseFrontMatter(filePath);

    expect(result.frontMatter.vars).toBeDefined();
    expect(result.frontMatter.vars?.length).toBe(2);
    expect(result.frontMatter.vars?.[0].name).toBe('repo');
    expect(result.frontMatter.vars?.[0].required).toBe(true);
    expect(result.frontMatter.vars?.[1].name).toBe('ticket');
    expect(result.frontMatter.vars?.[1].default).toBe('');
  });

  it('should throw error on missing required fields', async () => {
    const content = `---
type: prompt
title: Test Prompt
---
Missing id field
`;

    const filePath = join(testDir, 'invalid.md');
    await writeFile(filePath, content, 'utf-8');

    await expect(parseFrontMatter(filePath)).rejects.toThrow("Missing required field 'id'");
  });

  it('should throw error on invalid type', async () => {
    const content = `---
id: test.invalid
type: invalid-type
title: Test
---
Body
`;

    const filePath = join(testDir, 'invalid-type.md');
    await writeFile(filePath, content, 'utf-8');

    await expect(parseFrontMatter(filePath)).rejects.toThrow("Invalid type 'invalid-type'");
  });

  it('should parse merge dependencies', async () => {
    const content = `---
id: test.prompt
type: prompt
title: Test Prompt
merge:
  - rule.dev-style
  - mem.project-overview
---
Body
`;

    const filePath = join(testDir, 'test.md');
    await writeFile(filePath, content, 'utf-8');

    const result = await parseFrontMatter(filePath);

    expect(result.frontMatter.merge).toEqual(['rule.dev-style', 'mem.project-overview']);
  });

  it('should handle empty tags array', async () => {
    const content = `---
id: test.prompt
type: prompt
title: Test Prompt
---
Body
`;

    const filePath = join(testDir, 'test.md');
    await writeFile(filePath, content, 'utf-8');

    const result = await parseFrontMatter(filePath);

    expect(result.frontMatter.tags).toEqual([]);
  });
});
