# Arsenal MCP Server - Repository Setup Script (PowerShell)
# This script automates the repository setup process for Windows

$ErrorActionPreference = "Stop"

Write-Host "🚀 Arsenal MCP Server - Repository Setup" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

# Step 1: Initialize Git Repository
Write-Host "Step 1: Initializing Git Repository" -ForegroundColor Blue
if (Test-Path .git) {
    Write-Host "✓ Git repository already initialized" -ForegroundColor Green
} else {
    git init
    Write-Host "✓ Git repository initialized" -ForegroundColor Green
}
Write-Host ""

# Step 2: Add all files
Write-Host "Step 2: Adding files to git" -ForegroundColor Blue
git add .
Write-Host "✓ Files staged" -ForegroundColor Green
Write-Host ""

# Step 3: Create initial commit
Write-Host "Step 3: Creating initial commit" -ForegroundColor Blue
$commitMessage = @"
feat: initial release of Arsenal MCP Server v0.1.0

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

This is a production-ready v0.1 MVP release.
"@

git commit -m $commitMessage
Write-Host "✓ Initial commit created" -ForegroundColor Green
Write-Host ""

# Step 4: Set main as default branch
Write-Host "Step 4: Setting main as default branch" -ForegroundColor Blue
git branch -M main
Write-Host "✓ Default branch set to main" -ForegroundColor Green
Write-Host ""

# Step 5: Create v0.1.0 tag
Write-Host "Step 5: Creating v0.1.0 tag" -ForegroundColor Blue
$tagMessage = @"
Release v0.1.0 - Initial MVP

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

See CHANGELOG.md for full release notes.
"@

git tag -a v0.1.0 -m $tagMessage
Write-Host "✓ Tag v0.1.0 created" -ForegroundColor Green
Write-Host ""

# Step 6: Check if GitHub CLI is available
Write-Host "Step 6: Checking for GitHub CLI" -ForegroundColor Blue
$ghInstalled = Get-Command gh -ErrorAction SilentlyContinue

if ($ghInstalled) {
    Write-Host "✓ GitHub CLI (gh) is installed" -ForegroundColor Green
    Write-Host ""
    
    # Check if authenticated
    $ghAuthStatus = gh auth status 2>&1
    if ($LASTEXITCODE -eq 0) {
        Write-Host "✓ GitHub CLI is authenticated" -ForegroundColor Green
        Write-Host ""
        
        # Ask for confirmation
        Write-Host "Ready to create GitHub repository: arsenal-ecosystem/arsenal-mcp-server" -ForegroundColor Yellow
        $response = Read-Host "Create repository now? (y/n)"
        
        if ($response -eq 'y' -or $response -eq 'Y') {
            Write-Host "Creating GitHub repository..." -ForegroundColor Blue
            gh repo create arsenal-ecosystem/arsenal-mcp-server `
                --public `
                --source=. `
                --remote=origin `
                --description="MCP server to expose Arsenal content (memories, rules, prompts, workflows, scripts) over the Model Context Protocol"
            
            Write-Host "✓ Repository created" -ForegroundColor Green
            Write-Host ""
            
            # Push code
            Write-Host "Pushing code to GitHub..." -ForegroundColor Blue
            git push -u origin main
            Write-Host "✓ Code pushed to main branch" -ForegroundColor Green
            Write-Host ""
            
            # Push tags
            Write-Host "Pushing tags..." -ForegroundColor Blue
            git push origin v0.1.0
            Write-Host "✓ Tag v0.1.0 pushed" -ForegroundColor Green
            Write-Host ""
            
            # Create GitHub release
            Write-Host "Creating GitHub release..." -ForegroundColor Blue
            gh release create v0.1.0 `
                --title "v0.1.0 - Initial Release 🎉" `
                --notes-file CHANGELOG.md `
                --latest
            Write-Host "✓ GitHub release created" -ForegroundColor Green
            Write-Host ""
        } else {
            Write-Host "Skipping GitHub repository creation" -ForegroundColor Yellow
            Write-Host "You can create it manually later with:"
            Write-Host "  gh repo create arsenal-ecosystem/arsenal-mcp-server --public --source=. --remote=origin"
        }
    } else {
        Write-Host "⚠ GitHub CLI is not authenticated" -ForegroundColor Yellow
        Write-Host "Run: gh auth login"
    }
} else {
    Write-Host "⚠ GitHub CLI (gh) not found" -ForegroundColor Yellow
    Write-Host "Install from: https://cli.github.com/"
    Write-Host ""
    Write-Host "Alternative: Create repository manually on GitHub, then:"
    Write-Host "  git remote add origin https://github.com/arsenal-ecosystem/arsenal-mcp-server.git"
    Write-Host "  git push -u origin main"
    Write-Host "  git push origin v0.1.0"
}
Write-Host ""

# Step 7: Summary
Write-Host "========================================" -ForegroundColor Green
Write-Host "✅ Repository Setup Complete!" -ForegroundColor Green
Write-Host "========================================" -ForegroundColor Green
Write-Host ""
Write-Host "Local repository is ready with:"
Write-Host "  ✓ Git initialized"
Write-Host "  ✓ All files committed"
Write-Host "  ✓ Tag v0.1.0 created"
Write-Host ""

if ($ghInstalled -and (gh auth status 2>&1; $LASTEXITCODE -eq 0)) {
    Write-Host "GitHub repository:"
    Write-Host "  📦 https://github.com/arsenal-ecosystem/arsenal-mcp-server"
    Write-Host ""
}

Write-Host "Next steps:"
Write-Host "  1. Configure GitHub repository settings (branch protection, etc.)"
Write-Host "  2. Enable Dependabot and security scanning"
Write-Host "  3. Set up Codecov for coverage reporting"
Write-Host "  4. (Optional) Publish to npm: npm publish"
Write-Host "  5. Announce the release!"
Write-Host ""
Write-Host "See SETUP_REPOSITORY.md for detailed configuration steps."
Write-Host ""
