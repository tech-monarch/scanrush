import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { HomePage } from './pages/HomePage';
import { CreateRoomPage } from './pages/CreateRoomPage';
import { JoinRoomPage } from './pages/JoinRoomPage';
import { LobbyPage } from './pages/LobbyPage';
import { GamePage } from './pages/GamePage';
import { ResultPage } from './pages/ResultPage';
import { NotFoundPage } from './pages/NotFoundPage';

export function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/"              element={<HomePage />} />
        <Route path="/create"        element={<CreateRoomPage />} />
        <Route path="/join"          element={<JoinRoomPage />} />
        <Route path="/lobby/:code"   element={<LobbyPage />} />
        <Route path="/game"          element={<GamePage />} />
        <Route path="/result"        element={<ResultPage />} />
        <Route path="*"              element={<NotFoundPage />} />
      </Routes>
    </BrowserRouter>
  );
}
