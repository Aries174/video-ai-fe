import { useState } from "react";
import {
  FileText,
  Sparkles,
  Camera,
  Film,
  Clock,
  Users,
  Move,
  ChevronDown,
  ChevronUp,
} from "lucide-react";

export default function SceneEditor({
  scene,
  characters = [],
  onUpdateScene,
  onGenerateImage,
  onGenerateVoice,
}) {
  const [showPromptDetails, setShowPromptDetails] = useState(true);

  if (!scene) {
    return (
      <div className="panel" style={{ padding: 24, textAlign: "center", color: "var(--muted)" }}>
        <p style={{ margin: 0, fontSize: 13.5 }}>Chọn một cảnh bên trái để chỉnh sửa chi tiết.</p>
      </div>
    );
  }

  const handleCharToggle = (charId) => {
    const current = scene.characters || [];
    const updated = current.includes(charId)
      ? current.filter((id) => id !== charId)
      : [...current, charId];
    onUpdateScene(scene.id, { characters: updated });
  };

  return (
    <div className="panel scene-editor-panel" style={{ padding: 20, position: "sticky", top: 16 }}>
      {/* Header */}
      <div className="panel-header" style={{ marginBottom: 16, paddingBottom: 10, borderBottom: "1px solid var(--border)" }}>
        <div>
          <h3 className="panel-title" style={{ fontSize: 15 }}>
            <Film size={16} color="var(--primary)" />
            Cài đặt cảnh #{scene.order}
          </h3>
          <p className="panel-subtitle">Chỉnh sửa mô tả hình ảnh, lời thoại và hiệu ứng</p>
        </div>
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
        {/* Narration */}
        <div>
          <label className="field-label" style={{ display: "flex", alignItems: "center", gap: 6 }}>
            <FileText size={14} color="var(--muted)" />
            Lời thoại / Narration
          </label>
          <textarea
            className="input-text"
            rows={3}
            value={scene.narration}
            onChange={(e) => onUpdateScene(scene.id, { narration: e.target.value })}
            placeholder="Nội dung lời thoại cho cảnh này..."
            style={{ width: "100%", fontSize: 13, lineHeight: 1.5, resize: "vertical" }}
          />
        </div>

        {/* Visual Description */}
        <div>
          <label className="field-label" style={{ display: "flex", alignItems: "center", gap: 6 }}>
            <Camera size={14} color="var(--muted)" />
            Mô tả hình ảnh
          </label>
          <textarea
            className="input-text"
            rows={2}
            value={scene.visualDescription}
            onChange={(e) => onUpdateScene(scene.id, { visualDescription: e.target.value })}
            placeholder="Mô tả bối cảnh và hành động..."
            style={{ width: "100%", fontSize: 13, lineHeight: 1.5, resize: "vertical" }}
          />
        </div>

        {/* Image Prompt (Collapsible) */}
        <div style={{ border: "1px solid var(--border)", borderRadius: 8, padding: 12, background: "#fafbff" }}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              cursor: "pointer",
              userSelect: "none",
            }}
            onClick={() => setShowPromptDetails(!showPromptDetails)}
          >
            <span style={{ fontSize: 12.5, fontWeight: 600, color: "var(--text)", display: "flex", alignItems: "center", gap: 6 }}>
              <Sparkles size={14} color="var(--primary)" />
              Prompt hình ảnh AI
            </span>
            {showPromptDetails ? <ChevronUp size={15} color="var(--muted)" /> : <ChevronDown size={15} color="var(--muted)" />}
          </div>

          {showPromptDetails && (
            <div style={{ marginTop: 10 }}>
              <label style={{ fontSize: 11.5, color: "var(--muted)", fontWeight: 500, display: "block", marginBottom: 4 }}>
                Positive Prompt (Visual Prompt)
              </label>
              <textarea
                className="input-text"
                rows={3}
                value={scene.imagePrompt || scene.visual_prompt || ""}
                onChange={(e) => onUpdateScene(scene.id, { imagePrompt: e.target.value, visual_prompt: e.target.value })}
                placeholder="Image prompt gửi đến AI..."
                style={{ width: "100%", fontSize: 12.5, lineHeight: 1.5, resize: "vertical", background: "#fff", marginBottom: 10 }}
              />

              <label style={{ fontSize: 11.5, color: "var(--muted)", fontWeight: 500, display: "block", marginBottom: 4 }}>
                Negative Prompt (Loại trừ lỗi giải phẫu & trang phục sai)
              </label>
              <textarea
                className="input-text"
                rows={2}
                value={scene.negativePrompt || scene.negative_prompt || ""}
                onChange={(e) => onUpdateScene(scene.id, { negativePrompt: e.target.value, negative_prompt: e.target.value })}
                placeholder="Negative prompt loại trừ các chi tiết không mong muốn..."
                style={{ width: "100%", fontSize: 12, lineHeight: 1.4, resize: "vertical", background: "#fff" }}
              />

              {scene.staleImage && (
                <div style={{ marginTop: 8, padding: "6px 10px", background: "#fff7ed", border: "1px solid #fdba74", borderRadius: 6, fontSize: 11.5, color: "#c2410c", display: "flex", alignItems: "center", gap: 6 }}>
                  <span>⚠️ Prompt đã thay đổi so với ảnh hiện tại. Bấm "Tạo lại ảnh theo prompt" để đồng bộ.</span>
                </div>
              )}

              <div style={{ marginTop: 8, display: "flex", justifyContent: "flex-end" }}>
                <button
                  type="button"
                  className="btn btn-outline"
                  onClick={() => onGenerateImage(scene.id)}
                  style={{ padding: "5px 12px", fontSize: 12, borderRadius: 6 }}
                >
                  <Sparkles size={13} />
                  Tạo lại ảnh theo prompt
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Characters In Scene */}
        {characters && characters.length > 0 && (
          <div>
            <label className="field-label" style={{ display: "flex", alignItems: "center", gap: 6 }}>
              <Users size={14} color="var(--muted)" />
              Nhân vật trong cảnh
            </label>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
              {characters.map((char) => {
                const isChecked = (scene.characters || []).includes(char.id);
                return (
                  <button
                    key={char.id}
                    type="button"
                    className={`btn ${isChecked ? "btn-primary" : "btn-outline"}`}
                    onClick={() => handleCharToggle(char.id)}
                    style={{ fontSize: 12, padding: "4px 10px", borderRadius: 16 }}
                  >
                    {char.name}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Duration */}
        <div>
          <div className="row-between" style={{ marginBottom: 6 }}>
            <label className="field-label" style={{ margin: 0, display: "flex", alignItems: "center", gap: 6 }}>
              <Clock size={14} color="var(--muted)" />
              Thời lượng cảnh
            </label>
            <span style={{ fontSize: 12.5, fontWeight: 600, color: "var(--primary)" }}>
              {scene.duration}s
            </span>
          </div>
          <input
            type="range"
            className="range-slider"
            min="2.0"
            max="15.0"
            step="0.5"
            value={scene.duration}
            onChange={(e) => onUpdateScene(scene.id, { duration: parseFloat(e.target.value) })}
          />
        </div>

        {/* Motion Effect */}
        <div>
          <label className="field-label" style={{ display: "flex", alignItems: "center", gap: 6 }}>
            <Move size={14} color="var(--muted)" />
            Chuyển động (Motion Effect)
          </label>
          <select
            className="select-input"
            value={scene.motionEffect || "auto"}
            onChange={(e) => onUpdateScene(scene.id, { motionEffect: e.target.value })}
          >
            <option value="auto">Tự động (Ken Burns chuyển cảnh)</option>
            <option value="none">Không chuyển động</option>
            <option value="zoom_in">Zoom In nhẹ</option>
            <option value="zoom_out">Zoom Out nhẹ</option>
            <option value="pan_left">Pan trái</option>
            <option value="pan_right">Pan phải</option>
          </select>
        </div>

        {/* Transition */}
        <div>
          <label className="field-label">Chuyển cảnh (Transition)</label>
          <select
            className="select-input"
            value={scene.transition || "fade"}
            onChange={(e) => onUpdateScene(scene.id, { transition: e.target.value })}
          >
            <option value="fade">Fade</option>
            <option value="cut">Cut</option>
            <option value="cross_dissolve">Cross Dissolve</option>
          </select>
        </div>
      </div>
    </div>
  );
}
