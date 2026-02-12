import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import io from 'socket.io-client';
import { getGameSession, getScores } from '../services/api';
import Dashboard from './Dashboard';
import AttackPanel from './AttackPanel';
import DefensePanel from './DefensePanel';
import IncidentResponse from './IncidentResponse';

const GameSession = () => {
  const { sessionCode } = useParams();
  const [gameSession, setGameSession] = useState(null);
  const [socket, setSocket] = useState(null);
  const [scores, setScores] = useState([]);
  const [currentView, setCurrentView] = useState('dashboard');

  useEffect(() => {
    const newSocket = io('http://localhost:5000');
    setSocket(newSocket);

    newSocket.emit('join_game', { session_code: sessionCode });

    newSocket.on('round_started', (data) => {
      loadGameSession();
    });

    newSocket.on('new_attack', (data) => {
      loadGameSession();
    });

    newSocket.on('new_incident', (data) => {
      loadGameSession();
    });

    newSocket.on('game_completed', () => {
      loadScores();
    });

    loadGameSession();
    loadScores();

    return () => newSocket.close();
  }, [sessionCode]);

  const loadGameSession = async () => {
    try {
      const response = await getGameSession(sessionCode);
      setGameSession(response.data);
    } catch (error) {
      console.error('Error loading game session:', error);
    }
  };

  const loadScores = async () => {
    try {
      const response = await getScores(sessionCode);
      setScores(response.data.scores);
    } catch (error) {
      console.error('Error loading scores:', error);
    }
  };

  if (!gameSession) {
    return <div className="card">Loading game session...</div>;
  }

  return (
    <div>
      <div className="card" style={{ marginBottom: '1rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <h2>Game Session: {sessionCode}</h2>
            <p>Round {gameSession.current_round} of {gameSession.max_rounds}</p>
          </div>
          <div>
            <button className="button" onClick={loadScores}>Refresh Scores</button>
          </div>
        </div>
      </div>

      {scores.length > 0 && (
        <div className="card" style={{ marginBottom: '1rem' }}>
          <h3>Current Scores</h3>
          <div className="grid">
            {scores.map(score => (
              <div key={score.player_id} className="stat-card">
                <h3>{score.player_name}</h3>
                <div className="value">{score.score.toFixed(1)}</div>
                <p style={{ fontSize: '0.9rem', opacity: 0.9 }}>{score.role}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      <div style={{ marginBottom: '1rem' }}>
        <button className="button" onClick={() => setCurrentView('dashboard')}>Dashboard</button>
        <button className="button" onClick={() => setCurrentView('attacks')}>Attacks</button>
        <button className="button" onClick={() => setCurrentView('defense')}>Defense</button>
        <button className="button" onClick={() => setCurrentView('incidents')}>Incidents</button>
      </div>

      {currentView === 'dashboard' && <Dashboard />}
      {currentView === 'attacks' && <AttackPanel />}
      {currentView === 'defense' && <DefensePanel />}
      {currentView === 'incidents' && <IncidentResponse />}
    </div>
  );
};

export default GameSession;
