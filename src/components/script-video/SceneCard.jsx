import { useState, useRef, useEffect } from "react";
import {
  Play,
  Pause,
  RotateCcw,
  Sparkles,
  Upload,
  Eye,
  Trash2,
  Copy,
  ChevronUp,
  ChevronDown,
  Volume2,
  Image as ImageIcon,
  AlertCircle,
  Loader2,
  CheckCircle,
} from "lucide-react";
import { getScriptVideoFileUrl } from "../../api";

export default function SceneCard({
  scene,
  index,
  totalScenes,
  isSelected,
  onSelect,
  onUpdateNarration,
  onGenerateImage,
  onUploadImage,
  onGenerateVoice,
  onMoveUp,
  onMoveDown,
  onDuplicate,
  onDelete,
  onPreviewImage,
  characterMap = {},
}) {
  const [isPlaying, setIsPlaying] = useState(false);
  const audioRef = useRef(null);
  const fileInputRef = useRef(null);

  // Audio duration formatting
  const formatTime = (secs) => {
    const s = Math.floor(secs || 0);
    const ms = Math.floor(((secs || 0) - s) * 10);
    const m = Math.floor(s / 60);
    const remS = s % 60;
    return `${String(m).padStart(2, "0")}:${String(remS).padStart(2, "0")}.${ms}`;
  };

  const handleTogglePlay = (e) => {
    e.stopPropagation();
    if (!audioRef.current || !scene.voiceUrl) return;
    if (isPlaying) {
      audioRef.current.pause();
      setIsPlaying(false);
    } else {
      audioRef.current.play().catch(() => setIsPlaying(false));
      setIsPlaying(true);
    }
  };

  const handleAudioEnded = () => {
    setIsPlaying(false);
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      onUploadImage(scene.id, file);
    }
  };

  return (
    <div
      className={`panel scene-card ${isSelected ? "selected-scene" : ""}`}
      onClick={() => onSelect(scene.id)}
      style={{
        padding: 16,
        marginBottom: 14,
        cursor: "pointer",
        border: isSelected ? "2px solid var(--primary)" : "1px solid var(--border)",
        background: isSelected ? "#fbfdff" : "#fff",
        boxShadow: isSelected ? "0 4px 14px rgba(59, 108, 246, 0.12)" : "var(--shadow-sm)",
        transition: "all 0.18s ease",
      }}
    >
      {/* Hidden audio element */}
      {scene.voiceUrl && (
        <audio
          ref={audioRef}
          src={getScriptVideoFileUrl(scene.voiceUrl)}
          onEnded={handleAudioEnded}
          onError={() => setIsPlaying(false)}
        />
      )}
      <input
        type="file"
        ref={fileInputRef}
        accept="image/*"
        style={{ display: "none" }}
        onChange={handleFileChange}
      />

      {/* Card Header */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          marginBottom: 12,
          paddingBottom: 8,
          borderBottom: "1px solid #f1f5f9",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <span
            style={{
              fontWeight: 700,
              fontSize: 13,
              color: isSelected ? "var(--primary)" : "#334155",
              letterSpacing: 0.5,
              textTransform: "uppercase",
            }}
          >
            SCENE {String(scene.order || index + 1).padStart(2, "0")}
          </span>
          <span
            style={{
              fontSize: 12,
              fontWeight: 600,
              color: "#64748b",
              background: "#f1f5f9",
              padding: "2px 8px",
              borderRadius: 4,
            }}
          >
            {formatTime(scene.duration)}
          </span>
        </div>

        {/* Scene Reorder & Action Menu */}
        <div style={{ display: "flex", alignItems: "center", gap: 4 }} onClick={(e) => e.stopPropagation()}>
          <button
            type="button"
            className="btn btn-ghost"
            title="Di chuyển lên"
            disabled={index === 0}
            onClick={() => onMoveUp(index)}
            style={{ padding: 4, height: 26, width: 26, borderRadius: 6 }}
          >
            <ChevronUp size={15} />
          </button>
          <button
            type="button"
            className="btn btn-ghost"
            title="Di chuyển xuống"
            disabled={index === totalScenes - 1}
            onClick={() => onMoveDown(index)}
            style={{ padding: 4, height: 26, width: 26, borderRadius: 6 }}
          >
            <ChevronDown size={15} />
          </button>
          <button
            type="button"
            className="btn btn-ghost"
            title="Nhân bản cảnh"
            onClick={() => onDuplicate(scene.id)}
            style={{ padding: 4, height: 26, width: 26, borderRadius: 6 }}
          >
            <Copy size={14} />
          </button>
          <button
            type="button"
            className="btn btn-ghost"
            title="Xóa cảnh"
            onClick={() => onDelete(scene.id)}
            style={{ padding: 4, height: 26, width: 26, borderRadius: 6, color: "#ef4444" }}
          >
            <Trash2 size={14} />
          </button>
        </div>
      </div>

      {/* Main Card Body: Left Image + Right Content */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "180px 1fr",
          gap: 16,
          alignItems: "stretch",
        }}
      >
        {/* Left: Image Box */}
        <div
          style={{
            position: "relative",
            width: "100%",
            aspectRatio: "16 / 9",
            background: "#0f172a",
            borderRadius: 8,
            overflow: "hidden",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
          onClick={(e) => e.stopPropagation()}
        >
          {scene.imageStatus === "generating" ? (
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                gap: 6,
                color: "#93c5fd",
                fontSize: 12,
                textAlign: "center",
                padding: 10,
              }}
            >
              <Loader2 size={22} className="spin" />
              <span>Đang tạo ảnh...</span>
            </div>
          ) : scene.imageUrl ? (
            <div
              className="scene-image-container"
              title="Nhấp để xem ảnh kích thước lớn"
              onClick={(e) => {
                e.stopPropagation();
                onPreviewImage && onPreviewImage(index);
              }}
            >
              <img
                src={getScriptVideoFileUrl(scene.imageUrl)}
                alt={`Scene ${scene.order}`}
                style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }}
              />
              {scene.staleImage && (
                <div
                  style={{
                    position: "absolute",
                    top: 6,
                    left: 6,
                    background: "rgba(234, 88, 12, 0.9)",
                    color: "#fff",
                    fontSize: 10,
                    fontWeight: 600,
                    padding: "2px 6px",
                    borderRadius: 4,
                    zIndex: 2,
                    display: "flex",
                    alignItems: "center",
                    gap: 4,
                  }}
                  title="Prompt hoặc lời thoại đã thay đổi. Bấm tạo lại ảnh để cập nhật."
                >
                  <AlertCircle size={10} />
                  <span>Cần tạo lại</span>
                </div>
              )}
              {/* Hover overlay with action buttons & preview badge */}
              <div className="scene-image-overlay">
                <div className="scene-image-overlay-badge">
                  <Eye size={13} />
                  <span>Xem ảnh lớn</span>
                </div>
                <div
                  className="scene-image-overlay-actions"
                  onClick={(e) => e.stopPropagation()}
                >
                  <button
                    type="button"
                    className="scene-image-overlay-btn"
                    title="Tạo lại ảnh bằng AI"
                    onClick={(e) => {
                      e.stopPropagation();
                      onGenerateImage(scene.id);
                    }}
                  >
                    <RotateCcw size={13} />
                  </button>
                  <button
                    type="button"
                    className="scene-image-overlay-btn"
                    title="Tải ảnh từ máy"
                    onClick={(e) => {
                      e.stopPropagation();
                      fileInputRef.current?.click();
                    }}
                  >
                    <Upload size={13} />
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                gap: 8,
                padding: 10,
                textAlign: "center",
              }}
            >
              <ImageIcon size={22} color="#64748b" />
              <span style={{ fontSize: 11.5, color: "#94a3b8" }}>Chưa có hình ảnh</span>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => onGenerateImage(scene.id)}
                style={{ padding: "4px 10px", fontSize: 11.5, borderRadius: 6 }}
              >
                <Sparkles size={12} />
                Tạo ảnh
              </button>
            </div>
          )}
        </div>

        {/* Right: Narration, Badges & Audio */}
        <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", gap: 10 }}>
          {/* Narration */}
          <div>
            <textarea
              className="input-text"
              rows={2}
              value={scene.narration}
              onChange={(e) => onUpdateNarration(scene.id, e.target.value)}
              placeholder="Nhập lời thoại..."
              onClick={(e) => e.stopPropagation()}
              style={{
                width: "100%",
                fontSize: 13.5,
                lineHeight: 1.5,
                padding: "8px 10px",
                border: "1px solid #e2e8f0",
                borderRadius: 6,
                background: "#f8fafc",
              }}
            />

            {/* Characters tagged */}
            {scene.characters && scene.characters.length > 0 && (
              <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: 6 }}>
                {scene.characters.map((charId) => {
                  const charName = characterMap[charId]?.name || charId;
                  return (
                    <span
                      key={charId}
                      style={{
                        fontSize: 11,
                        padding: "2px 7px",
                        borderRadius: 12,
                        background: "#e0e7ff",
                        color: "#3730a3",
                        fontWeight: 500,
                      }}
                    >
                      {charName}
                    </span>
                  );
                })}
              </div>
            )}
          </div>

          {/* Status Badges & Voice Controls */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              flexWrap: "wrap",
              gap: 8,
              paddingTop: 8,
              borderTop: "1px dashed #f1f5f9",
            }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Status Badges */}
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              {/* Image Badge */}
              <span
                style={{
                  fontSize: 11,
                  fontWeight: 600,
                  padding: "3px 8px",
                  borderRadius: 6,
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 4,
                  background:
                    (scene.imageStatus === "ready" || scene.imageStatus === "READY" || scene.imageStatus === "done" || scene.imageStatus === "DONE")
                      ? "#dcfce7"
                      : scene.imageStatus === "generating"
                      ? "#dbeafe"
                      : (scene.imageStatus === "error" || scene.imageStatus === "failed" || scene.imageStatus === "FAILED")
                      ? "#fee2e2"
                      : "#f1f5f9",
                  color:
                    (scene.imageStatus === "ready" || scene.imageStatus === "READY" || scene.imageStatus === "done" || scene.imageStatus === "DONE")
                      ? "#15803d"
                      : scene.imageStatus === "generating"
                      ? "#1d4ed8"
                      : (scene.imageStatus === "error" || scene.imageStatus === "failed" || scene.imageStatus === "FAILED")
                      ? "#b91c1c"
                      : "#64748b",
                }}
              >
                {(scene.imageStatus === "ready" || scene.imageStatus === "READY" || scene.imageStatus === "done" || scene.imageStatus === "DONE") && <CheckCircle size={11} />}
                {scene.imageStatus === "generating" && <Loader2 size={11} className="spin" />}
                {(scene.imageStatus === "error" || scene.imageStatus === "failed" || scene.imageStatus === "FAILED") && <AlertCircle size={11} />}
                Ảnh:{" "}
                {(scene.imageStatus === "ready" || scene.imageStatus === "READY" || scene.imageStatus === "done" || scene.imageStatus === "DONE")
                  ? "Sẵn sàng"
                  : scene.imageStatus === "generating"
                  ? "Đang tạo"
                  : (scene.imageStatus === "error" || scene.imageStatus === "failed" || scene.imageStatus === "FAILED")
                  ? "Lỗi"
                  : "Chưa tạo"}
              </span>

              {/* Dedicated Preview Button */}
              {scene.imageUrl && (
                <button
                  type="button"
                  title="Xem trước ảnh sắc nét toàn màn hình"
                  onClick={(e) => {
                    e.stopPropagation();
                    onPreviewImage && onPreviewImage(index);
                  }}
                  style={{
                    fontSize: 11,
                    fontWeight: 600,
                    padding: "3px 8px",
                    borderRadius: 6,
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 4,
                    background: "#eff6ff",
                    color: "#2563eb",
                    border: "1px solid #bfdbfe",
                    cursor: "pointer",
                    transition: "all 0.15s ease",
                  }}
                >
                  <Eye size={12} />
                  <span>🔍 Xem lớn</span>
                </button>
              )}

              {/* Voice Badge */}
              <span
                style={{
                  fontSize: 11,
                  fontWeight: 600,
                  padding: "3px 8px",
                  borderRadius: 6,
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 4,
                  background:
                    scene.voiceStatus === "ready"
                      ? "#dcfce7"
                      : scene.voiceStatus === "generating"
                      ? "#dbeafe"
                      : scene.voiceStatus === "needs_regeneration"
                      ? "#fef3c7"
                      : scene.voiceStatus === "error"
                      ? "#fee2e2"
                      : "#f1f5f9",
                  color:
                    scene.voiceStatus === "ready"
                      ? "#15803d"
                      : scene.voiceStatus === "generating"
                      ? "#1d4ed8"
                      : scene.voiceStatus === "needs_regeneration"
                      ? "#b45309"
                      : scene.voiceStatus === "error"
                      ? "#b91c1c"
                      : "#64748b",
                }}
              >
                {scene.voiceStatus === "ready" && <CheckCircle size={11} />}
                {scene.voiceStatus === "generating" && <Loader2 size={11} className="spin" />}
                {scene.voiceStatus === "needs_regeneration" && <RotateCcw size={11} />}
                {scene.voiceStatus === "error" && <AlertCircle size={11} />}
                Giọng:{" "}
                {scene.voiceStatus === "ready"
                  ? "Sẵn sàng"
                  : scene.voiceStatus === "generating"
                  ? "Đang tạo"
                  : scene.voiceStatus === "needs_regeneration"
                  ? "Cần tạo lại"
                  : scene.voiceStatus === "error"
                  ? "Lỗi"
                  : "Chưa tạo"}
              </span>
            </div>

            {/* Voice Action */}
            <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
              {scene.voiceUrl ? (
                <>
                  <button
                    type="button"
                    className="btn btn-outline"
                    onClick={handleTogglePlay}
                    style={{ padding: "4px 10px", fontSize: 12, borderRadius: 6 }}
                  >
                    {isPlaying ? <Pause size={13} /> : <Play size={13} />}
                    {isPlaying ? "Dừng" : "Nghe thử"}
                  </button>
                  <button
                    type="button"
                    className="btn btn-ghost"
                    title="Tạo lại giọng đọc"
                    onClick={() => onGenerateVoice(scene.id)}
                    style={{ padding: 4, height: 28, width: 28 }}
                  >
                    <RotateCcw size={13} />
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  className="btn btn-outline"
                  onClick={() => onGenerateVoice(scene.id)}
                  disabled={scene.voiceStatus === "generating"}
                  style={{ padding: "4px 10px", fontSize: 12, borderRadius: 6 }}
                >
                  <Volume2 size={13} />
                  Tạo giọng đọc
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
