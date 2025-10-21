# Security Policy

## Supported Versions

We release patches for security vulnerabilities for the following versions:

| Version | Supported          |
| ------- | ------------------ |
| 0.1.x   | :white_check_mark: |

## Reporting a Vulnerability

**Please do not report security vulnerabilities through public GitHub issues.**

Instead, please report security vulnerabilities to:

- **Email**: security@arsenal-ecosystem.dev (or your preferred contact)
- **Subject**: "[SECURITY] Arsenal MCP Server - Brief Description"

Please include the following information:

1. **Type of vulnerability**
2. **Full description** of the vulnerability
3. **Steps to reproduce** the issue
4. **Potential impact** assessment
5. **Suggested fix** (if you have one)
6. **Your contact information** for follow-up

### What to Expect

- **Acknowledgment**: We'll acknowledge receipt within 48 hours
- **Initial Assessment**: We'll provide an initial assessment within 5 business days
- **Updates**: We'll keep you informed of progress
- **Disclosure**: We'll work with you on coordinated disclosure

## Security Considerations

### Configuration Security

**Sensitive Information:**
- Never commit configuration files with sensitive data to version control
- Use environment variables for credentials
- Mark sensitive variables as `secure: true` in Arsenal items

**File Permissions:**
```bash
# Secure arsenals directory
chmod 755 ~/arsenals
chmod 644 ~/arsenals/**/*.md

# Secure config file
chmod 600 ~/.arsenal/config.json

# Secure database
chmod 600 ~/.arsenal/index.db
```

### Variable Redaction

The server automatically redacts variables marked as `secure: true` from logs:

```markdown
---
vars:
  - name: api_key
    required: true
    secure: true  # Will be redacted in logs
---
```

### Script Execution Safety

Scripts marked as `dangerous: true` should be reviewed carefully:

```bash
#---
#dangerous: true
#---
#!/bin/bash
# This script has elevated privileges
```

**Best Practices:**
- Review all scripts before indexing
- Use `dangerous: true` flag for destructive operations
- Implement approval workflows for dangerous scripts
- Run server with minimal permissions

### Network Security

**Stdio Transport (v0.1):**
- No network exposure by default
- Communication over stdin/stdout only
- Inherits security from parent process

**WebSocket Transport (v0.2+):**
- Bind to localhost by default: `127.0.0.1:4972`
- Use firewall rules to restrict access
- Consider TLS/SSL for production
- Implement authentication/authorization

### Dependency Security

We use automated tools to monitor dependencies:

- **npm audit**: Run regularly
- **Dependabot**: Automatic security updates
- **Snyk**: Vulnerability scanning

**Check dependencies:**
```bash
npm audit
npm audit fix
```

### Data Security

**Index Database:**
- Contains full-text of all Arsenal items
- Stored at `~/.arsenal/index.db`
- Backup and encrypt if needed
- Use file system permissions to restrict access

**Logs:**
- Structured JSON logs with automatic redaction
- Variables marked `secure: true` are redacted
- Review log retention policies
- Secure log storage location

### Deployment Security

**Production Hardening:**

1. **Run as non-privileged user:**
   ```bash
   useradd -r -s /bin/false arsenal
   ```

2. **Use systemd security features:**
   ```ini
   [Service]
   NoNewPrivileges=true
   PrivateTmp=true
   ProtectSystem=strict
   ProtectHome=true
   ReadWritePaths=/home/arsenal/.arsenal
   ```

3. **Docker security:**
   ```dockerfile
   USER node
   # Use read-only root filesystem
   # Drop capabilities
   ```

4. **Network isolation:**
   - Use Docker networks
   - Firewall rules
   - VPN/private networks

### Input Validation

All user inputs are validated:

- **Front-matter**: Parsed with schema validation
- **Search queries**: Sanitized for FTS5
- **Variable substitution**: Type-checked
- **File paths**: Restricted to arsenalsDir

### Rate Limiting

Consider implementing rate limiting for production:

```typescript
// Example: Limit requests per minute
const rateLimit = {
  windowMs: 60000,
  max: 100
};
```

## Known Security Considerations

### v0.1 Limitations

1. **No Authentication**: Stdio transport trusts parent process
2. **No Authorization**: All indexed content is accessible
3. **No Rate Limiting**: Can be overwhelmed with requests
4. **No Request Validation**: Malformed requests may cause errors

These will be addressed in future versions.

### Threat Model

**In Scope:**
- Configuration injection
- Path traversal in file loading
- SQL injection in search queries
- DoS via resource exhaustion
- Information disclosure via logs

**Out of Scope (v0.1):**
- Network-based attacks (no network exposure)
- Multi-tenancy (single-user design)
- Authentication bypass (no authentication)

## Security Best Practices

### For Users

1. **Review Arsenal Content:**
   - Audit all scripts before indexing
   - Check for sensitive information in items
   - Use `secure: true` for sensitive variables

2. **Secure Configuration:**
   - Store config files securely
   - Use environment variables for secrets
   - Restrict file permissions

3. **Monitor Logs:**
   - Review logs for suspicious activity
   - Set up log rotation
   - Secure log storage

4. **Keep Updated:**
   - Subscribe to security advisories
   - Update dependencies regularly
   - Apply patches promptly

### For Developers

1. **Input Validation:**
   - Validate all user inputs
   - Sanitize data before database queries
   - Use parameterized queries

2. **Error Handling:**
   - Don't leak sensitive info in errors
   - Log security events
   - Fail securely

3. **Testing:**
   - Write security tests
   - Test edge cases
   - Fuzz inputs

4. **Code Review:**
   - Review all security-relevant changes
   - Check for common vulnerabilities
   - Use static analysis tools

## Security Updates

Security updates will be released as patch versions (e.g., 0.1.1) and announced via:

- GitHub Security Advisories
- CHANGELOG.md
- Release notes
- npm security advisory

## Acknowledgments

We appreciate security researchers who responsibly disclose vulnerabilities. Contributors will be acknowledged in release notes (with permission).

## Contact

For security concerns: security@arsenal-ecosystem.dev

For general questions: Use GitHub Discussions or Issues (for non-security topics)

---

Last updated: October 19, 2025
