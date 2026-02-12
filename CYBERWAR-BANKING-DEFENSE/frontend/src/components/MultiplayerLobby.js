import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { createGameSession, joinGame, getGameSession } from '../services/api';
import io from 'socket.io-client';

const MultiplayerLobby = () => {
  const [sessionCode, setSessionCode] = useState('');
  const [playerName, setPlayerName] = useState('');
  const [selectedRole, setSelectedRole] = useState('CISO');
  const [gameSession, setGameSession] = useState(null);
  const [socket, setSocket] = useState(null);
  const navigate = useNavigate();

  const roles = [
    { value: 'CISO', label: 'Bank CISO', description: 'Defend infrastructure, allocate budget' },
    { value: 'RedTeam', label: 'Red Team', description: 'Launch attacks, exploit vulnerabilities' },
    { value: 'Regulator', label: 'Regulator', description: 'Enforce compliance, issue fines' },
    { value: 'InsuranceProvider', label: 'Insurance Provider', description: 'Manage policies, process claims' },
    { value: 'CriticalInfrastructure', label: 'Critical Infrastructure Officer', description: 'Protect national payment systems' }
  ];

  useEffect(() => {
    const newSocket = io('http://localhost:5000');
    setSocket(newSocket);

    newSocket.on('player_joined', (data) => {
      loadGameSession();
    });

    newSocket.on('game_started', (data) => {
      navigate(`/game/${sessionCode}`);
    });

    return () => newSocket.close();
  }, [sessionCode, navigate]);

  const loadGameSession = async () => {
    if (sessionCode) {
      try {
        const response = await getGameSession(sessionCode);
        setGameSession(response.data);
      } catch (error) {
        console.error('Error loading game session:', error);
      }
    }
  };

  const handleCreateGame = async () => {
    try {
      const response = await createGameSession({ max_rounds: 8, difficulty: 'Medium' });
      setSessionCode(response.data.session_code);
      setGameSession({ ...response.data, players: [] });
    } catch (error) {
      console.error('Error creating game:', error);
      alert('Failed to create game session');
    }
  };

  const handleJoinGame = async () => {
    if (!sessionCode || !playerName) {
      alert('Please enter session code and player name');
      return;
    }

    try {
      const response = await joinGame(sessionCode, {
        player_name: playerName,
        role: selectedRole,
        socket_id: socket?.id
      });
      
      if (socket) {
        socket.emit('join_game', {
          session_code: sessionCode,
          player_id: response.data.player_id
        });
      }
      
      loadGameSession();
    } catch (error) {
      console.error('Error joining game:', error);
      alert(error.response?.data?.error || 'Failed to join game');
    }
  };

  const handleStartGame = async () => {
    if (socket && sessionCode) {
      socket.emit('player_ready', { player_id: gameSession?.players[0]?.id });
      // In real implementation, all players need to be ready
      alert('Waiting for all players to be ready...');
    }
  };

  return (
    <div>
      <div className="card">
        <h1>Multiplayer Game Lobby</h1>
        
        {!sessionCode ? (
          <div>
            <button className="button" onClick={handleCreateGame} style={{ marginBottom: '1rem' }}>
              Create New Game
            </button>
            <div className="input-group">
              <label>Or Join Existing Game</label>
              <input
                type="text"
                placeholder="Enter Session Code"
                value={sessionCode}
                onChange={(e) => setSessionCode(e.target.value.toUpperCase())}
                maxLength={6}
                style={{ textTransform: 'uppercase' }}
              />
            </div>
          </div>
        ) : (
          <div>
            <div style={{ marginBottom: '1.5rem', padding: '1rem', background: '#f8f9fa', borderRadius: '8px' }}>
              <h3>Session Code: <strong>{sessionCode}</strong></h3>
              <p>Share this code with other players to join</p>
            </div>

            {!gameSession?.players?.some(p => p.name === playerName) && (
              <div style={{ marginBottom: '1.5rem' }}>
                <div className="input-group">
                  <label>Your Name</label>
                  <input
                    type="text"
                    value={playerName}
                    onChange={(e) => setPlayerName(e.target.value)}
                    placeholder="Enter your name"
                  />
                </div>
                <div className="input-group">
                  <label>Select Role</label>
                  <select value={selectedRole} onChange={(e) => setSelectedRole(e.target.value)}>
                    {roles.map(role => (
                      <option key={role.value} value={role.value}>
                        {role.label} - {role.description}
                      </option>
                    ))}
                  </select>
                </div>
                <button className="button" onClick={handleJoinGame}>
                  Join Game
                </button>
              </div>
            )}

            {gameSession && (
              <div>
                <h3>Players ({gameSession.players?.length || 0}/5)</h3>
                <div style={{ marginTop: '1rem' }}>
                  {gameSession.players?.map(player => (
                    <div key={player.id} style={{
                      padding: '1rem',
                      marginBottom: '0.5rem',
                      background: 'rgba(30, 41, 59, 0.6)',
                      backdropFilter: 'blur(10px)',
                      border: '2px solid rgba(59, 130, 246, 0.3)',
                      borderRadius: '12px',
                      boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.3)'
                    }}>
                      <strong style={{ color: '#f1f5f9' }}>{player.name}</strong> - <span style={{ color: '#cbd5e1' }}>{player.role}</span> {player.is_ready ? '✅ Ready' : '⏳ Not Ready'}
                    </div>
                  ))}
                </div>

                {gameSession.players?.length >= 2 && gameSession.status === 'waiting' && (
                  <button className="button" onClick={handleStartGame} style={{ marginTop: '1rem' }}>
                    Start Game
                  </button>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default MultiplayerLobby;
