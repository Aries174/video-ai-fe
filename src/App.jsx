import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import Sidebar from "./components/Sidebar";
import TranslateVideoPage from "./pages/TranslateVideoPage";
import MovieReview from "./pages/MovieReview";
import CrawlerVideoPage from "./pages/CrawlerVideoPage";
import TextToSpeechPage from "./pages/TextToSpeechPage";

export default function App() {
  return (
    <BrowserRouter>
      <div className="app-shell">
        <Sidebar />
        <main className="app-main">
          <Routes>
            <Route path="/" element={<TranslateVideoPage />} />
            <Route path="/translate-video" element={<TranslateVideoPage />} />
            <Route path="/movie-review" element={<MovieReview />} />
            <Route path="/crawler-video" element={<CrawlerVideoPage />} />
            <Route path="/text-to-speech" element={<TextToSpeechPage />} />
            {/* Alias /script-video to /text-to-speech */}
            <Route path="/script-video" element={<Navigate to="/text-to-speech" replace />} />
            <Route path="*" element={<Navigate to="/translate-video" replace />} />
          </Routes>
        </main>
      </div>
    </BrowserRouter>
  );
}
