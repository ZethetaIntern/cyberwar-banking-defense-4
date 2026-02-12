#!/bin/bash

echo "Setting up Cyberwar Banking Defense Platform..."
echo

echo "Setting up backend..."
cd backend
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
cd ..

echo
echo "Setting up frontend..."
cd frontend
npm install
cd ..

echo
echo "Setup complete!"
echo
echo "To start the application:"
echo "1. Open a terminal and run: cd backend && source venv/bin/activate && python app.py"
echo "2. Open another terminal and run: cd frontend && npm start"
echo
