# Private Windows setup (verified 28 December 2026)

This is a locally running demo, not a hosted product. On Windows the existing system Node 26 was left unchanged. A separate official Node 24.24.0 Windows x64 portable ZIP was downloaded and SHA-256 verified against the official release, then expanded in a user-owned private folder. See [Node release](https://nodejs.org/en/blog/release/v24.24.0) and [n8n npm installation](https://docs.n8n.io/hosting/installation/npm/). Install only the pinned version under a separate user-level prefix, not globally:

```powershell
npm install --prefix <private-app-directory> --omit=dev --no-audit --no-fund n8n@2.50.20
```

Use the portable Node executable and its npm; the n8n package supports Node 20.19 through 24.x. The demo was launched with a manually started user process using these settings:

```text
N8N_USER_FOLDER=<private-persistent-data-folder>
N8N_HOST=127.0.0.1
N8N_LISTEN_ADDRESS=127.0.0.1
N8N_PORT=5678
N8N_PROTOCOL=http
WEBHOOK_URL=http://127.0.0.1:5678/
N8N_EDITOR_BASE_URL=http://127.0.0.1:5678/
GENERIC_TIMEZONE=Europe/London
N8N_DIAGNOSTICS_ENABLED=false
N8N_VERSION_NOTIFICATIONS_ENABLED=false
N8N_TEMPLATES_ENABLED=false
N8N_PERSONALIZATION_ENABLED=false
N8N_RUNNERS_BROKER_LISTEN_ADDRESS=127.0.0.1
N8N_BLOCK_ENV_ACCESS_IN_NODE=true
N8N_SECURE_COOKIE=false
```

The last option is for this HTTP loopback-only demo; do not use it for an externally accessible server. Complete n8n's initial owner setup and store the password outside any repository with restricted filesystem permissions. No credential values are included here.

Using the same local environment, import the exact JSON and publish only the specific resulting workflow ID. See [server CLI](https://docs.n8n.io/hosting/cli-commands/).

```sh
n8n import:workflow --input=n8n-property-intake.workflow.json
n8n export:workflow --all --output=local-export.json
n8n publish:workflow --id=<imported-workflow-id>
```

Check the imported nodes and connections against the source, then verify localhost health and port bindings. The actual listener check on Windows showed both 5678 and the internal broker 5679 bound to 127.0.0.1. On this instance the webhook is active only at localhost:

```powershell
Invoke-RestMethod http://127.0.0.1:5678/healthz
Get-NetTCPConnection -State Listen -LocalPort 5678,5679
Invoke-RestMethod -Method Post -Uri 'http://127.0.0.1:5678/webhook/kubera-property-intake' -ContentType 'application/json' -Body '{"postcode":"CR4 4NN"}'
```

See [actual execution evidence](executions-evidence.md). No autostart, system service, public tunnel or paid API was added. Manual launch is needed after shutdown unless the owner separately approves an autostart mechanism. The editor account and execution data are local; do not publish the database, credentials, logs, or private paths. No second workflow or production/client workload is verified.
