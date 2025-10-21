# Changelog

All notable changes to the Arsenal MCP Server will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [0.1.0] - 2025-10-19

### 🎉 Initial Release - v0.1 MVP

First production-ready release of the Arsenal MCP Server!

### Added

#### Core Features
- **5 MCP Tools**: `arsenal.search`, `arsenal.get`, `arsenal.compose`, `arsenal.pack`, `arsenal.index.rebuild`
- **Stdio Transport**: JSON-RPC 2.0 over stdio for MCP communication
- **Search Engine**: BM25 keyword search using SQLite FTS5
- **Composition Engine**: DAG-based item merging with variable substitution
- **Pack System**: YAML-based pack files for content bundles
- **Hot-Reload Indexing**: File watcher with incremental updates

#### Infrastructure
- **Configuration**: Multi-source config (project/user/environment)
- **Index Management**: SQLite FTS5 with full and incremental rebuild
- **File Parsing**: Front-matter parser for markdown and script files
- **Caching**: LRU cache for search results
- **Logging**: Structured JSON logging with Pino
- **Metrics**: Request tracking and performance monitoring
- **Health Checks**: Component health monitoring

#### Arsenal Item Types
- **Memory**: Context and background information
- **Rule**: Guidelines and constraints
- **Prompt**: Templated prompts with variables
- **Workflow**: Multi-step procedures
- **Script**: Executable scripts with safety flags

#### Composition Features
- **DAG Resolution**: Topological sort with cycle detection
- **Type Ordering**: Deterministic ordering (memory→rule→prompt→workflow→script)
- **Variable Substitution**: `${varName}` replacement with required/optional flags
- **Token Management**: Estimation and truncation support
- **Merge Dependencies**: Recursive dependency resolution

#### Testing
- **Unit Tests**: Comprehensive coverage of core modules
- **Integration Tests**: End-to-end workflow validation
- **Test Fixtures**: Sample Arsenal content for testing

#### Documentation
- **Usage Guide**: Complete user documentation with examples
- **Deployment Guide**: Production deployment instructions
- **Troubleshooting Guide**: Common issues and solutions
- **Contributing Guide**: Developer contribution guidelines
- **API Documentation**: Tool schemas and examples

### Technical Details

#### Dependencies
- `@modelcontextprotocol/sdk` ^0.5.0 - MCP protocol implementation
- `better-sqlite3` ^11.5.0 - SQLite database with FTS5
- `chokidar` ^4.0.1 - File system watching
- `gray-matter` ^4.0.3 - Front-matter parsing
- `yaml` ^2.6.1 - YAML pack file parsing
- `lru-cache` ^11.0.1 - Result caching
- `pino` ^9.5.0 - Structured logging
- `zod` ^3.23.8 - Schema validation

#### Platform Support
- Node.js 18+
- Linux, macOS, Windows
- Systemd, Docker, Docker Compose

#### Performance Benchmarks
- Index rebuild: ~2-5 seconds (5000 items)
- Search (cold): < 800ms P95
- Search (cached): < 150ms P95
- Composition: < 300ms (10 items)
- Get by ID: < 5ms

### Known Limitations

- **Keyword Search Only**: Vector embeddings planned for v0.3
- **Stdio Only**: WebSocket transport planned for v0.2
- **No Cancellation**: Long requests cannot be cancelled (v0.3)
- **Simple Token Estimation**: Heuristic-based (4 chars/token)
- **Truncation Only**: LLM summarization planned for v0.3

### Architecture

```
src/
├── config/       # Configuration management
├── index/        # Index building and management
├── search/       # Search engine (BM25 + hybrid architecture)
├── compose/      # Composition engine with DAG resolver
├── handlers/     # MCP tool handlers
├── transport/    # MCP transport layer
├── packs/        # Pack system
├── models/       # TypeScript type definitions
└── utils/        # Utilities (logger, errors, metrics, health)
```

### Contributors

- Arsenal Ecosystem Team

---

## Future Roadmap

### v0.2 (Planned)
- WebSocket transport
- Progress notifications
- Request cancellation
- Enhanced metrics dashboard

### v0.3 (Planned)
- Vector embeddings (sentence-transformers)
- Hybrid search (BM25 + semantic)
- LLM-based summarization
- Advanced pack directives

### v0.4 (Planned)
- Resource streaming
- Pack inheritance
- Custom search filters
- Performance optimizations

### v1.0 (Planned)
- GA release
- API stability guarantee
- Enterprise features
- Extended documentation

---

[Unreleased]: https://github.com/arsenal-ecosystem/arsenal-mcp-server/compare/v0.1.0...HEAD
[0.1.0]: https://github.com/arsenal-ecosystem/arsenal-mcp-server/releases/tag/v0.1.0
