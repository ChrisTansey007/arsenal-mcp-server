# Contributing to Arsenal MCP Server

Thank you for your interest in contributing to the Arsenal MCP Server! This document provides guidelines and instructions for contributing.

## Code of Conduct

Be respectful, inclusive, and constructive in all interactions.

## Getting Started

### Prerequisites

- Node.js 18 or higher
- npm or yarn
- Git

### Setup Development Environment

```bash
# Clone the repository
git clone https://github.com/arsenal-ecosystem/arsenal-mcp-server.git
cd arsenal-mcp-server

# Install dependencies
npm install

# Build the project
npm run build

# Run tests
npm test

# Run in development mode
npm run dev
```

## Development Workflow

### 1. Create a Branch

```bash
git checkout -b feature/your-feature-name
# or
git checkout -b fix/issue-number-description
```

### 2. Make Changes

- Follow the existing code style
- Write tests for new features
- Update documentation as needed
- Keep commits atomic and well-described

### 3. Run Quality Checks

```bash
# Run linter
npm run lint

# Fix auto-fixable issues
npm run lint:fix

# Run tests
npm test

# Check test coverage
npm run test:coverage

# Type check
npm run type-check
```

### 4. Commit Changes

Use conventional commit messages:

```
feat: add new search filter option
fix: resolve cycle detection bug
docs: update deployment guide
test: add composition engine tests
refactor: simplify DAG resolver logic
chore: upgrade dependencies
```

### 5. Submit Pull Request

- Push your branch to GitHub
- Create a Pull Request with a clear description
- Link any related issues
- Wait for CI checks to pass
- Address review feedback

## Code Style

### TypeScript

- Use TypeScript strict mode
- Avoid `any` types - use `unknown` or proper types
- Prefer interfaces over type aliases for objects
- Use descriptive variable names

### Naming Conventions

- **Files**: `kebab-case.ts`
- **Classes**: `PascalCase`
- **Functions**: `camelCase`
- **Constants**: `UPPER_SNAKE_CASE`
- **Interfaces**: `PascalCase` (no `I` prefix)
- **Types**: `PascalCase`

### Code Organization

```typescript
// 1. Imports
import type { SomeType } from './types.js';
import { someFunction } from './utils.js';

// 2. Constants
const DEFAULT_LIMIT = 10;

// 3. Types/Interfaces
export interface SomeInterface {
  id: string;
  name: string;
}

// 4. Functions
export function doSomething(param: string): void {
  // Implementation
}

// 5. Classes
export class SomeClass {
  // Implementation
}
```

### Error Handling

- Use custom error classes from `src/utils/errors.ts`
- Provide descriptive error messages
- Log errors with appropriate context

```typescript
import { NotFoundError } from '../utils/errors.js';
import { logger } from '../utils/logger.js';

if (!item) {
  throw new NotFoundError(id, 'item');
}

try {
  await riskyOperation();
} catch (error) {
  logger.error({ error: String(error), context }, 'Operation failed');
  throw error;
}
```

## Testing

### Test Structure

```typescript
import { describe, it, expect, beforeEach, afterEach } from 'vitest';

describe('FeatureName', () => {
  beforeEach(() => {
    // Setup
  });

  afterEach(() => {
    // Cleanup
  });

  describe('functionName', () => {
    it('should handle normal case', () => {
      // Arrange
      const input = 'test';
      
      // Act
      const result = functionName(input);
      
      // Assert
      expect(result).toBe('expected');
    });

    it('should handle edge case', () => {
      // Test edge cases
    });

    it('should throw error for invalid input', () => {
      expect(() => functionName(null)).toThrow();
    });
  });
});
```

### Test Coverage

- Aim for >80% code coverage
- Test happy paths and error cases
- Include integration tests for major features
- Mock external dependencies appropriately

## Documentation

### Code Comments

- Add JSDoc comments for public APIs
- Explain "why" not "what" in complex logic
- Keep comments up-to-date with code changes

```typescript
/**
 * Resolve item dependencies using topological sort
 * 
 * @param ids - Root item IDs to resolve
 * @param getItem - Function to retrieve items by ID
 * @returns Ordered array of resolved IDs
 * @throws Error if cycles detected
 */
export function resolveDependencies(
  ids: string[],
  getItem: (id: string) => AnyArsenalItem | null
): string[] {
  // Implementation
}
```

### README Updates

Update README.md if you:
- Add new features
- Change configuration options
- Modify deployment steps
- Add new dependencies

### Documentation Files

Update relevant docs in `docs/`:
- `USAGE.md` - User-facing features
- `DEPLOYMENT.md` - Deployment changes
- `TROUBLESHOOTING.md` - Known issues

## Pull Request Guidelines

### PR Title

Use conventional commit format:
```
feat: add semantic search with embeddings
fix: resolve memory leak in file watcher
docs: add examples for composition API
```

### PR Description

Include:
1. **What** - What changes were made
2. **Why** - Why these changes were needed
3. **How** - How the changes work
4. **Testing** - How to test the changes
5. **Screenshots** - If UI/output changes

Example:
```markdown
## What
Adds support for vector embeddings in search.

## Why
Enables semantic search to complement BM25 keyword search.

## How
- Integrated sentence-transformers for embedding generation
- Added vector storage in SQLite
- Implemented hybrid ranking algorithm

## Testing
```bash
npm test src/search/embeddings.test.ts
```

## Breaking Changes
None - embeddings are optional and disabled by default.

## Related Issues
Closes #42
```

### PR Checklist

Before submitting:

- [ ] Code follows style guidelines
- [ ] Self-review completed
- [ ] Tests added/updated
- [ ] All tests pass
- [ ] Documentation updated
- [ ] No console.log() left in code
- [ ] TypeScript compiles without errors
- [ ] Lint checks pass

## Issue Reporting

### Bug Reports

Include:
1. Arsenal MCP Server version
2. Node.js version
3. Operating system
4. Steps to reproduce
5. Expected behavior
6. Actual behavior
7. Error messages/logs
8. Configuration (sanitized)

### Feature Requests

Include:
1. Use case description
2. Proposed solution
3. Alternative solutions considered
4. Additional context

## Project Structure

```
arsenal-mcp-server/
├── src/
│   ├── config/      # Configuration management
│   ├── index/       # Index building and management
│   ├── search/      # Search engine
│   ├── compose/     # Composition engine
│   ├── handlers/    # MCP tool handlers
│   ├── transport/   # MCP transport layer
│   ├── packs/       # Pack system
│   ├── models/      # TypeScript types
│   └── utils/       # Utilities (logger, errors, metrics)
├── tests/           # Integration tests
├── docs/            # Documentation
└── package.json
```

## Release Process

(For maintainers)

1. Update version in `package.json`
2. Update `CHANGELOG.md`
3. Create release branch: `release/vX.Y.Z`
4. Run full test suite
5. Build and test distribution
6. Merge to `main`
7. Tag release: `git tag vX.Y.Z`
8. Push tags: `git push --tags`
9. Publish to npm: `npm publish`
10. Create GitHub release with notes

## Getting Help

- **Documentation**: Check `docs/` directory
- **Issues**: Search existing issues on GitHub
- **Discussions**: Use GitHub Discussions for questions
- **Community**: Join Arsenal Ecosystem community

## Recognition

Contributors are recognized in:
- GitHub contributors page
- Release notes
- CHANGELOG.md (for significant contributions)

Thank you for contributing to Arsenal MCP Server! 🎉
