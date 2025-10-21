# Arsenal MCP Server - Usage Guide

## Installation

### From NPM (Future)
```bash
npm install -g arsenal-mcp-server
```

### From Source
```bash
git clone <repository-url>
cd arsenal-mcp-server
npm install
npm run build
npm link
```

## Configuration

### Quick Start

Create a configuration file at `~/.arsenal/config.json`:

```json
{
  "arsenalsDir": "~/arsenals",
  "autoUpdate": true,
  "bind": {
    "stdio": true,
    "ws": {
      "enabled": false,
      "port": 4972
    }
  },
  "embeddings": {
    "provider": "none"
  },
  "index": {
    "watch": true,
    "ignore": ["**/.git/**", "**/node_modules/**"]
  }
}
```

### Configuration Locations

The server loads configuration from multiple sources (in order of precedence):

1. **Project**: `.windsurf/arsenal.json` (in current directory)
2. **User**: `~/.arsenal/config.json` (in home directory)
3. **Environment Variables**: `ARSENAL_*` variables

### Environment Variables

- `ARSENAL_DIR` - Root path of arsenals directory
- `ARSENAL_WS_PORT` - WebSocket port (default: 4972)
- `ARSENAL_EMBED_MODEL` - Embeddings model ID
- `ARSENAL_INDEX_WATCH` - Enable file watching (`true` or `false`)

## Running the Server

### Standard Mode (Stdio)

```bash
arsenal-mcp
```

The server will:
1. Load configuration
2. Initialize database at `~/.arsenal/index.db`
3. Build index (if needed)
4. Start file watcher (if enabled)
5. Listen on stdio for MCP requests

### With Custom Config

```bash
arsenal-mcp --config /path/to/config.json
```

### WebSocket Mode (v0.2+)

```bash
arsenal-mcp --ws :4972
```

## Arsenal Content Structure

### Directory Layout

```
~/arsenals/
├── memories/
│   └── mem.project-overview.md
├── rules/
│   └── rule.dev-style.md
├── prompts/
│   └── prm.tight-changelog.md
├── workflows/
│   └── wkf.commit-and-pr.md
├── scripts/
│   └── scr.release.sh
└── packs/
    └── onboarding.yml
```

### Item Front-Matter

#### Memory/Rule/Workflow Example

```markdown
---
id: mem.project-overview
type: memory
title: Project Overview
tags: [project, context]
version: 1
---
Content goes here...
```

#### Prompt Example

```markdown
---
id: prm.tight-changelog
type: prompt
title: Tight PR Changelog
tags: [pr, changelog, style]
role: user
vars:
  - name: repo
    required: true
    description: "Repository slug"
  - name: ticket
    required: false
    default: ""
merge:
  - rule.dev-style
  - mem.project-overview
modelHints:
  temperature: 0.2
  max_tokens: 800
version: 1
---
Write a crisp, 5-8 line changelog for **${repo}**. Mention the ticket if provided: ${ticket}
```

#### Script Example

```bash
#---
#id: scr.release
#type: script
#title: Release Script
#tags: [release, automation]
#dangerous: true
#interpreter: bash
#---
#!/bin/bash
echo "Running release..."
```

### Pack Files

Pack files are YAML files in the `packs/` directory:

```yaml
# packs/onboarding.yml
include:
  - mem.project-overview
  - rule.dev-style
  - prm.tight-changelog
  - wkf.commit-and-pr
```

## Using MCP Tools

### arsenal.search

Search across Arsenal items:

```json
{
  "name": "arsenal.search",
  "arguments": {
    "q": "release notes style",
    "type": ["prompt", "rule"],
    "tags": ["changelog"],
    "limit": 5
  }
}
```

**Response:**
```json
{
  "items": [
    {
      "id": "prm.tight-changelog",
      "type": "prompt",
      "title": "Tight PR Changelog",
      "tags": ["pr", "changelog", "style"],
      "modified": "2025-10-19T12:00:00Z",
      "snippet": "Write a crisp, 5-8 line changelog...",
      "score": 0.87,
      "mode": "keyword-only"
    }
  ]
}
```

### arsenal.get

Get a single item by ID:

```json
{
  "name": "arsenal.get",
  "arguments": {
    "id": "prm.tight-changelog"
  }
}
```

**Response:**
```json
{
  "id": "prm.tight-changelog",
  "type": "prompt",
  "title": "Tight PR Changelog",
  "tags": ["pr", "changelog"],
  "modified": "2025-10-19T12:00:00Z",
  "body": "Write a crisp, 5-8 line changelog for **${repo}**...",
  "metadata": {
    "version": 1,
    "role": "user",
    "vars": [...],
    "merge": ["rule.dev-style", "mem.project-overview"],
    "modelHints": {...}
  }
}
```

### arsenal.compose

Compose multiple items with dependencies:

```json
{
  "name": "arsenal.compose",
  "arguments": {
    "ids": ["rule.dev-style", "prm.tight-changelog"],
    "vars": {
      "repo": "payments",
      "ticket": "PLT-123"
    },
    "maxTokens": 1500,
    "summarize": false
  }
}
```

**Response:**
```json
{
  "body": "...(merged content with variables substituted)...",
  "meta": {
    "idsResolved": ["mem.project-overview", "rule.dev-style", "prm.tight-changelog"],
    "varsApplied": {"repo": "payments", "ticket": "PLT-123"},
    "truncated": false
  }
}
```

### arsenal.pack

Render a pack file:

```json
{
  "name": "arsenal.pack",
  "arguments": {
    "name": "onboarding",
    "vars": {"project": "arsenal"}
  }
}
```

### arsenal.index.rebuild

Trigger index rebuild:

```json
{
  "name": "arsenal.index.rebuild",
  "arguments": {
    "full": false
  }
}
```

**Response:**
```json
{
  "status": "started",
  "full": false
}
```

## Tips & Best Practices

### Organizing Content

- Use descriptive IDs: `mem.project-overview`, `rule.dev-style`
- Tag liberally for better search
- Group related items in subdirectories
- Use packs for common workflows

### Variable Naming

- Use `snake_case` for variable names
- Mark sensitive vars as `secure: true`
- Provide defaults where appropriate
- Add descriptions for clarity

### Merge Dependencies

- Keep dependency chains shallow (max 3 levels)
- Avoid cycles (server will error)
- Order dependencies by type (automatic)

### Performance

- Keep individual items focused and small
- Use tags for filtering, not long titles
- Enable file watching for automatic updates
- Use maxTokens to control output size

## Troubleshooting

See [TROUBLESHOOTING.md](./TROUBLESHOOTING.md) for common issues and solutions.
