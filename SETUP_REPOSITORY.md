# Setting Up Arsenal MCP Server Repository

This guide will help you set up the Arsenal MCP Server as a standalone GitHub repository in the Arsenal ecosystem.

## Prerequisites

- Git installed
- GitHub account
- GitHub CLI (optional but recommended)
- Node.js 18+ installed

## Step 1: Initialize Git Repository

Navigate to the project directory and initialize git:

```bash
cd arsenal-mcp-server

# Initialize git repository
git init

# Add all files
git add .

# Create initial commit
git commit -m "feat: initial release of Arsenal MCP Server v0.1.0

- Complete MCP server implementation with 5 tools
- Hybrid search engine with BM25 ranking
- Composition engine with DAG resolution
- Pack system for content bundles
- Comprehensive test suite
- Full documentation"
```

## Step 2: Create GitHub Repository

### Option A: Using GitHub CLI (Recommended)

```bash
# Login to GitHub (if not already logged in)
gh auth login

# Create repository in arsenal-ecosystem organization
gh repo create arsenal-ecosystem/arsenal-mcp-server \
  --public \
  --source=. \
  --remote=origin \
  --description="MCP server to expose Arsenal content (memories, rules, prompts, workflows, scripts) over the Model Context Protocol"

# Push code
git push -u origin main
```

### Option B: Using GitHub Web Interface

1. Go to https://github.com/organizations/arsenal-ecosystem/repositories/new
   (or create under your personal account first and transfer later)

2. Fill in repository details:
   - **Name**: `arsenal-mcp-server`
   - **Description**: `MCP server to expose Arsenal content over the Model Context Protocol`
   - **Visibility**: Public
   - **Initialize**: Do NOT initialize with README (we have one)

3. Click "Create repository"

4. Push your code:
   ```bash
   git remote add origin https://github.com/arsenal-ecosystem/arsenal-mcp-server.git
   git branch -M main
   git push -u origin main
   ```

## Step 3: Configure Repository Settings

### Repository Settings

1. Go to repository Settings

2. **General**:
   - Enable "Require conversation before merging"
   - Enable "Allow auto-merge"
   - Enable "Automatically delete head branches"

3. **Branches**:
   - Set `main` as default branch
   - Add branch protection rules:
     - Require pull request reviews (1 reviewer)
     - Require status checks to pass (CI)
     - Require linear history
     - Include administrators

4. **Actions**:
   - Enable GitHub Actions
   - Allow all actions and reusable workflows

5. **Security**:
   - Enable Dependabot alerts
   - Enable Dependabot security updates
   - Enable secret scanning
   - Enable code scanning (CodeQL)

### Topics (Repository Tags)

Add these topics to help discovery:

```
mcp
model-context-protocol
arsenal
assistant
ai
prompts
workflows
context-management
typescript
nodejs
sqlite
```

## Step 4: Set Up GitHub Features

### Enable Discussions

1. Go to Settings → General → Features
2. Enable "Discussions"
3. Create initial discussion categories:
   - 📣 Announcements
   - 💡 Ideas & Feature Requests
   - 🙏 Q&A
   - 🎉 Show & Tell
   - 💬 General

### Create Project Board (Optional)

1. Go to Projects → New Project
2. Select "Board" template
3. Name it "Arsenal MCP Server Development"
4. Add columns:
   - 📋 Backlog
   - 🎯 Todo
   - 🚧 In Progress
   - 👀 In Review
   - ✅ Done

### Add Repository Labels

Useful labels for issues and PRs:

```bash
# Bug tracking
gh label create "bug" --description "Something isn't working" --color "d73a4a"
gh label create "critical" --description "Critical priority" --color "b60205"

# Features
gh label create "enhancement" --description "New feature or request" --color "a2eeef"
gh label create "documentation" --description "Documentation improvements" --color "0075ca"

# Type
gh label create "performance" --description "Performance improvements" --color "ff9800"
gh label create "security" --description "Security related" --color "ee0701"
gh label create "testing" --description "Test improvements" --color "ffeb3b"

# Status
gh label create "good first issue" --description "Good for newcomers" --color "7057ff"
gh label create "help wanted" --description "Extra attention needed" --color "008672"
gh label create "wontfix" --description "Will not be worked on" --color "ffffff"

# Priority
gh label create "priority: high" --description "High priority" --color "d93f0b"
gh label create "priority: medium" --description "Medium priority" --color "fbca04"
gh label create "priority: low" --description "Low priority" --color "0e8a16"
```

## Step 5: Create Initial Release

### Tag the Release

```bash
# Create annotated tag
git tag -a v0.1.0 -m "Release v0.1.0 - Initial MVP

Arsenal MCP Server v0.1.0 - Production Ready!

Features:
- 5 MCP tools (search, get, compose, pack, index.rebuild)
- BM25 keyword search with SQLite FTS5
- DAG-based composition engine
- Variable substitution
- Pack system
- File watching with hot-reload
- Comprehensive testing and documentation

See CHANGELOG.md for full details."

# Push tag
git push origin v0.1.0
```

### Create GitHub Release

Using GitHub CLI:

```bash
gh release create v0.1.0 \
  --title "v0.1.0 - Initial Release 🎉" \
  --notes-file CHANGELOG.md \
  --latest
```

Or manually:
1. Go to Releases → Draft a new release
2. Choose tag: v0.1.0
3. Title: `v0.1.0 - Initial Release 🎉`
4. Copy content from CHANGELOG.md
5. Mark as "latest release"
6. Publish release

## Step 6: Set Up npm Publishing (Optional)

If publishing to npm registry:

```bash
# Login to npm
npm login

# Publish (package.json already configured)
npm publish

# Or for scoped package
npm publish --access public
```

**Note**: The `prepublishOnly` script will automatically run build.

## Step 7: Add README Badges

Update README.md with status badges:

```markdown
# Arsenal MCP Server

[![npm version](https://badge.fury.io/js/arsenal-mcp-server.svg)](https://www.npmjs.com/package/arsenal-mcp-server)
[![CI](https://github.com/arsenal-ecosystem/arsenal-mcp-server/actions/workflows/ci.yml/badge.svg)](https://github.com/arsenal-ecosystem/arsenal-mcp-server/actions/workflows/ci.yml)
[![codecov](https://codecov.io/gh/arsenal-ecosystem/arsenal-mcp-server/branch/main/graph/badge.svg)](https://codecov.io/gh/arsenal-ecosystem/arsenal-mcp-server)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![Node.js Version](https://img.shields.io/node/v/arsenal-mcp-server)](https://nodejs.org)
```

## Step 8: Integration with Arsenal Ecosystem

### Link to Other Repositories

If part of a larger ecosystem:

1. Update main Arsenal ecosystem README to link to this repo
2. Add cross-references in documentation
3. Create organization-level documentation
4. Set up monorepo tools if needed

### Create Organization Profile (Optional)

1. Create `.github` repository in organization
2. Add `profile/README.md` with ecosystem overview
3. Link all projects

## Step 9: Community Setup

### Create SECURITY.md

Already created! Verify security reporting email:
- Update `security@arsenal-ecosystem.dev` to actual email
- Or use GitHub Security Advisories

### Set Up Automated Tools

**Dependabot** (already configured via settings):
- `.github/dependabot.yml` (optional for custom config)

**CodeQL** (for security scanning):
Create `.github/workflows/codeql.yml`

**Codecov** (for coverage reporting):
- Sign up at codecov.io
- Link GitHub repository
- Add `CODECOV_TOKEN` to repository secrets

## Step 10: Announce Release

1. **GitHub Discussions**: Create announcement post
2. **Social Media**: Tweet/post about release (if applicable)
3. **Dev Communities**: Share on relevant forums/Discord/Slack
4. **Documentation Sites**: Submit to awesome lists

Example announcement:

```markdown
🎉 Arsenal MCP Server v0.1.0 is now available!

A production-ready MCP server that exposes Arsenal content (memories, rules, 
prompts, workflows, scripts) over the Model Context Protocol.

Features:
✅ 5 MCP tools for search, retrieval, and composition
✅ BM25 keyword search with SQLite FTS5
✅ DAG-based composition with variable substitution
✅ Pack system for content bundles
✅ File watching with hot-reload
✅ Comprehensive testing and documentation

Get started: https://github.com/arsenal-ecosystem/arsenal-mcp-server

npm install -g arsenal-mcp-server
```

## Verification Checklist

Before announcing publicly:

- [ ] All files committed and pushed
- [ ] CI passing on main branch
- [ ] Tests passing locally and on CI
- [ ] Documentation complete and accurate
- [ ] README has clear installation instructions
- [ ] License file present (MIT)
- [ ] CHANGELOG.md updated
- [ ] Security policy documented
- [ ] Contributing guidelines clear
- [ ] Code of conduct in place
- [ ] GitHub release created with notes
- [ ] npm package published (if applicable)
- [ ] Branch protection rules configured
- [ ] Issue templates working
- [ ] PR template working
- [ ] Dependabot enabled
- [ ] Security scanning enabled

## Maintenance Plan

### Regular Tasks

**Weekly:**
- Review and respond to issues
- Merge dependabot PRs
- Check CI status

**Monthly:**
- Review roadmap progress
- Update documentation
- Analyze metrics
- Plan next release

**Per Release:**
- Update CHANGELOG.md
- Bump version in package.json
- Create git tag
- Create GitHub release
- Publish to npm
- Announce release

## Support Channels

Set up support channels:
- GitHub Issues (bugs)
- GitHub Discussions (questions)
- Discord/Slack (community)
- Email (security/business)

## Success!

Your Arsenal MCP Server repository is now live! 🚀

Next steps:
1. Monitor first issues and PRs
2. Engage with early adopters
3. Gather feedback
4. Plan v0.2 features

---

**Repository URL**: https://github.com/arsenal-ecosystem/arsenal-mcp-server
**npm Package**: https://www.npmjs.com/package/arsenal-mcp-server
**Documentation**: https://github.com/arsenal-ecosystem/arsenal-mcp-server/tree/main/docs
