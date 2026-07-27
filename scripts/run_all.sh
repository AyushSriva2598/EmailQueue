#!/bin/bash
# scripts/run_all.sh — SOLUTION

set -e

PROJECT_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$PROJECT_ROOT"

echo "Starting Postgres + Redis..."
docker compose up -d

echo "Waiting for Postgres to accept connections..."
until docker compose exec -T postgres pg_isready -U postgres > /dev/null 2>&1; do
    sleep 1
done
echo "Postgres is ready."

echo "Starting Django server..."
python3 manage.py runserver > /tmp/django_server.log 2>&1 &
SERVER_PID=$!

echo "Starting dispatcher..."
python3 manage.py run_dispatcher > /tmp/dispatcher.log 2>&1 &
DISPATCHER_PID=$!

echo "Starting email worker..."
python3 manage.py run_worker > /tmp/worker.log 2>&1 &
WORKER_PID=$!

echo ""
echo "All processes running:"
echo "  Django server : PID $SERVER_PID   (log: /tmp/django_server.log)"
echo "  Dispatcher    : PID $DISPATCHER_PID   (log: /tmp/dispatcher.log)"
echo "  Worker        : PID $WORKER_PID   (log: /tmp/worker.log)"
echo ""
echo "Press Ctrl+C to stop everything."

trap "echo ''; echo 'Stopping...'; kill $SERVER_PID $DISPATCHER_PID $WORKER_PID 2>/dev/null; exit 0" SIGINT SIGTERM

wait