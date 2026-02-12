@echo off
echo Setting up Cyberwar Banking Defense Platform...
echo.

echo Setting up backend...
cd backend
python -m venv venv
call venv\Scripts\activate
pip install -r requirements.txt
cd ..

echo.
echo Setting up frontend...
cd frontend
call npm install
cd ..

echo.
echo Setup complete!
echo.
echo To start the application:
echo 1. Open a terminal and run: cd backend && venv\Scripts\activate && python app.py
echo 2. Open another terminal and run: cd frontend && npm start
echo.
pause
