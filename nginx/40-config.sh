#!/bin/sh
set -e

TEMPLATE=/usr/share/nginx/html/config.js.template
OUTPUT=/usr/share/nginx/html/config.js

if [ -f "$TEMPLATE" ]; then
  envsubst '${SUPPORT_PHONE}' < "$TEMPLATE" > "$OUTPUT"
fi
