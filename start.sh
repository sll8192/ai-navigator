#!/bin/bash

PROJECT_DIR="$(cd "$(dirname "$0")" && pwd)"
BACKEND_DIR="$PROJECT_DIR/backend"
FRONTEND_DIR="$PROJECT_DIR/frontend"

echo "Starting AI Navigator..."

# Kill existing processes
lsof -ti:3001 | xargs kill -9 2>/dev/null
lsof -ti:5174 | xargs kill -9 2>/dev/null
sleep 1

# Start backend
cd "$BACKEND_DIR"
unset PYTHONHOME
/usr/bin/python3 server.py &
BACKEND_PID=$!
echo "Backend (PID: $BACKEND_PID) at http://localhost:3001"

sleep 2

# Check backend
if curl -s http://localhost:3001/api/home > /dev/null 2>&1; then
    echo "Backend OK"
else
    echo "Backend failed to start!"
    echo "Try: cd $BACKEND_DIR && /usr/bin/python3 server.py"
fi

# Start frontend
cd "$FRONTEND_DIR"
npx vite --port 5174 --host 0.0.0.0 &
FRONTEND_PID=$!
echo "Frontend (PID: $FRONTEND_PID) at http://localhost:5174"

echo ""
echo "AI Navigator is running!"
echo "  Frontend: http://localhost:5174"
echo "  Backend:  http://localhost:3001"
echo ""
echo "Press Ctrl+C to stop all services"

# Wait for interrupt
trap "kill $BACKEND_PID $FRONTEND_PID 2>/dev/null; echo 'Stopped.'" EXIT
wait
