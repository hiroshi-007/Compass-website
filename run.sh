#!/bin/bash
cd /home/claude/site2
if ! curl -s -o /dev/null http://127.0.0.1:5174/; then
  setsid nohup npx vite --host 127.0.0.1 --port 5174 > /tmp/vite2.log 2>&1 &
  sleep 3
fi
