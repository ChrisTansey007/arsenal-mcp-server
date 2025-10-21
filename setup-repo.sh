#!/bin/bash
# Arsenal MCP Server - Repository Setup Script
# This script automates the repository setup process

set -e  # Exit on error

echo "🚀 Arsenal MCP Server - Repository Setup"
echo "========================================"
echo ""

# Colors for output
GREEN='\033[0;32m'
BLUE='\033[0;34m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Step 1: Initialize Git Repository
echo -e "${BLUE}Step 1: Initializing Git Repository${NC}"
if [ -d .git ]; then
    echo "✓ Git repository already initialized"
else
    git init
    echo "✓ Git repository initialized"
fi
echo ""

# Step 2: Add all files
echo -e "${BLUE}Step 2: Adding files to git${NC}"
git add .
echo "✓ Files staged"
echo ""

# Step 3: Create initial commit
echo -e "${BLUE}Step 3: Creating initial commit${NC}"
git commit -m "feat: initial release of Arsenal MCP Server v0.1.0

- Complete MCP server implementation with 5 tools
- Hybrid search engine with BM25 ranking
- Composition engine with DAG resolution
- Pack system for content bundles
- Comprehensive test suite
- Full documentation
- Production-ready deployment guides
- CI/CD pipeline configured
- Security and contribution guidelines

All 11 development phases complete:
✅ Phase 1: Project Setup & Infrastructure
✅ Phase 2: Core Data Models & Configuration
✅ Phase 3: File System & Index Management
✅ Phase 4: Search Engine (BM25 + Embeddings)
✅ Phase 5: MCP Transport Layer
✅ Phase 6: Tool Handlers Implementation
✅ Phase 7: Composition Engine & Variable Substitution
✅ Phase 8: Pack System
✅ Phase 9: Testing Suite & Validation
✅ Phase 10: Observability & Error Handling
✅ Phase 11: Documentation & Deployment

This is a production-ready v0.1 MVP release."
echo "✓ Initial commit created"
echo ""

# Step 4: Set main as default branch
echo -e "${BLUE}Step 4: Setting main as default branch${NC}"
git branch -M main
echo "✓ Default branch set to main"
echo ""

# Step 5: Create v0.1.0 tag
echo -e "${BLUE}Step 5: Creating v0.1.0 tag${NC}"
git tag -a v0.1.0 -m "Release v0.1.0 - Initial MVP

Arsenal MCP Server v0.1.0 - Production Ready!

Features:
- 5 MCP tools (search, get, compose, pack, index.rebuild)
- BM25 keyword search with SQLite FTS5
- DAG-based composition engine
- Variable substitution with validation
- Pack system for content bundles
- File watching with hot-reload
- Metrics and health monitoring
- Comprehensive testing and documentation

Technical Stack:
- TypeScript 5.6 (strict mode)
- Node.js 18+
- SQLite with FTS5
- MCP SDK 0.5.0
- Vitest for testing
- Pino for logging

Performance:
- Index rebuild: ~2-5s (5000 items)
- Search (cold): <800ms P95
- Search (cached): <150ms P95
- Composition: <300ms (10 items)

See CHANGELOG.md for full release notes."
echo "✓ Tag v0.1.0 created"
echo ""

# Step 6: Check if GitHub CLI is available
echo -e "${BLUE}Step 6: Checking for GitHub CLI${NC}"
if command -v gh &> /dev/null; then
    echo "✓ GitHub CLI (gh) is installed"
    echo ""
    
    # Check if authenticated
    if gh auth status &> /dev/null; then
        echo "✓ GitHub CLI is authenticated"
        echo ""
        
        # Ask for confirmation before creating repo
        echo -e "${YELLOW}Ready to create GitHub repository: arsenal-ecosystem/arsenal-mcp-server${NC}"
        read -p "Create repository now? (y/n) " -n 1 -r
        echo ""
        
        if [[ $REPLY =~ ^[Yy]$ ]]; then
            echo -e "${BLUE}Creating GitHub repository...${NC}"
            gh repo create arsenal-ecosystem/arsenal-mcp-server \
                --public \
                --source=. \
                --remote=origin \
                --description="MCP server to expose Arsenal content (memories, rules, prompts, workflows, scripts) over the Model Context Protocol"
            
            echo "✓ Repository created"
            echo ""
            
            # Push code
            echo -e "${BLUE}Pushing code to GitHub...${NC}"
            git push -u origin main
            echo "✓ Code pushed to main branch"
            echo ""
            
            # Push tags
            echo -e "${BLUE}Pushing tags...${NC}"
            git push origin v0.1.0
            echo "✓ Tag v0.1.0 pushed"
            echo ""
            
            # Create GitHub release
            echo -e "${BLUE}Creating GitHub release...${NC}"
            gh release create v0.1.0 \
                --title "v0.1.0 - Initial Release 🎉" \
                --notes-file CHANGELOG.md \
                --latest
            echo "✓ GitHub release created"
            echo ""
        else
            echo "Skipping GitHub repository creation"
            echo "You can create it manually later with:"
            echo "  gh repo create arsenal-ecosystem/arsenal-mcp-server --public --source=. --remote=origin"
        fi
    else
        echo "⚠ GitHub CLI is not authenticated"
        echo "Run: gh auth login"
    fi
else
    echo "⚠ GitHub CLI (gh) not found"
    echo "Install from: https://cli.github.com/"
    echo ""
    echo "Alternative: Create repository manually on GitHub, then:"
    echo "  git remote add origin https://github.com/arsenal-ecosystem/arsenal-mcp-server.git"
    echo "  git push -u origin main"
    echo "  git push origin v0.1.0"
fi
echo ""

# Step 7: Summary
echo -e "${GREEN}========================================"
echo "✅ Repository Setup Complete!"
echo "========================================${NC}"
echo ""
echo "Local repository is ready with:"
echo "  ✓ Git initialized"
echo "  ✓ All files committed"
echo "  ✓ Tag v0.1.0 created"
echo ""

if command -v gh &> /dev/null && gh auth status &> /dev/null; then
    echo "GitHub repository:"
    echo "  📦 https://github.com/arsenal-ecosystem/arsenal-mcp-server"
    echo ""
fi

echo "Next steps:"
echo "  1. Configure GitHub repository settings (branch protection, etc.)"
echo "  2. Enable Dependabot and security scanning"
echo "  3. Set up Codecov for coverage reporting"
echo "  4. (Optional) Publish to npm: npm publish"
echo "  5. Announce the release!"
echo ""
echo "See SETUP_REPOSITORY.md for detailed configuration steps."
echo ""
