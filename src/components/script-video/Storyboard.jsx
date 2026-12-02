import { useState, useMemo, useEffect } from "react";
import {
  ArrowLeft,
  Sparkles,
  Volume2,
  Users,
  Play,
  Film,
  Image as ImageIcon,
  CheckCircle,
  Loader2,
  X,
  ChevronLeft,
  ChevronRight,
  Download,
  ExternalLink,
  Eye,
  RotateCcw,
} from "lucide-react";
import SceneCard from "./SceneCard";
import SceneEditor from "./SceneEditor";
import CharacterModal from "./CharacterModal";
import { getScriptVideoFileUrl, getDownloadAllImagesUrl } from "../../api";

export default function Storyboard({
  project,
  scenes,
  characters,
  onBackToScript,
  onUpdateScene,
  onUpdateCharacter,
  onGenerateImage,
  onUploadImage,
  onGenerateVoice,
  onGenerateAllImages,
  onGenerateAllVoices,
  onMoveUp,
  onMoveDown,
  onDuplicateScene,
  onDeleteScene,
  onCreateVideo,
  isBatchGeneratingImages,
  batchImagesProgress,
  isBatchGeneratingVoices,
  batchVoicesProgress,
  characterConsistency = true,
  onToggleCharacterConsistency,
  autoGen,
  onStartAutoGenerate,
  onCancelAutoGenerate,
}) {
  const [selectedSceneId, setSelectedSceneId] = useState(scenes[0]?.id || "");
  const [isCharModalOpen, setIsCharModalOpen] = useState(false);
  const [previewSceneIndex, setPreviewSceneIndex] = useState(null);
  const [isDownloadingZip, setIsDownloadingZip] = useState(false);

  const handleDownloadAllImagesZip = async () => {
    if (!project?.projectId || readyImagesCount === 0 || isDownloadingZip) return;
    const zipUrl = getDownloadAllImagesUrl(project.projectId);
    setIsDownloadingZip(true);
    try {
      const res = await fetch(zipUrl);
      if (!res.ok) {
        let errMsg = "Không thể tải file ZIP ảnh.";
        try {
          const errData = await res.json();
          if (errData?.detail) errMsg = errData.detail;
        } catch {}
        throw new Error(errMsg);
      }
      const blob = await res.blob();
      const blobUrl = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = blobUrl;
      a.download = `${project.projectId}_images.zip`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(blobUrl);
    } catch (err) {
      console.error("Download all images ZIP error:", err);
      window.open(zipUrl, "_blank");
    } finally {
      setIsDownloadingZip(false);
    }
  };

  const characterMap = useMemo(() => {
    const map = {};
    for (const c of characters) {
      map[c.id] = c;
    }
    return map;
  }, [characters]);

  // Selected scene
  const selectedScene = useMemo(() => {
    return scenes.find((s) => s.id === selectedSceneId) || scenes[0] || null;
  }, [scenes, selectedSceneId]);

  // Stats calculation
  const totalDuration = useMemo(() => {
    return scenes.reduce((sum, s) => sum + (parseFloat(s.duration) || 0), 0);
  }, [scenes]);

  const readyImagesCount = useMemo(() => {
    return scenes.filter((s) => s.imageStatus === "ready" && s.imageUrl).length;
  }, [scenes]);

  const readyVoicesCount = useMemo(() => {
    return scenes.filter((s) => s.voiceStatus === "ready" && s.voiceUrl).length;
  }, [scenes]);

  const formatTotalTime = (secs) => {
    const m = Math.floor(secs / 60);
    const s = Math.floor(secs % 60);
    return `${m} phút ${String(s).padStart(2, "0")} giây`;
  };

  const formatDigitalTime = (secs) => {
    const m = Math.floor(secs / 60);
    const s = Math.floor(secs % 60);
    return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  };

  // Lightbox preview helpers
  const scenesWithImages = useMemo(() => {
    return scenes
      .map((s, idx) => (s.imageUrl ? idx : null))
      .filter((idx) => idx !== null);
  }, [scenes]);

  const currentPreviewScene = previewSceneIndex !== null ? scenes[previewSceneIndex] : null;
  const currentImgPos = scenesWithImages.indexOf(previewSceneIndex);
  const hasPrev = currentImgPos > 0;
  const hasNext = currentImgPos >= 0 && currentImgPos < scenesWithImages.length - 1;

  const handlePrevImage = (e) => {
    e?.stopPropagation();
    if (hasPrev) {
      setPreviewSceneIndex(scenesWithImages[currentImgPos - 1]);
    }
  };

  const handleNextImage = (e) => {
    e?.stopPropagation();
    if (hasNext) {
      setPreviewSceneIndex(scenesWithImages[currentImgPos + 1]);
    }
  };

  const handleDownloadImage = async (e) => {
    e?.stopPropagation();
    if (!currentPreviewScene?.imageUrl) return;
    const url = getScriptVideoFileUrl(currentPreviewScene.imageUrl);
    try {
      const res = await fetch(url);
      const blob = await res.blob();
      const blobUrl = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = blobUrl;
      const orderNum = String(currentPreviewScene.order || previewSceneIndex + 1).padStart(2, "0");
      a.download = `Scene_${orderNum}_${currentPreviewScene.id}.png`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(blobUrl);
    } catch {
      window.open(url, "_blank");
    }
  };

  const handleOpenNewTab = (e) => {
    e?.stopPropagation();
    if (!currentPreviewScene?.imageUrl) return;
    const url = getScriptVideoFileUrl(currentPreviewScene.imageUrl);
    window.open(url, "_blank");
  };

  // Keyboard navigation (Esc, ArrowLeft, ArrowRight)
  useEffect(() => {
    if (previewSceneIndex === null) return;

    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        setPreviewSceneIndex(null);
      } else if (e.key === "ArrowLeft") {
        if (hasPrev) {
          setPreviewSceneIndex(scenesWithImages[currentImgPos - 1]);
        }
      } else if (e.key === "ArrowRight") {
        if (hasNext) {
          setPreviewSceneIndex(scenesWithImages[currentImgPos + 1]);
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [previewSceneIndex, currentImgPos, hasPrev, hasNext, scenesWithImages]);

  return (
    <div className="storyboard-workspace">
      {/* Top Compact Header & Sticky Action Bar */}
      <div
        className="storyboard-action-bar"
        style={{
          position: "sticky",
          top: 0,
          zIndex: 40,
          background: "rgba(255, 255, 255, 0.95)",
          backdropFilter: "blur(8px)",
          borderBottom: "1px solid var(--border)",
          padding: "12px 20px",
          margin: "-24px -28px 20px -28px",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          boxShadow: "0 2px 8px rgba(0,0,0,0.04)",
        }}
      >
        {/* Project Meta */}
        <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
          <button
            type="button"
            className="btn btn-outline"
            onClick={onBackToScript}
            style={{ padding: "6px 12px", fontSize: 13, display: "inline-flex", alignItems: "center", gap: 6 }}
          >
            <ArrowLeft size={15} />
            Kịch bản
          </button>
          <div>
            <h2 style={{ margin: 0, fontSize: 15, fontWeight: 700, color: "var(--text)" }}>
              {project?.title || "Storyboard Editor"}
            </h2>
            <div style={{ fontSize: 12, color: "var(--muted)", display: "flex", alignItems: "center", gap: 8 }}>
              <span>{scenes.length} cảnh</span>
              <span>•</span>
              <span>{formatTotalTime(totalDuration)}</span>
            </div>
          </div>
        </div>

        {/* Global Batch & Render CTAs */}
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <button
            type="button"
            className="btn"
            onClick={() => onToggleCharacterConsistency?.(!characterConsistency)}
            title="Bật/Tắt cơ chế tự động khóa diện mạo và trang phục nhân vật qua các cảnh"
            style={{
              fontSize: 13,
              padding: "7px 12px",
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
              background: characterConsistency ? "#fef3c7" : "#f1f5f9",
              color: characterConsistency ? "#92400e" : "#64748b",
              border: `1px solid ${characterConsistency ? "#f59e0b" : "#cbd5e1"}`,
              fontWeight: 600,
              borderRadius: 8,
              cursor: "pointer",
            }}
          >
            <span>{characterConsistency ? "⭐ Nhất quán: BẬT" : "⚪ Nhất quán: TẮT"}</span>
          </button>

          <button
            type="button"
            className="btn btn-outline"
            onClick={() => setIsCharModalOpen(true)}
            style={{ fontSize: 13, padding: "7px 12px", display: "inline-flex", alignItems: "center", gap: 6 }}
          >
            <Users size={15} />
            Nhân vật ({characters.length})
          </button>

          {autoGen?.status === "running" ? (
            <button
              type="button"
              className="btn"
              onClick={onCancelAutoGenerate}
              title="Dừng tiến trình tạo ảnh tự động"
              style={{
                fontSize: 13,
                padding: "7px 12px",
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
                background: "#fef2f2",
                color: "#dc2626",
                border: "1px solid #fca5a5",
                fontWeight: 600,
                cursor: "pointer",
              }}
            >
              <RotateCcw size={14} />
              Dừng tạo ảnh
            </button>
          ) : readyImagesCount < scenes.length ? (
            <button
              type="button"
              className="btn"
              onClick={() => onStartAutoGenerate?.()}
              title="Bắt đầu tạo ảnh tự động bằng Ollama và Fooocus"
              style={{
                fontSize: 13,
                padding: "7px 12px",
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
                background: "#eff6ff",
                color: "#1d4ed8",
                border: "1px solid #93c5fd",
                fontWeight: 600,
                cursor: "pointer",
              }}
            >
              <Sparkles size={14} />
              Tạo ảnh tự động (Local)
            </button>
          ) : null}

          <button
            type="button"
            className="btn btn-outline"
            onClick={onGenerateAllImages}
            disabled={isBatchGeneratingImages}
            style={{ fontSize: 13, padding: "7px 12px", display: "inline-flex", alignItems: "center", gap: 6 }}
          >
            {isBatchGeneratingImages ? (
              <>
                <Loader2 size={14} className="spin" />
                Đang tạo ảnh ({batchImagesProgress.current} / {batchImagesProgress.total})
              </>
            ) : (
              <>
                <ImageIcon size={14} />
                Tạo tất cả ảnh
              </>
            )}
          </button>

          <button
            type="button"
            className="btn btn-outline"
            onClick={handleDownloadAllImagesZip}
            disabled={readyImagesCount === 0 || isDownloadingZip}
            title={
              readyImagesCount > 0
                ? `Tải toàn bộ ${readyImagesCount} ảnh đã tạo về máy dưới dạng 1 file .ZIP`
                : "Chưa có ảnh nào sẵn sàng để tải về"
            }
            style={{
              fontSize: 13,
              padding: "7px 12px",
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
              background: readyImagesCount > 0 ? "#ecfdf5" : "#f8fafc",
              color: readyImagesCount > 0 ? "#047857" : "#94a3b8",
              border: `1px solid ${readyImagesCount > 0 ? "#10b981" : "#cbd5e1"}`,
              fontWeight: readyImagesCount > 0 ? 600 : 500,
              cursor: readyImagesCount > 0 ? "pointer" : "not-allowed",
              opacity: readyImagesCount > 0 ? 1 : 0.65,
            }}
          >
            {isDownloadingZip ? (
              <>
                <Loader2 size={14} className="spin" />
                Đang nén ZIP...
              </>
            ) : (
              <>
                <Download size={14} />
                📥 Tải tất cả ảnh (ZIP) ({readyImagesCount}/{scenes.length})
              </>
            )}
          </button>

          <button
            type="button"
            className="btn btn-outline"
            onClick={onGenerateAllVoices}
            disabled={isBatchGeneratingVoices}
            style={{ fontSize: 13, padding: "7px 12px", display: "inline-flex", alignItems: "center", gap: 6 }}
          >
            {isBatchGeneratingVoices ? (
              <>
                <Loader2 size={14} className="spin" />
                Đang tạo giọng ({batchVoicesProgress.current} / {batchVoicesProgress.total})
              </>
            ) : (
              <>
                <Volume2 size={14} />
                Tạo tất cả giọng đọc
              </>
            )}
          </button>

          <button
            type="button"
            className="btn btn-primary"
            onClick={onCreateVideo}
            style={{
              fontSize: 13.5,
              fontWeight: 700,
              padding: "8px 20px",
              display: "inline-flex",
              alignItems: "center",
              gap: 8,
              boxShadow: "0 2px 8px rgba(59, 108, 246, 0.3)",
            }}
          >
            <Film size={16} />
            TẠO VIDEO
          </button>
        </div>
      </div>

      {/* Real-time Streaming & Batch Progress Banner */}
      {autoGen?.status === "running" && (
        <div
          style={{
            padding: "12px 18px",
            borderRadius: 8,
            background: "#eff6ff",
            border: "1px solid #bfdbfe",
            marginBottom: 16,
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            fontSize: 13.5,
            color: "#1e40af",
            boxShadow: "0 2px 6px rgba(59, 130, 246, 0.08)",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <Loader2 size={18} className="spin" color="#2563eb" />
            <div>
              <div style={{ fontWeight: 600 }}>{autoGen.currentStep || "Đang xử lý tạo ảnh..."}</div>
              <div style={{ fontSize: 12, color: "#60a5fa", marginTop: 2 }}>
                Đã tạo: {autoGen.imagesReady || 0}/{autoGen.totalScenes || scenes.length} ảnh •{" "}
                {autoGen.voicesReady || 0}/{autoGen.totalScenes || scenes.length} giọng đọc • Chế độ:{" "}
                {autoGen.pipelineMode === "batch_all" ? "Tối ưu tổng thời gian" : "Xem ảnh sớm (nhóm 2 cảnh)"}
              </div>
            </div>
          </div>
          <button
            type="button"
            className="btn btn-outline"
            onClick={onCancelAutoGenerate}
            style={{
              padding: "6px 14px",
              fontSize: 12.5,
              fontWeight: 600,
              color: "#dc2626",
              borderColor: "#fca5a5",
              background: "#fff",
              cursor: "pointer",
            }}
          >
            🛑 Dừng tạo ảnh
          </button>
        </div>
      )}

      {autoGen?.status === "cancelled" && (
        <div
          style={{
            padding: "10px 18px",
            borderRadius: 8,
            background: "#fffbeb",
            border: "1px solid #fde68a",
            marginBottom: 16,
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            fontSize: 13,
            color: "#92400e",
          }}
        >
          <div>⚠️ {autoGen.currentStep || "Đã dừng tiến trình tạo ảnh."}</div>
          <button
            type="button"
            className="btn btn-outline"
            onClick={() => onStartAutoGenerate?.()}
            style={{ padding: "4px 12px", fontSize: 12, fontWeight: 600, color: "#b45309", borderColor: "#fcd34d" }}
          >
            ▶️ Tiếp tục tạo ảnh
          </button>
        </div>
      )}

      {autoGen?.status === "error" && (
        <div
          style={{
            padding: "10px 18px",
            borderRadius: 8,
            background: "#fef2f2",
            border: "1px solid #fecaca",
            marginBottom: 16,
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            fontSize: 13,
            color: "#b91c1c",
          }}
        >
          <div>❌ {autoGen.error || autoGen.currentStep || "Lỗi trong quá trình tạo ảnh."}</div>
          <button
            type="button"
            className="btn btn-outline"
            onClick={() => onStartAutoGenerate?.()}
            style={{ padding: "4px 12px", fontSize: 12, fontWeight: 600, color: "#dc2626", borderColor: "#fca5a5" }}
          >
            🔄 Thử lại
          </button>
        </div>
      )}

      {/* Legacy Batch Progress Banner (for manual trigger) */}
      {!autoGen?.status && (isBatchGeneratingImages || isBatchGeneratingVoices) && (
        <div
          style={{
            padding: "10px 18px",
            borderRadius: 8,
            background: "#eff6ff",
            border: "1px solid #bfdbfe",
            marginBottom: 16,
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            fontSize: 13,
            color: "#1e40af",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <Loader2 size={16} className="spin" />
            <span>
              {isBatchGeneratingImages && `Đang tạo hình ảnh: ${batchImagesProgress.current} / ${batchImagesProgress.total} cảnh... `}
              {isBatchGeneratingVoices && `Đang tạo giọng đọc: ${batchVoicesProgress.current} / ${batchVoicesProgress.total} cảnh... `}
            </span>
          </div>
          <span style={{ fontSize: 12, color: "#3b82f6" }}>Vui lòng giữ trang trong khi xử lý</span>
        </div>
      )}

      {/* Character Consistency & Character Profile Banner */}
      <div
        style={{
          padding: "10px 16px",
          borderRadius: 8,
          background: characterConsistency ? "#fffbeb" : "#f8fafc",
          border: `1px solid ${characterConsistency ? "#fde68a" : "#e2e8f0"}`,
          marginBottom: 16,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          flexWrap: "wrap",
          gap: 10,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
            <span style={{ fontSize: 13, fontWeight: 700, color: characterConsistency ? "#92400e" : "#475569" }}>
              ⭐ Khóa nhất quán nhân vật:
            </span>
            <span
              style={{
                fontSize: 11.5,
                padding: "2px 8px",
                borderRadius: 12,
                background: characterConsistency ? "#16a34a" : "#94a3b8",
                color: "#fff",
                fontWeight: 600,
              }}
            >
              {characterConsistency ? "ĐANG BẬT (100% Cố định khuôn mặt & trang phục)" : "ĐANG TẮT"}
            </span>
          </div>

          {characters && characters.length > 0 && (
            <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
              {characters.map((c) => (
                <div
                  key={c.id}
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 5,
                    background: "#ffffff",
                    border: "1px solid #e2e8f0",
                    padding: "3px 10px",
                    borderRadius: 6,
                    fontSize: 12,
                    boxShadow: "0 1px 2px rgba(0,0,0,0.03)",
                  }}
                  title={`${c.name}: ${c.appearance} | ${c.clothing}`}
                >
                  <span style={{ fontWeight: 600, color: "#1e293b" }}>👤 {c.name}</span>
                  <span style={{ color: "#64748b", fontSize: 11 }}>
                    ({c.age ? `${c.age}t` : ""}{c.clothing ? ` · ${c.clothing.slice(0, 30)}...` : ""})
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={() => setIsCharModalOpen(true)}
          style={{
            background: "none",
            border: "none",
            color: "#2563eb",
            fontSize: 12.5,
            fontWeight: 600,
            cursor: "pointer",
            textDecoration: "underline",
            padding: 0,
          }}
        >
          Chỉnh sửa chi tiết diện mạo & trang phục →
        </button>
      </div>

      {/* Main Two-Column Layout */}
      <div
        className="storyboard-grid"
        style={{
          display: "grid",
          gridTemplateColumns: "minmax(0, 1.6fr) minmax(320px, 1fr)",
          gap: 22,
          alignItems: "start",
          paddingBottom: 60,
        }}
      >
        {/* Left Area: Scene Cards List */}
        <div className="scene-list-column">
          {scenes.map((scene, idx) => (
            <SceneCard
              key={scene.id}
              scene={scene}
              index={idx}
              totalScenes={scenes.length}
              isSelected={scene.id === selectedSceneId}
              onSelect={setSelectedSceneId}
              onUpdateNarration={(id, text) => onUpdateScene(id, { narration: text })}
              onGenerateImage={onGenerateImage}
              onUploadImage={onUploadImage}
              onGenerateVoice={onGenerateVoice}
              onMoveUp={onMoveUp}
              onMoveDown={onMoveDown}
              onDuplicate={onDuplicateScene}
              onDelete={onDeleteScene}
              onPreviewImage={setPreviewSceneIndex}
              characterMap={characterMap}
            />
          ))}
        </div>

        {/* Right Area: Selected Scene Editor */}
        <div className="scene-editor-column">
          <SceneEditor
            scene={selectedScene}
            characters={characters}
            onUpdateScene={onUpdateScene}
            onGenerateImage={onGenerateImage}
            onGenerateVoice={onGenerateVoice}
          />
        </div>
      </div>

      {/* Sticky Bottom Summary Bar */}
      <div
        style={{
          position: "fixed",
          bottom: 0,
          left: 0,
          right: 0,
          background: "#fff",
          borderTop: "1px solid var(--border)",
          padding: "10px 24px",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          zIndex: 30,
          boxShadow: "0 -2px 10px rgba(0,0,0,0.05)",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 20, fontSize: 13 }}>
          <span style={{ fontWeight: 600 }}>{scenes.length} cảnh</span>
          <span style={{ color: readyImagesCount === scenes.length ? "#16a34a" : "var(--muted)" }}>
            Ảnh: <strong>{readyImagesCount}</strong> / {scenes.length}
          </span>
          <span style={{ color: readyVoicesCount === scenes.length ? "#16a34a" : "var(--muted)" }}>
            Giọng đọc: <strong>{readyVoicesCount}</strong> / {scenes.length}
          </span>
          <span style={{ color: "var(--muted)" }}>
            Thời lượng: <strong>{formatDigitalTime(totalDuration)}</strong>
          </span>
        </div>

        <button
          type="button"
          className="btn btn-primary"
          onClick={onCreateVideo}
          style={{ padding: "8px 24px", fontWeight: 700, fontSize: 14 }}
        >
          <Film size={16} />
          TẠO VIDEO
        </button>
      </div>

      {/* Character Modal */}
      <CharacterModal
        isOpen={isCharModalOpen}
        onClose={() => setIsCharModalOpen(false)}
        characters={characters}
        onUpdateCharacter={onUpdateCharacter}
      />

      {/* Image Preview Lightbox Modal */}
      {previewSceneIndex !== null && currentPreviewScene && (
        <div
          className="image-lightbox-backdrop"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setPreviewSceneIndex(null);
            }
          }}
        >
          {/* Header Bar */}
          <div
            style={{
              width: "100%",
              maxWidth: 1100,
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              color: "#fff",
              paddingBottom: 6,
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
              <span
                style={{
                  background: "var(--primary)",
                  color: "#fff",
                  fontSize: 12,
                  fontWeight: 700,
                  padding: "4px 10px",
                  borderRadius: 6,
                  letterSpacing: 0.5,
                }}
              >
                SCENE {String(currentPreviewScene.order || previewSceneIndex + 1).padStart(2, "0")}
              </span>
              <span style={{ fontSize: 13, color: "#94a3b8" }}>
                Ảnh {currentImgPos + 1} / {scenesWithImages.length}
              </span>
              {currentPreviewScene.duration && (
                <span
                  style={{
                    fontSize: 12,
                    color: "#cbd5e1",
                    background: "rgba(255,255,255,0.1)",
                    padding: "3px 8px",
                    borderRadius: 4,
                  }}
                >
                  ⏱️ {currentPreviewScene.duration}s
                </span>
              )}
            </div>

            <button
              type="button"
              className="lightbox-toolbar-btn"
              onClick={() => setPreviewSceneIndex(null)}
              title="Đóng xem trước (Phím Esc)"
              style={{
                background: "rgba(255,255,255,0.15)",
                borderRadius: "50%",
                width: 36,
                height: 36,
                padding: 0,
                justifyContent: "center",
              }}
            >
              <X size={18} />
            </button>
          </div>

          {/* Central Image & Nav Arrows */}
          <div
            className="image-lightbox-content"
            onClick={(e) => {
              if (e.target === e.currentTarget) {
                setPreviewSceneIndex(null);
              }
            }}
          >
            {/* Prev Button */}
            <button
              type="button"
              className="lightbox-nav-btn prev"
              disabled={!hasPrev}
              onClick={handlePrevImage}
              title="Ảnh cảnh trước (Phím mũi tên trái ←)"
            >
              <ChevronLeft size={24} />
            </button>

            {/* Large Image */}
            <img
              src={getScriptVideoFileUrl(currentPreviewScene.imageUrl)}
              alt={`Scene ${currentPreviewScene.order}`}
              className="image-lightbox-img"
            />

            {/* Next Button */}
            <button
              type="button"
              className="lightbox-nav-btn next"
              disabled={!hasNext}
              onClick={handleNextImage}
              title="Ảnh cảnh sau (Phím mũi tên phải →)"
            >
              <ChevronRight size={24} />
            </button>
          </div>

          {/* Bottom Card & Action Toolbar */}
          <div
            style={{
              width: "100%",
              maxWidth: 900,
              background: "rgba(15, 23, 42, 0.8)",
              backdropFilter: "blur(12px)",
              WebkitBackdropFilter: "blur(12px)",
              border: "1px solid rgba(255,255,255,0.12)",
              borderRadius: 12,
              padding: "12px 18px",
              boxShadow: "0 10px 30px rgba(0,0,0,0.5)",
              display: "flex",
              flexDirection: "column",
              gap: 10,
            }}
          >
            {/* Narration Quote */}
            {currentPreviewScene.narration && (
              <div
                style={{
                  fontSize: 13.5,
                  lineHeight: 1.5,
                  color: "#f1f5f9",
                  textAlign: "center",
                  fontStyle: "italic",
                  maxHeight: 60,
                  overflowY: "auto",
                }}
              >
                &ldquo;{currentPreviewScene.narration}&rdquo;
              </div>
            )}

            {/* Toolbar Buttons */}
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                flexWrap: "wrap",
                gap: 10,
                borderTop: currentPreviewScene.narration ? "1px solid rgba(255,255,255,0.08)" : "none",
                paddingTop: currentPreviewScene.narration ? 8 : 0,
              }}
            >
              <button
                type="button"
                className="lightbox-toolbar-btn"
                onClick={handleOpenNewTab}
                title="Mở ảnh trong tab mới để xem kích thước 100%"
              >
                <ExternalLink size={14} />
                <span>Mở tab mới</span>
              </button>

              <button
                type="button"
                className="lightbox-toolbar-btn"
                onClick={handleDownloadImage}
                title="Tải ảnh độ phân giải cao về máy"
              >
                <Download size={14} />
                <span>Tải ảnh về</span>
              </button>

              <button
                type="button"
                className="lightbox-toolbar-btn"
                onClick={() => {
                  onGenerateImage(currentPreviewScene.id);
                }}
                title="Tạo lại ảnh cho cảnh này bằng AI"
              >
                <RotateCcw size={14} />
                <span>Tạo lại ảnh</span>
              </button>

              <button
                type="button"
                className="lightbox-toolbar-btn"
                onClick={() => setPreviewSceneIndex(null)}
                style={{ color: "#94a3b8" }}
              >
                <X size={14} />
                <span>Đóng (Esc)</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
