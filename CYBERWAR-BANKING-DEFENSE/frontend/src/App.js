import React from 'react';
import { BrowserRouter as Router, Routes, Route, Link } from 'react-router-dom';
import Dashboard from './components/Dashboard';
import InfrastructureMap from './components/InfrastructureMap';
import AttackPanel from './components/AttackPanel';
import DefensePanel from './components/DefensePanel';
import IncidentResponse from './components/IncidentResponse';
import RiskAnalysis from './components/RiskAnalysis';
import MultiplayerLobby from './components/MultiplayerLobby';
import GameSession from './components/GameSession';
import RegulatorDashboard from './components/RegulatorDashboard';
import InsuranceDashboard from './components/InsuranceDashboard';
import NetworkVisualization from './components/NetworkVisualization';
import './App.css';

function App() {
  return (
    <Router>
      <div className="App">
        <nav className="navbar">
          <div className="nav-container">
            <h1 className="nav-title">🛡️ Cyberwar Banking Defense</h1>
            <div className="nav-links">
              <Link to="/">Dashboard</Link>
              <Link to="/infrastructure">Infrastructure</Link>
              <Link to="/attacks">Attacks</Link>
              <Link to="/defense">Defense</Link>
              <Link to="/incidents">Incidents</Link>
              <Link to="/risk">Risk Analysis</Link>
              <Link to="/multiplayer">Multiplayer</Link>
              <Link to="/network">Network View</Link>
            </div>
          </div>
        </nav>
        <main className="main-content">
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/infrastructure" element={<InfrastructureMap />} />
            <Route path="/attacks" element={<AttackPanel />} />
            <Route path="/defense" element={<DefensePanel />} />
            <Route path="/incidents" element={<IncidentResponse />} />
            <Route path="/risk" element={<RiskAnalysis />} />
            <Route path="/multiplayer" element={<MultiplayerLobby />} />
            <Route path="/game/:sessionCode" element={<GameSession />} />
            <Route path="/network" element={<NetworkVisualization />} />
          </Routes>
        </main>
      </div>
    </Router>
  );
}

export default App;
