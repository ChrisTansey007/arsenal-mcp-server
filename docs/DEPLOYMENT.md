# Deployment Guide

## Deployment Options

### 1. Local Development

**Requirements:**
- Node.js 18+
- npm or yarn

**Steps:**
```bash
# Clone repository
git clone <repository-url>
cd arsenal-mcp-server

# Install dependencies
npm install

# Build
npm run build

# Run
npm start
```

### 2. Global Installation

**Install:**
```bash
npm install -g arsenal-mcp-server
```

**Run:**
```bash
arsenal-mcp
```

### 3. Systemd Service (Linux)

**Create service file:** `/etc/systemd/system/arsenal-mcp.service`

```ini
[Unit]
Description=Arsenal MCP Server
After=network.target

[Service]
Type=simple
ExecStart=/usr/local/bin/arsenal-mcp --ws :4972
Restart=on-failure
RestartSec=5
User=arsenal
Group=arsenal
Environment=ARSENAL_DIR=/home/arsenal/arsenals
Environment=NODE_ENV=production

# Security
NoNewPrivileges=true
PrivateTmp=true
ProtectSystem=strict
ProtectHome=true
ReadWritePaths=/home/arsenal/.arsenal

[Install]
WantedBy=multi-user.target
```

**Enable and start:**
```bash
sudo systemctl daemon-reload
sudo systemctl enable arsenal-mcp
sudo systemctl start arsenal-mcp
sudo systemctl status arsenal-mcp
```

**View logs:**
```bash
sudo journalctl -u arsenal-mcp -f
```

### 4. Docker

**Dockerfile:**
```dockerfile
FROM node:20-alpine

WORKDIR /app

# Copy package files
COPY package*.json ./

# Install dependencies
RUN npm ci --only=production

# Copy built files
COPY dist/ ./dist/

# Create data directory
RUN mkdir -p /data/arsenals /data/.arsenal && \
    chown -R node:node /data

USER node

ENV ARSENAL_DIR=/data/arsenals
ENV NODE_ENV=production

EXPOSE 4972

CMD ["node", "dist/main.js", "--ws", ":4972"]
```

**Build:**
```bash
docker build -t arsenal-mcp:latest .
```

**Run:**
```bash
docker run -d \
  --name arsenal-mcp \
  -v /path/to/arsenals:/data/arsenals:ro \
  -v arsenal-data:/data/.arsenal \
  -p 4972:4972 \
  arsenal-mcp:latest
```

### 5. Docker Compose

**docker-compose.yml:**
```yaml
version: '3.8'

services:
  arsenal-mcp:
    image: arsenal-mcp:latest
    container_name: arsenal-mcp
    restart: unless-stopped
    network_mode: host
    volumes:
      - ./data/arsenals:/data/arsenals:ro
      - arsenal-data:/data/.arsenal
    environment:
      - ARSENAL_DIR=/data/arsenals
      - ARSENAL_WS_PORT=4972
      - ARSENAL_INDEX_WATCH=true
      - NODE_ENV=production
    healthcheck:
      test: ["CMD", "node", "-e", "process.exit(0)"]
      interval: 30s
      timeout: 10s
      retries: 3

volumes:
  arsenal-data:
```

**Deploy:**
```bash
docker-compose up -d
docker-compose logs -f
```

## Production Considerations

### Security

**File Permissions:**
```bash
# Create dedicated user
sudo useradd -r -s /bin/false arsenal

# Set permissions
sudo chown -R arsenal:arsenal /path/to/arsenals
sudo chmod -R 755 /path/to/arsenals
```

**Firewall (if using WebSocket):**
```bash
# Allow WebSocket port
sudo ufw allow 4972/tcp
```

**Environment Variables:**
- Never commit sensitive config to version control
- Use environment-specific configs
- Rotate credentials regularly

### Performance Tuning

**Database:**
- Index stored in `~/.arsenal/index.db`
- Use SSD for better performance
- Monitor database size

**Memory:**
- Minimum: 512 MB RAM
- Recommended: 1 GB RAM for 10k+ items
- Cache size scales with item count

**CPU:**
- Minimal CPU usage in idle
- Peaks during index rebuild and search

### Monitoring

**Logs:**
```bash
# View structured logs
tail -f /path/to/logs/arsenal-mcp.log | jq

# Filter by level
tail -f arsenal-mcp.log | jq 'select(.level == "error")'
```

**Metrics:**
- `mcp_requests_total` - Total requests by method
- `mcp_request_duration_ms` - Request latency (p50, p95, p99)
- `index_hot_updates_total` - Hot index updates
- `search_mode_total` - Search mode distribution

### Backup & Recovery

**Backup:**
```bash
# Backup index database
cp ~/.arsenal/index.db ~/.arsenal/index.db.backup

# Backup arsenals content
tar -czf arsenals-backup.tar.gz ~/arsenals/
```

**Recovery:**
```bash
# Restore index (or just rebuild)
arsenal-mcp # Will auto-rebuild if missing

# Restore content
tar -xzf arsenals-backup.tar.gz -C ~/
```

## Upgrading

### Minor/Patch Updates

```bash
# Stop server
sudo systemctl stop arsenal-mcp  # or docker-compose down

# Update code
git pull origin main
npm install
npm run build

# Restart
sudo systemctl start arsenal-mcp  # or docker-compose up -d
```

### Major Updates

1. **Backup data** (see above)
2. **Review CHANGELOG** for breaking changes
3. **Test in staging** environment
4. **Update configuration** if needed
5. **Deploy** to production
6. **Verify** functionality

## Troubleshooting Deployment

### Server Won't Start

**Check logs:**
```bash
sudo journalctl -u arsenal-mcp -n 50
```

**Common issues:**
- Port already in use: `lsof -i :4972`
- Permission denied: Check user/group
- Config invalid: Validate JSON syntax

### High Memory Usage

**Check stats:**
```bash
# Process memory
ps aux | grep arsenal-mcp

# Database size
du -h ~/.arsenal/index.db
```

**Solutions:**
- Reduce cache size in config
- Rebuild index: `arsenal.index.rebuild`
- Restart service

### Slow Performance

**Diagnose:**
- Check database size
- Monitor search latency
- Review log timings

**Optimize:**
- Rebuild index
- Clear cache
- Reduce ignore patterns overhead

## Health Checks

### Manual Check

```bash
# Test server is responding
echo '{"jsonrpc":"2.0","id":1,"method":"arsenal.search","params":{"q":"test","limit":1}}' | arsenal-mcp
```

### Automated Monitoring

Use health check endpoint (if WebSocket mode):
```bash
curl http://localhost:4972/health
```

Or monitor logs for errors:
```bash
tail -f arsenal-mcp.log | grep ERROR
```

## Multi-Instance Deployment

For high availability:

1. **Shared Storage**: Use NFS/network storage for arsenals
2. **Separate Databases**: Each instance has own index (read-only arsenals)
3. **Load Balancer**: Route WebSocket connections

**Not recommended for v0.1** - stdio transport doesn't support clustering.

## Migration Guide

### From Other Systems

1. **Export content** to markdown files
2. **Add front-matter** with required fields
3. **Organize** into arsenals directory
4. **Test** with small subset first
5. **Deploy** full content

### Between Environments

Use same configuration and copy:
- Arsenals directory
- Configuration file
- (Optional) Index database

The server will rebuild index if needed.
