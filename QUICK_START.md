# Quick Start - Publish Arsenal MCP Server

Choose your platform and run the setup script:

## Windows (PowerShell)

```powershell
# Run the setup script
.\setup-repo.ps1
```

## Linux/macOS (Bash)

```bash
# Make script executable
chmod +x setup-repo.sh

# Run the setup script
./setup-repo.sh
```

## Manual Steps (Any Platform)

If you prefer to run commands manually:

### 1. Initialize Git

```bash
cd arsenal-mcp-server
git init
git add .
git commit -m "feat: initial release of Arsenal MCP Server v0.1.0"
git branch -M main
```

### 2. Create Tag

```bash
git tag -a v0.1.0 -m "Release v0.1.0 - Initial MVP"
```

### 3. Create GitHub Repository

**Option A: Using GitHub CLI**

```bash
gh repo create arsenal-ecosystem/arsenal-mcp-server \
  --public \
  --source=. \
  --remote=origin \
  --description="MCP server to expose Arsenal content over the Model Context Protocol"
```

**Option B: Manual**

1. Go to https://github.com/organizations/arsenal-ecosystem/repositories/new
2. Create repository named `arsenal-mcp-server`
3. Don't initialize with README
4. Then run:

```bash
git remote add origin https://github.com/arsenal-ecosystem/arsenal-mcp-server.git
```

### 4. Push Code

```bash
git push -u origin main
git push origin v0.1.0
```

### 5. Create Release

```bash
gh release create v0.1.0 \
  --title "v0.1.0 - Initial Release 🎉" \
  --notes-file CHANGELOG.md \
  --latest
```

## After Publishing

1. **Configure Repository Settings**
   - Enable branch protection on `main`
   - Enable Dependabot alerts
   - Enable security scanning
   - Set up required status checks

2. **Optional: Publish to npm**
   ```bash
   npm login
   npm publish
   ```

3. **Announce the Release**
   - Create announcement in GitHub Discussions
   - Share on social media
   - Update Arsenal ecosystem documentation

## Verification

Check that everything is set up correctly:

```bash
# Verify git status
git status

# Verify remote
git remote -v

# Verify tags
git tag -l

# Check GitHub repository (if created)
gh repo view arsenal-ecosystem/arsenal-mcp-server
```

## Need Help?

See detailed instructions in:
- **SETUP_REPOSITORY.md** - Complete setup guide
- **REPOSITORY_READY.md** - Readiness checklist
- **CONTRIBUTING.md** - Development guidelines

---

**Ready to publish? Run the setup script for your platform!**
