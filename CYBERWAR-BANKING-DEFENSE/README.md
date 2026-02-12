# 🛡️ Cyberwar Banking Defense – Cybersecurity Simulation Platform

A comprehensive **multiplayer** web-based cybersecurity defense simulation platform for financial institutions (BFSI). This application simulates real-world cyber attacks on a bank's digital infrastructure and allows users to allocate security defenses, respond to incidents, and analyze systemic cyber risk.

**Now with full multiplayer support, 5 player roles, 6 attack types, round-based gameplay, and real-time WebSocket synchronization!**

## 🎯 Features

### Core Features
- **Interactive Dashboards**: Real-time security posture monitoring
- **Bank Infrastructure Map**: Visual representation of critical banking systems
- **Network Visualization**: Interactive D3.js network diagram with attack paths
- **Attack Simulation**: Simulate 6 attack types with unique mechanics
- **Defense Allocation**: Allocate cybersecurity budgets with diminishing returns
- **Incident Response**: Multiple response strategies with cost implications
- **Risk & Cost Analysis**: Comprehensive financial impact analysis and ROI calculations

### Multiplayer Features
- **Real-time Multiplayer**: 2-5 players via WebSocket
- **5 Player Roles**: CISO, Red Team, Regulator, Insurance Provider, Critical Infrastructure Officer
- **Round-Based Gameplay**: 5-8 rounds per game (configurable)
- **Scoring System**: Role-specific scoring algorithms
- **Game Sessions**: Create/join games with unique session codes
- **Live Synchronization**: Real-time updates across all players

### Attack Types
1. **DDoS Attack** - Volumetric flooding
2. **Ransomware Attack** - Data encryption and ransom
3. **Data Breach** - Customer data exfiltration
4. **Supply Chain Attack** - Vendor compromise (affects multiple assets)
5. **Insider Threat** - Employee sabotage (high success, low detection)
6. **Infrastructure Sabotage** - Physical + cyber hybrid

### Scenario Library
- 6 pre-configured scenarios with varying difficulty
- Customizable attack frequency and special conditions
- Scenario-specific budgets and constraints

## 🛠️ Tech Stack

- **Frontend**: React 18 with React Router, Socket.IO Client, D3.js
- **Backend**: Flask with Flask-SocketIO (Python)
- **Database**: SQLite (can be upgraded to PostgreSQL/MySQL)
- **Real-time**: WebSocket support via Flask-SocketIO
- **Charts**: Recharts for data visualization
- **Network Visualization**: D3.js force-directed graphs
- **Styling**: Modern CSS with gradient backgrounds

## 📋 Prerequisites

- Python 3.8+
- Node.js 16+ and npm
- pip (Python package manager)

## 🚀 Installation & Setup

### Backend Setup

1. Navigate to the backend directory:
```bash
cd backend
```

2. Create a virtual environment (recommended):
```bash
python -m venv venv
```

3. Activate the virtual environment:
   - On Windows:
   ```bash
   venv\Scripts\activate
   ```
   - On macOS/Linux:
   ```bash
   source venv/bin/activate
   ```

4. Install dependencies:
```bash
pip install -r requirements.txt
```

5. Run the Flask server:
```bash
python app.py
```

The backend API will be available at `http://localhost:5000`

### Frontend Setup

1. Open a new terminal and navigate to the frontend directory:
```bash
cd frontend
```

2. Install dependencies:
```bash
npm install
```

3. Start the React development server:
```bash
npm start
```

The frontend will be available at `http://localhost:3000`

## 📖 Usage Guide

### 1. Dashboard
- View overall security posture score
- Monitor active threats and incidents
- Check risk level (Low/Medium/High)
- Review financial impact (losses avoided vs incurred)

### 2. Infrastructure Map
- Visualize all bank assets
- View criticality, exposure, security level, and data sensitivity for each asset
- Click on assets to see detailed information

### 3. Attack Simulation
- Select attack type (DDoS, Ransomware, Data Breach)
- Choose target asset
- Set attacker skill level
- Launch attack and progress through stages (recon → exploit → impact)

### 4. Defense Allocation
- Allocate annual cybersecurity budget across:
  - **Prevention**: Firewalls, access control
  - **Detection**: SIEM, monitoring
  - **Response**: Incident response team
  - **Recovery**: Backups, disaster recovery
  - **Training**: Employee awareness
- View defense strength calculation with diminishing returns

### 5. Incident Response
- Monitor active incidents
- Respond with different strategies:
  - **Contain**: Isolate threat quickly
  - **Recover from Backup**: Faster but may lose recent data
  - **Rebuild**: Slower but clean restoration
- View incident timeline and costs

### 6. Risk Analysis
- Analyze attack success rates
- Review incident cost breakdowns
- Calculate ROI of security investments
- View comprehensive financial impact

## 🎮 Simulation Logic

### Attack Success Calculation
Attack success probability depends on:
- Asset exposure level
- Attacker skill level
- Defense strength
- Asset security level

### Defense Effectiveness
Defense strength uses diminishing returns:
- Higher investments provide less marginal benefit
- Balanced allocation across categories is optimal
- Formula: `sqrt(percentage/100) * 100` with weighted categories

### Incident Cost Model
Total incident cost includes:
- **Business Interruption**: Based on downtime and asset value
- **Recovery Cost**: Based on asset criticality
- **Regulatory Fine**: Based on data sensitivity
- **Reputation Damage**: Based on criticality and data sensitivity

## 📁 Project Structure

```
.
├── backend/
│   ├── app.py              # Flask application and API
│   ├── requirements.txt    # Python dependencies
│   └── cyberwar_banking.db # SQLite database (created on first run)
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── components/     # React components
│   │   │   ├── Dashboard.js
│   │   │   ├── InfrastructureMap.js
│   │   │   ├── AttackPanel.js
│   │   │   ├── DefensePanel.js
│   │   │   ├── IncidentResponse.js
│   │   │   └── RiskAnalysis.js
│   │   ├── services/
│   │   │   └── api.js      # API service layer
│   │   ├── App.js
│   │   ├── App.css
│   │   ├── index.js
│   │   └── index.css
│   └── package.json
└── README.md
```

## 🔒 Security Note

This is a **simulation platform only**. It does not use real hacking tools or perform actual attacks. All attack simulations are mathematical calculations based on configured parameters.

## 🎓 Learning Outcomes

The platform demonstrates:
- Cybersecurity strategy in banking environments
- Trade-offs between security spending and risk
- Incident response decision-making under pressure
- Systemic cyber risk awareness
- Financial impact of cyber incidents

## 🔧 Configuration

### Changing Database
To use PostgreSQL or MySQL instead of SQLite, update the `SQLALCHEMY_DATABASE_URI` in `backend/app.py`:

```python
# PostgreSQL example
app.config['SQLALCHEMY_DATABASE_URI'] = 'postgresql://user:password@localhost/cyberwar_banking'

# MySQL example
app.config['SQLALCHEMY_DATABASE_URI'] = 'mysql://user:password@localhost/cyberwar_banking'
```

### API URL Configuration
If running the frontend on a different port or the backend on a different host, update the API URL in `frontend/src/services/api.js`:

```javascript
const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';
```

## 🐛 Troubleshooting

### Backend Issues
- Ensure Python 3.8+ is installed
- Check that all dependencies are installed: `pip install -r requirements.txt`
- Verify the database file is created in the backend directory

### Frontend Issues
- Clear node_modules and reinstall: `rm -rf node_modules && npm install`
- Check that the backend is running on port 5000
- Verify CORS is enabled (already configured in the Flask app)

### Database Issues
- Delete `cyberwar_banking.db` to reset the database
- The app will recreate default assets on next run

## 📝 License

This project is for educational and simulation purposes.

## 🤝 Contributing

This is a demonstration project. Feel free to extend it with additional features:
- Additional attack types
- More sophisticated defense models
- Multi-user support
- Historical data analysis
- Export reports

---

**Built for BFSI Cybersecurity Training and Simulation**
