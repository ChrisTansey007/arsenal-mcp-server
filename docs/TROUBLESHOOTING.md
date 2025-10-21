# Troubleshooting Guide

## Common Issues

### Server Won't Start

#### Symptom
```
Error: Cannot find module './config.js'
```

**Solution:**
```bash
# Rebuild the project
npm run build
```

#### Symptom
```
Error: ENOENT: no such file or directory, open '~/.arsenal/config.json'
```

**Solution:**
Create configuration file or use environment variables:
```bash
export ARSENAL_DIR=~/arsenals
arsenal-mcp
```

#### Symptom
```
Error: EACCES: permission denied, open '/root/.arsenal/index.db'
```

**Solution:**
```bash
# Fix permissions
chmod 755 ~/.arsenal
chmod 644 ~/.arsenal/index.db

# Or run as correct user
sudo -u arsenal arsenal-mcp
```

### Index Issues

#### Empty Search Results

**Possible Causes:**
1. Index not built
2. Wrong arsenals directory
3. Files not matching expected format

**Solution:**
```bash
# Check index stats
ls -lh ~/.arsenal/index.db

# Rebuild index
# Use arsenal.index.rebuild tool or delete and restart
rm ~/.arsenal/index.db
arsenal-mcp  # Will rebuild on startup
```

#### Files Not Being Indexed

**Check:**
1. File extension (`.md` or `.sh` only)
2. Front-matter format
3. Ignore patterns in config

**Debug:**
```bash
# Check logs for parse errors
tail -f ~/.arsenal/arsenal-mcp.log | grep error

# Test front-matter manually
cat your-file.md | head -n 20
```

**Common Front-Matter Mistakes:**
```markdown
# ❌ Wrong
-id: test
type: memory
-

# ✅ Correct
---
id: test
type: memory
---
```

### Search Not Finding Items

#### Symptom
Search returns empty or unexpected results

**Solutions:**

1. **Check query syntax:**
   - FTS5 uses OR by default
   - Use quotes for phrases: `"exact match"`
   - Use AND for all terms: `term1 AND term2`

2. **Verify item tags:**
   ```json
   {
     "q": "test",
     "tags": ["nonexistent"]  // Will return nothing
   }
   ```

3. **Rebuild search index:**
   ```bash
   rm ~/.arsenal/index.db
   arsenal-mcp
   ```

### Composition Issues

#### Missing Required Variables

**Error:**
```
Error: Required variables not supplied: repo, ticket
```

**Solution:**
Provide all required variables:
```json
{
  "ids": ["prm.changelog"],
  "vars": {
    "repo": "my-repo",
    "ticket": "TKT-123"
  }
}
```

#### Cycle Detected

**Error:**
```
Error: Cycle detected in merge dependencies: prm.a
```

**Solution:**
Remove circular dependency:
```markdown
# prm.a.md merges prm.b
# prm.b.md merges prm.a
# ❌ This creates a cycle!

# Fix: Remove one of the merge dependencies
```

#### Truncated Output

**Symptom:**
Composed body ends with `...`

**Explanation:**
Content exceeded `maxTokens` limit

**Solution:**
```json
{
  "ids": ["prm.test"],
  "maxTokens": 5000,  // Increase limit
  "summarize": true    // Or enable summarization (v0.3+)
}
```

### Pack Loading Issues

#### Pack Not Found

**Error:**
```
Error: Pack not found: onboarding
```

**Solution:**
```bash
# Check pack exists
ls ~/arsenals/packs/onboarding.yml

# Verify config arsenalsDir
cat ~/.arsenal/config.json | grep arsenalsDir
```

#### Invalid Pack Format

**Error:**
```
Error: Invalid pack file: missing or invalid "include" array
```

**Solution:**
```yaml
# ❌ Wrong
items:
  - mem.test

# ✅ Correct
include:
  - mem.test
  - rule.style
```

### Performance Issues

#### Slow Searches

**Diagnosis:**
```bash
# Check index size
du -h ~/.arsenal/index.db

# Check item count
sqlite3 ~/.arsenal/index.db "SELECT COUNT(*) FROM items;"
```

**Solutions:**
1. **Rebuild index:**
   ```bash
   rm ~/.arsenal/index.db
   arsenal-mcp
   ```

2. **Reduce item count** - Archive old items

3. **Use more specific queries** - Add filters

#### High Memory Usage

**Check memory:**
```bash
ps aux | grep arsenal-mcp
```

**Solutions:**
1. **Reduce cache size** in config:
   ```json
   {
     "cache": {
       "maxSize": 50  // Default 100
     }
   }
   ```

2. **Restart server** periodically

3. **Upgrade hardware** for large deployments

### File Watcher Issues

#### Changes Not Detected

**Symptom:**
File changes don't trigger index updates

**Solutions:**

1. **Check watch enabled:**
   ```json
   {
     "index": {
       "watch": true  // Must be true
     }
   }
   ```

2. **Check ignore patterns:**
   ```json
   {
     "index": {
       "ignore": ["**/.git/**"]  // Shouldn't match your files
     }
   }
   ```

3. **Check file system:**
   - Some network filesystems don't support watching
   - Docker volumes may need special config

4. **Manual rebuild:**
   ```json
   {
     "name": "arsenal.index.rebuild",
     "arguments": {"full": true}
   }
   ```

### Integration Issues

#### MCP Client Can't Connect

**Check:**
1. Server is running: `ps aux | grep arsenal-mcp`
2. Stdio transport enabled (default)
3. Client using correct protocol

**Debug:**
```bash
# Test server manually
echo '{"jsonrpc":"2.0","id":1,"method":"arsenal.search","params":{"q":"test","limit":1}}' | arsenal-mcp
```

#### WebSocket Connection Failed (v0.2+)

**Check:**
1. Port not blocked: `telnet localhost 4972`
2. Firewall rules: `sudo ufw status`
3. Server logs: `journalctl -u arsenal-mcp -f`

### Logging & Debugging

#### Enable Debug Logging

```bash
LOG_LEVEL=debug arsenal-mcp
```

#### View Structured Logs

```bash
# Pretty print JSON logs
tail -f arsenal-mcp.log | jq

# Filter by method
tail -f arsenal-mcp.log | jq 'select(.method == "arsenal.search")'

# Show only errors
tail -f arsenal-mcp.log | jq 'select(.level == "error")'
```

#### Trace Request Flow

```bash
# Enable trace logging
LOG_LEVEL=trace arsenal-mcp 2>&1 | tee debug.log

# Search for specific request ID
grep '"id":123' debug.log | jq
```

## Error Code Reference

| Code | Error | Meaning | Solution |
|------|-------|---------|----------|
| -32700 | Parse Error | Invalid JSON | Check request format |
| -32600 | Invalid Request | Malformed JSON-RPC | Verify jsonrpc: "2.0" |
| -32601 | Method Not Found | Unknown tool | Check tool name spelling |
| -32602 | Invalid Params | Wrong parameters | Verify required params |
| 1001 | Not Found | Item/pack missing | Check ID exists |
| 1002 | Missing Variables | Required var not provided | Add missing variables |
| 1003 | Index Busy | Rebuild in progress | Wait and retry |

## Getting Help

### Collect Debug Information

```bash
# System info
node --version
npm --version
uname -a

# Config
cat ~/.arsenal/config.json

# Index stats
sqlite3 ~/.arsenal/index.db "SELECT type, COUNT(*) FROM items GROUP BY type;"

# Recent logs
tail -n 100 arsenal-mcp.log
```

### Report Issues

Include:
1. Arsenal MCP Server version
2. Node.js version
3. Operating system
4. Configuration (redact sensitive data)
5. Error logs
6. Steps to reproduce

### Community Support

- GitHub Issues: [repository-url]/issues
- Documentation: [docs-url]
- Examples: `samples/` directory

## Quick Fixes

### Reset Everything

```bash
# Stop server
sudo systemctl stop arsenal-mcp  # or Ctrl+C

# Clear data
rm -rf ~/.arsenal/

# Restart
arsenal-mcp
```

### Verify Installation

```bash
# Check command exists
which arsenal-mcp

# Check can run
arsenal-mcp --help

# Check can access arsenals
ls ~/arsenals/

# Test search
echo '{"jsonrpc":"2.0","id":1,"method":"arsenal.search","params":{"q":"test","limit":1}}' | arsenal-mcp
```

### Performance Baseline

Expected performance for 5000 items:
- Index rebuild: ~2-5 seconds
- Search (cold): < 800ms P95
- Search (cached): < 150ms P95
- Compose (10 items): < 300ms
- Get by ID: < 5ms

If significantly slower, investigate index corruption or hardware issues.
