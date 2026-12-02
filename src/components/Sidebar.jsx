import { NavLink } from "react-router-dom";
import { Info, RefreshCcw, Layers, TrendingUp, Film, Volume2 } from "lucide-react";

export default function Sidebar() {
    return (
        <aside className="app-sidebar">
            <button
                className="side-btn"
                title="Thông tin phần mềm"
                onClick={() => alert("Video AI Studio — Dịch video AI & Chuyển văn bản thành giọng nói (TTS)")}
            >
                <Info size={18} />
            </button>
            <button
                className="side-btn"
                title="Tải lại trang"
                onClick={() => window.location.reload()}
            >
                <RefreshCcw size={18} />
            </button>
            <NavLink
                to="/crawler-video"
                className={({ isActive }) => `side-btn ${isActive ? "active" : ""}`}
                title="Tìm kiếm & Crawl Video Trending Trung Quốc (Douyin / Bilibili / Kuaishou)"
            >
                <TrendingUp size={18} />
            </NavLink>
            <NavLink
                to="/translate-video"
                className={({ isActive }) => `side-btn ${isActive ? "active" : ""}`}
                title="Dịch video ngắn (Shorts / TikTok)"
            >
                <Layers size={18} />
            </NavLink>
            <NavLink
                to="/movie-review"
                className={({ isActive }) => `side-btn ${isActive ? "active" : ""}`}
                title="Review Phim YouTube"
            >
                <Film size={18} />
            </NavLink>
            <NavLink
                to="/text-to-speech"
                className={({ isActive }) => `side-btn ${isActive ? "active" : ""}`}
                title="Chuyển văn bản thành giọng nói AI (CapCut, Edge-TTS & Local Clone)"
            >
                <Volume2 size={18} />
            </NavLink>
        </aside>
    );
}
