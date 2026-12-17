import React, { useEffect, useState } from 'react';
import { installUiClickSounds } from './audio/sounds';
import { GameScreen } from './components/GameScreen';
import { HomeScreen } from './components/HomeScreen';
import { GameProvider, useGameStore } from './store/useGameStore';

const PhoneStatusBar: React.FC = () => {
  const [label, setLabel] = useState(() =>
    new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })
  );

  useEffect(() => {
    const id = window.setInterval(() => {
      setLabel(
        new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })
      );
    }, 15000);
    return () => window.clearInterval(id);
  }, []);

  return (
    <div className="phone-status" aria-hidden="true">
      <span className="phone-status-time">{label}</span>
      <span className="phone-island" />
      <span className="phone-status-side">
        <span className="phone-signal" />
        <span className="phone-battery"><span /></span>
      </span>
    </div>
  );
};

const NoNextShell: React.FC = () => {
  const { screen } = useGameStore();
  return (
    <div className="app-shell">
      <div className="phone-frame">
        <PhoneStatusBar />
        <div className="phone-screen">
          {screen === 'home' ? <HomeScreen /> : <GameScreen />}
        </div>
        <div className="phone-indicator" aria-hidden="true" />
      </div>
    </div>
  );
};

export function App() {
  useEffect(() => {
    installUiClickSounds();
  }, []);

  return (
    <GameProvider>
      <NoNextShell />
    </GameProvider>
  );
}

export default App;
