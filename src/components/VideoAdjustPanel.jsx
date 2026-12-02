import {
    Play,
    Music,
    Crop,
    ZoomIn,
    Image as ImageIcon,
    Sparkles,
    Film,
    Gauge,
} from "lucide-react";
import UploadBox from "./UploadBox";
import Toggle from "./Toggle";

const ASPECTS = [
    { key: "9 / 16", title: "9:16 Dọc", subtitle: "(Short)" },
    { key: "16 / 9", title: "16:9 Ngang", subtitle: "" },
];

const SPEED_PRESETS = [0.8, 0.9, 1.0, 1.1, 1.25, 1.5];

export default function VideoAdjustPanel({
    logoFile,
    setLogoFile,
    musicFile,
    setMusicFile,
    musicVolume = 0.25,
    setMusicVolume,
    aspectRatio,
    setAspectRatio,
    keepOriginalAudio,
    setKeepOriginalAudio,
    audioMode,
    setAudioMode,
    originalVolume,
    setOriginalVolume,
    removeWatermark,
    setRemoveWatermark,
    zoomCrop = 1.0,
    setZoomCrop,
    scaleMode = "blur",
    setScaleMode,
    videoSpeed = 1.0,
    setVideoSpeed,
    autoGenerateTitle = true,
    setAutoGenerateTitle,
    burnSubtitles = true,
    setBurnSubtitles,
}) {
    const isAudioActive = keepOriginalAudio && audioMode !== "mute";

    return (
        <section className="panel">
            <div className="panel-header">
                <div>
                    <h3 className="panel-title">
                        <Play size={16} color="#3b6cf6" /> Bảng điều chỉnh video
                    </h3>
                    <p className="panel-subtitle">Tinh chỉnh video đầu ra theo ý bạn</p>
                </div>
            </div>

            {/* Row 1: Logo / Music / Aspect */}
            <div className="three-col" style={{ marginTop: 4 }}>
                <div>
                    <label className="field-label">
                        <ImageIcon size={13} style={{ marginRight: 4, verticalAlign: -2 }} />
                        Logo thương hiệu
                    </label>
                    <UploadBox
                        label="Click để tải logo lên"
                        accept="image/*"
                        file={logoFile}
                        onFileSelected={setLogoFile}
                    />
                </div>
                <div>
                    <label className="field-label">
                        <Music size={13} style={{ marginRight: 4, verticalAlign: -2 }} />
                        Nhạc nền MP3 (dùng chung cả batch)
                    </label>
                    <UploadBox
                        label="Click để tải nhạc MP3"
                        accept="audio/mpeg,audio/mp3"
                        file={musicFile}
                        onFileSelected={setMusicFile}
                        hint="Nhạc tự loop & cắt vừa khít video"
                    />
                    {musicFile && (
                        <div style={{ marginTop: 8 }}>
                            <div className="row-between" style={{ marginBottom: 4 }}>
                                <span className="field-label" style={{ fontSize: 11.5 }}>
                                    Âm lượng nhạc nền
                                </span>
                                <span style={{ fontSize: 11.5, fontWeight: 600 }}>
                                    {Math.round((musicVolume ?? 0.25) * 100)}%
                                </span>
                            </div>
                            <input
                                type="range"
                                min={0.05}
                                max={1.0}
                                step={0.05}
                                value={musicVolume ?? 0.25}
                                onChange={(e) => setMusicVolume?.(parseFloat(e.target.value))}
                                className="range-slider"
                            />
                        </div>
                    )}
                </div>
                <div>
                    <label className="field-label">
                        <Crop size={13} style={{ marginRight: 4, verticalAlign: -2 }} />
                        Tỉ lệ khung hình
                    </label>
                    <div className="aspect-group">
                        {ASPECTS.map((a) => (
                            <button
                                key={a.key}
                                type="button"
                                className={`aspect-btn ${aspectRatio === a.key ? "active" : ""}`}
                                onClick={() => setAspectRatio(a.key)}
                            >
                                <span className="aspect-title">{a.title}</span>
                                <span>{a.subtitle}</span>
                            </button>
                        ))}
                    </div>
                    <p
                        style={{
                            fontSize: 11.5,
                            color: "var(--muted)",
                            marginTop: 6,
                            marginBottom: 0,
                        }}
                    >
                        Chọn 9:16 cho TikTok/Reels, 16:9 cho YouTube
                    </p>
                </div>
            </div>

            {/* Row 2: Audio / Watermark / Zoom & Speed */}
            <div className="three-col">
                {/* Audio (4 chế độ bóc tách chuẩn hóa) */}
                <div className="subcard">
                    <div className="row-between">
                        <span className="label-strong">
                            🔊 Giữ âm thanh gốc
                            <br />
                            <span
                                style={{ fontWeight: 400, fontSize: 12, color: "var(--muted)" }}
                            >
                                của video
                            </span>
                        </span>
                        <Toggle
                            checked={isAudioActive}
                            onChange={(val) => {
                                setKeepOriginalAudio?.(val);
                                if (!val) {
                                    setAudioMode?.("mute");
                                } else if (audioMode === "mute") {
                                    setAudioMode?.("all");
                                }
                            }}
                        />
                    </div>
                    <div className="audio-options" style={{ marginTop: 10 }}>
                        <label className="radio-line">
                            <input
                                type="radio"
                                name="audio-mode"
                                checked={isAudioActive && audioMode === "all"}
                                onChange={() => {
                                    setKeepOriginalAudio?.(true);
                                    setAudioMode?.("all");
                                }}
                            />
                            <span>
                                Giữ toàn bộ âm thanh gốc
                                <br />
                                <span style={{ color: "var(--muted)", fontSize: 11.5 }}>
                                    (giọng nói + nhạc gốc)
                                </span>
                            </span>
                        </label>
                        <label className="radio-line">
                            <input
                                type="radio"
                                name="audio-mode"
                                checked={isAudioActive && audioMode === "vocal"}
                                onChange={() => {
                                    setKeepOriginalAudio?.(true);
                                    setAudioMode?.("vocal");
                                }}
                            />
                            <span>
                                Chỉ giữ giọng nói gốc
                                <br />
                                <span style={{ color: "var(--muted)", fontSize: 11.5 }}>
                                    (loại bỏ nhạc nền gốc)
                                </span>
                            </span>
                        </label>
                        <label className="radio-line">
                            <input
                                type="radio"
                                name="audio-mode"
                                checked={isAudioActive && audioMode === "music"}
                                onChange={() => {
                                    setKeepOriginalAudio?.(true);
                                    setAudioMode?.("music");
                                }}
                            />
                            <span>
                                Chỉ giữ nhạc nền gốc
                                <br />
                                <span style={{ color: "var(--muted)", fontSize: 11.5 }}>
                                    (loại bỏ giọng nói gốc)
                                </span>
                            </span>
                        </label>
                        <label className="radio-line">
                            <input
                                type="radio"
                                name="audio-mode"
                                checked={!isAudioActive || audioMode === "mute"}
                                onChange={() => {
                                    setKeepOriginalAudio?.(false);
                                    setAudioMode?.("mute");
                                }}
                            />
                            <span>
                                Tắt toàn bộ âm thanh gốc
                                <br />
                                <span style={{ color: "var(--muted)", fontSize: 11.5 }}>
                                    (video câm trước khi ghép tiếng)
                                </span>
                            </span>
                        </label>
                    </div>
                    <div style={{ marginTop: 10 }}>
                        <label className="field-label">
                            Âm lượng tiếng gốc ({Math.round(originalVolume * 100)}%)
                        </label>
                        <input
                            type="range"
                            min={0}
                            max={1.5}
                            step={0.05}
                            value={originalVolume}
                            onChange={(e) => setOriginalVolume(parseFloat(e.target.value))}
                            className="range-slider"
                            disabled={!isAudioActive}
                        />
                        <div
                            style={{
                                fontSize: 11,
                                color: "var(--muted)",
                                marginTop: 4,
                                display: "flex",
                                justifyContent: "space-between",
                            }}
                        >
                            <span>Tối thiểu: 0</span>
                            <span>Tối đa: 1.5x</span>
                        </div>
                    </div>
                </div>

                {/* Xóa chữ Trung & Tùy chọn nền khi thu nhỏ */}
                <div className="subcard">
                    <div className="row-between">
                        <span
                            className="label-strong"
                            style={{ display: "flex", alignItems: "flex-start" }}
                        >
                            <Sparkles
                                size={14}
                                style={{ marginRight: 4, color: "#e11d48" }}
                            />
                            <span>
                                Xóa chữ Trung
                                <br />
                                <span style={{ fontWeight: 400, fontSize: 12, color: "var(--muted)" }}>
                                    watermark gốc
                                </span>
                            </span>
                        </span>
                        <Toggle checked={removeWatermark} onChange={setRemoveWatermark} />
                    </div>
                    <div style={{ fontSize: 11.5, color: "var(--muted)", marginTop: 6 }}>
                        Bật để AI tự động xóa text tiếng Trung khỏi video
                    </div>

                    {/* Tùy chọn nền khi thu nhỏ video */}
                    {zoomCrop < 1.0 && (
                        <div style={{ marginTop: 16, padding: "10px 12px", background: "#f8fafc", borderRadius: 8, border: "1px solid #e2e8f0" }}>
                            <div style={{ fontSize: 12, fontWeight: 600, marginBottom: 6, color: "var(--text)" }}>
                                🖼️ Nền khi thu nhỏ ({zoomCrop.toFixed(2)}x):
                            </div>
                            <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                                <label style={{ fontSize: 12, display: "flex", alignItems: "center", gap: 6, cursor: "pointer" }}>
                                    <input
                                        type="radio"
                                        name="scale-mode"
                                        checked={scaleMode === "blur"}
                                        onChange={() => setScaleMode?.("blur")}
                                    />
                                    <span>Nền mờ (Blur effect - đẹp nhất)</span>
                                </label>
                                <label style={{ fontSize: 12, display: "flex", alignItems: "center", gap: 6, cursor: "pointer" }}>
                                    <input
                                        type="radio"
                                        name="scale-mode"
                                        checked={scaleMode === "black"}
                                        onChange={() => setScaleMode?.("black")}
                                    />
                                    <span>Nền đen (Black padding viền)</span>
                                </label>
                            </div>
                        </div>
                    )}
                </div>

                {/* Zoom Crop / Shrink & Video Speed */}
                <div className="subcard">
                    {/* Zoom / Scale */}
                    <div className="row-between">
                        <span className="label-strong">
                            <ZoomIn size={14} style={{ marginRight: 4, verticalAlign: -2 }} />
                            {zoomCrop > 1.0 ? "Phóng to khung hình" : (zoomCrop < 1.0 ? "Thu nhỏ khung hình" : "Khung hình chuẩn")}
                            <br />
                            <span
                                style={{ fontWeight: 400, fontSize: 12, color: "var(--muted)" }}
                            >
                                {zoomCrop > 1.0 ? "(zoom crop viền)" : (zoomCrop < 1.0 ? "(fit & padding/blur)" : "(tỉ lệ gốc)")}
                            </span>
                        </span>
                        <span
                            style={{ fontSize: 13, fontWeight: 600, color: "var(--text)" }}
                        >
                            {zoomCrop.toFixed(2)}x
                        </span>
                    </div>
                    <div style={{ marginTop: 10 }}>
                        <input
                            type="range"
                            min={0.5}
                            max={1.5}
                            step={0.01}
                            value={zoomCrop}
                            onChange={(e) => setZoomCrop?.(parseFloat(e.target.value))}
                            className="range-slider"
                        />
                        <div
                            style={{
                                fontSize: 11,
                                color: "var(--muted)",
                                marginTop: 4,
                                display: "flex",
                                justifyContent: "space-between",
                            }}
                        >
                            <span>0.5x (Thu nhỏ)</span>
                            <span>Tránh bản quyền</span>
                            <span>1.5x (Phóng to)</span>
                        </div>
                    </div>

                    {/* Divider */}
                    <hr style={{ margin: "14px 0 10px 0", border: "none", borderTop: "1px solid var(--border)" }} />

                    {/* Video Speed */}
                    <div>
                        <div className="row-between">
                            <span className="label-strong">
                                <Gauge size={14} style={{ marginRight: 4, verticalAlign: -2 }} />
                                Tốc độ video
                            </span>
                            <span style={{ fontSize: 13, fontWeight: 600, color: "var(--primary)" }}>
                                {videoSpeed.toFixed(2)}x
                            </span>
                        </div>
                        <div style={{ display: "flex", gap: 4, flexWrap: "wrap", marginTop: 8 }}>
                            {SPEED_PRESETS.map((s) => (
                                <button
                                    key={s}
                                    type="button"
                                    style={{
                                        flex: "1 1 calc(33.33% - 4px)",
                                        padding: "4px 6px",
                                        fontSize: 11.5,
                                        fontWeight: Math.abs(videoSpeed - s) < 0.01 ? 600 : 400,
                                        borderRadius: 6,
                                        border: "1px solid",
                                        borderColor: Math.abs(videoSpeed - s) < 0.01 ? "#3b6cf6" : "var(--border)",
                                        background: Math.abs(videoSpeed - s) < 0.01 ? "#eff6ff" : "#fff",
                                        color: Math.abs(videoSpeed - s) < 0.01 ? "#2563eb" : "var(--text)",
                                        cursor: "pointer",
                                    }}
                                    onClick={() => setVideoSpeed?.(s)}
                                >
                                    {s === 1.0 ? "1.0x (Chuẩn)" : `${s}x`}
                                </button>
                            ))}
                        </div>
                        <div style={{ marginTop: 8 }}>
                            <input
                                type="range"
                                min={0.5}
                                max={2.0}
                                step={0.05}
                                value={videoSpeed}
                                onChange={(e) => setVideoSpeed?.(parseFloat(e.target.value))}
                                className="range-slider"
                            />
                            <div
                                style={{
                                    fontSize: 11,
                                    color: "var(--muted)",
                                    marginTop: 2,
                                    display: "flex",
                                    justifyContent: "space-between",
                                }}
                            >
                                <span>Chậm (0.5x)</span>
                                <span>Nhanh (2.0x)</span>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* Row 3: AI Title & Batch Auto Subtitles */}
            <div className="two-col" style={{ marginTop: 14 }}>
                <div className="subcard">
                    <div className="row-between">
                        <span className="label-strong" style={{ display: "flex", alignItems: "flex-start" }}>
                            <Sparkles size={14} style={{ marginRight: 6, color: "#8b5cf6", marginTop: 2 }} />
                            <span>
                                Tự động tạo tiêu đề video bằng AI
                                <br />
                                <span style={{ fontWeight: 400, fontSize: 12, color: "var(--muted)" }}>
                                    TikTok / Shorts / Reels viral
                                </span>
                            </span>
                        </span>
                        <Toggle checked={autoGenerateTitle} onChange={setAutoGenerateTitle} />
                    </div>
                    <div style={{ fontSize: 11.5, color: "var(--muted)", marginTop: 6 }}>
                        AI đọc kịch bản để đặt 1 tiêu đề cuốn hút (clickbait/hook) kèm 2-3 hashtag thịnh hành
                    </div>
                </div>

                <div className="subcard">
                    <div className="row-between">
                        <span className="label-strong" style={{ display: "flex", alignItems: "flex-start" }}>
                            <Film size={14} style={{ marginRight: 6, color: "#16a34a", marginTop: 2 }} />
                            <span>
                                Tự động ghép phụ đề vào video
                                <br />
                                <span style={{ fontWeight: 400, fontSize: 12, color: "var(--muted)" }}>
                                    (burn-in tự động cho batch)
                                </span>
                            </span>
                        </span>
                        <Toggle checked={burnSubtitles} onChange={setBurnSubtitles} />
                    </div>
                    <div style={{ fontSize: 11.5, color: "var(--muted)", marginTop: 6 }}>
                        Tự động ghi phụ đề vào tất cả video trong lượt tạo theo style cấu hình bên dưới
                    </div>
                </div>
            </div>
        </section>
    );
}
