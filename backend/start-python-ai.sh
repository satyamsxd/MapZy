#!/bin/bash
cd "$(dirname "$0")"
echo "Starting MapZy AI Service..."
python3 -m uvicorn main:app --host 0.0.0.0 --port 8000 --reload