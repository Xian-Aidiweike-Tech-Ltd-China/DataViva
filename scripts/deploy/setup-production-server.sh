#!/bin/bash

set -euo pipefail

usage() {
  echo "Usage:"
  echo "  ./scripts/setup-production-server.sh --target /opt/dataviva \\" 
  echo "    [--site-name dataviva] [--server-name yourdomain.com] [--listen 80] [--proxy-config proxy-config.json] [--apply]"
  echo ""
  echo "Required:"
  echo "  --target             Deployment root directory (expects: <target>/current/dist)"
  echo ""
  echo "Optional:"
  echo "  --site-name          Nginx site name / config filename (default: dataviva)"
  echo "  --server-name        Nginx server_name (default: _)"
  echo "  --listen             Nginx listen port (default: 80)"
  echo "  --proxy-config       Proxy configuration file (default: proxy-config.json in script directory)"
  echo "  --apply              Apply nginx config (requires running as root via sudo)"
  echo ""
  echo "This script generates:"
  echo "  - <target>/{releases,shared} (if missing)"
  echo "  - <target>/shared/<site-name>.nginx.conf"
  echo ""
  echo "Then it prints the exact sudo commands to enable the Nginx site and reload nginx."
  exit 1
}

TARGET=""
SITE_NAME="dataviva"
SERVER_NAME="_"
LISTEN_PORT="80"
PROXY_CONFIG=""
APPLY=false

while [[ $# -gt 0 ]]; do
  case "$1" in
    --target)
      TARGET="$2"; shift 2;;
    --site-name)
      SITE_NAME="$2"; shift 2;;
    --server-name)
      SERVER_NAME="$2"; shift 2;;
    --listen)
      LISTEN_PORT="$2"; shift 2;;
    --proxy-config)
      PROXY_CONFIG="$2"; shift 2;;
    --apply)
      APPLY=true; shift;;
    --help|-h)
      usage;;
    *)
      echo "❌ Unknown option: $1"; usage;;
  esac
done

if [[ -z "$TARGET" ]]; then
  echo "❌ Missing required args."
  usage
fi

# Resolve proxy config file path
if [[ -z "$PROXY_CONFIG" ]]; then
  SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
  PROXY_CONFIG="$SCRIPT_DIR/proxy-config.json"
fi

# Function to generate nginx proxy configuration
generate_proxy_config() {
  local config_file="$1"
  
  if [[ ! -f "$config_file" ]]; then
    echo "# No proxy configuration found at $config_file"
    return
  fi
  
  # Check if jq is available for JSON parsing
  if command -v jq >/dev/null 2>&1; then
    echo "# Proxy configurations from $config_file"
    jq -r '.proxies[] | select(.enabled == true) | 
      "location " + .path + " {
    proxy_pass " + .target + ";
    proxy_set_header Host \$host;
    proxy_set_header X-Real-IP \$remote_addr;
    proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto \$scheme;
    " + (if .options.ws == true then "proxy_http_version 1.1;
    proxy_set_header Upgrade \$http_upgrade;
    proxy_set_header Connection \"upgrade\";
    " else "" end) + "
}"' "$config_file" 2>/dev/null || echo "# Error parsing proxy configuration"
  else
    echo "# Warning: jq not found. Install jq to parse proxy-config.json"
    echo "# Or manually add proxy configurations to the nginx config"
  fi
}

mkdir -p "$TARGET" "$TARGET/releases" "$TARGET/shared"

TIMESTAMP="$(date +%Y%m%d-%H%M%S)"
NGINX_CONF_FILE="$TARGET/shared/${SITE_NAME}.nginx.conf"
CURRENT_DIR="$TARGET/current"
DIST_DIR="$CURRENT_DIR/dist"
PUBLIC_DIR="$CURRENT_DIR/dist"

cat > "$NGINX_CONF_FILE" <<EOF
server {
  listen ${LISTEN_PORT};
  server_name ${SERVER_NAME};

  root ${DIST_DIR};
  index index.html;

  # Proxy configurations
$(generate_proxy_config "$PROXY_CONFIG")

  # Serve dashboard JSON and other public assets (deploy.sh places dashboard link under dist/)
  location ^~ /public/ {
    alias ${PUBLIC_DIR}/;
    try_files \$uri \$uri/ =404;
    add_header Cache-Control "no-cache, no-store, must-revalidate" always;
    add_header Pragma "no-cache" always;
    add_header Expires "0" always;
  }

  # SPA routing
  location / {
    try_files \$uri \$uri/ /index.html;
  }

  # Avoid caching JSON (schema/dashboard manifests)
  location ~* \.json$ {
    add_header Cache-Control "no-cache, no-store, must-revalidate" always;
    add_header Pragma "no-cache" always;
    add_header Expires "0" always;
  }
}
EOF

echo "✅ Generated: $NGINX_CONF_FILE"
echo "   Expecting dist at: $DIST_DIR"
echo "   Expecting public at: $PUBLIC_DIR"
echo "   Proxy config: $PROXY_CONFIG"
echo ""
echo "Next steps (run as root / with sudo):"
echo "  # Ensure nginx loads sites-enabled and conf.d in /etc/nginx/nginx.conf (inside http { }):"
echo "  #   include /etc/nginx/conf.d/*.conf;"
echo "  #   include /etc/nginx/sites-enabled/*;"
echo "  sudo mkdir -p /etc/nginx/sites-available /etc/nginx/sites-enabled"
echo "  sudo apt-get update && sudo apt-get install -y nginx"
echo "  sudo cp '$NGINX_CONF_FILE' /etc/nginx/sites-available/${SITE_NAME}"
echo "  sudo ln -sfn /etc/nginx/sites-available/${SITE_NAME} /etc/nginx/sites-enabled/${SITE_NAME}"
echo "  sudo nginx -t"
echo "  sudo systemctl reload nginx"
echo ""
echo "If you haven't deployed yet, run deploy.sh first to create <target>/current/dist:"
echo "  ./scripts/deploy.sh --target '$TARGET' --artifacts /path/to/artifacts --dashboard-path /path/to/dashboard-json"
echo ""
echo "Generated at: $TIMESTAMP";

if [[ "$APPLY" == "true" ]]; then
  if [[ "${EUID}" -ne 0 ]]; then
    echo "❌ --apply requires root. Re-run with: sudo ./scripts/setup-production-server.sh ... --apply"
    exit 1
  fi

  mkdir -p /etc/nginx/sites-available /etc/nginx/sites-enabled
  cp "$NGINX_CONF_FILE" "/etc/nginx/sites-available/${SITE_NAME}"
  ln -sfn "/etc/nginx/sites-available/${SITE_NAME}" "/etc/nginx/sites-enabled/${SITE_NAME}"
  nginx -t
  systemctl reload nginx
  echo "✅ Applied nginx site: ${SITE_NAME}"
fi
