import { useState } from "react";
import { X, Type, Check, Sparkles } from "lucide-react";

export default function SubtitleModal({
  isOpen,
  settings,
  onSave,
  onClose,
}) {
  if (!isOpen) return null;

  const [localSettings, setLocalSettings] = useState({
    showSubtitles: settings?.showSubtitles ?? true,
    subtitleMode: settings?.subtitleMode || "WORD_HIGHLIGHT",
    subtitlePosition: settings?.subtitlePosition || "bottom",
    subtitleFontSize: settings?.subtitleFontSize || 54,
    subtitleColor: settings?.subtitleColor || "#FFFFFF",
    subtitleHighlightColor: settings?.subtitleHighlightColor || "#FBBF24",
    subtitleAnimation: settings?.subtitleAnimation || "WORD_HIGHLIGHT",
  });

  const highlightColors = [
    { label: "Vàng kim", value: "#FBBF24" },
    { label: "Xanh Cyan", value: "#38BDF8" },
    { label: "Xanh lá", value: "#4ADE80" },
    { label: "Cam rực", value: "#FB923C" },
    { label: "Tím hồng", value: "#E879F9" },
  ];

  const handleSave = () => {
    onSave(localSettings);
    onClose();
  };

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        backgroundColor: "rgba(15, 23, 42, 0.7)",
        backdropFilter: "blur(6px)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        zIndex: 1050,
        padding: 20,
      }}
    >
      <div
        className="panel"
        style={{
          width: "100%",
          maxWidth: 540,
          borderRadius: 16,
          padding: 24,
          boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.25)",
          background: "#fff",
        }}
      >
        {/* Header */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 20 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <div
              style={{
                width: 36,
                height: 36,
                borderRadius: 10,
                background: "var(--primary-soft)",
                color: "var(--primary)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Type size={18} />
            </div>
            <div>
              <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700 }}>Cài đặt Phụ đề Video</h3>
              <p style={{ margin: 0, fontSize: 12, color: "var(--muted)" }}>
                Tự động đồng bộ và hiển thị phụ đề theo giọng đọc AI
              </p>
            </div>
          </div>
          <button
            type="button"
            className="btn btn-ghost"
            onClick={onClose}
            style={{ width: 32, height: 32, padding: 0, borderRadius: "50%" }}
          >
            <X size={16} />
          </button>
        </div>

        {/* Form Body */}
        <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
          {/* Toggle showSubtitles */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              padding: "12px 16px",
              borderRadius: 10,
              background: "#f8fafc",
              border: "1px solid #e2e8f0",
            }}
          >
            <div>
              <div style={{ fontSize: 13.5, fontWeight: 600, color: "#1e293b" }}>Hiển thị phụ đề</div>
              <div style={{ fontSize: 11.5, color: "#64748b" }}>Hiện chữ chạy trên video đồng bộ theo lời dẫn</div>
            </div>
            <label style={{ position: "relative", display: "inline-block", width: 44, height: 24 }}>
              <input
                type="checkbox"
                checked={localSettings.showSubtitles}
                onChange={(e) => setLocalSettings({ ...localSettings, showSubtitles: e.target.checked })}
                style={{ opacity: 0, width: 0, height: 0 }}
              />
              <span
                style={{
                  position: "absolute",
                  cursor: "pointer",
                  inset: 0,
                  backgroundColor: localSettings.showSubtitles ? "var(--primary)" : "#cbd5e1",
                  borderRadius: 24,
                  transition: ".2s",
                }}
              >
                <span
                  style={{
                    position: "absolute",
                    height: 18,
                    width: 18,
                    left: localSettings.showSubtitles ? 23 : 3,
                    bottom: 3,
                    backgroundColor: "white",
                    borderRadius: "50%",
                    transition: ".2s",
                  }}
                />
              </span>
            </label>
          </div>

          {localSettings.showSubtitles && (
            <>
              {/* Subtitle Mode */}
              <div>
                <label className="field-label" style={{ fontSize: 12.5, fontWeight: 600, marginBottom: 8, display: "block" }}>
                  Kiểu hiển thị
                </label>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                  <button
                    type="button"
                    className={`btn ${localSettings.subtitleMode === "WORD_HIGHLIGHT" ? "btn-primary" : "btn-outline"}`}
                    onClick={() => setLocalSettings({ ...localSettings, subtitleMode: "WORD_HIGHLIGHT" })}
                    style={{ fontSize: 12.5, padding: "10px 12px", justifyContent: "center" }}
                  >
                    <Sparkles size={14} />
                    Highlight theo lời đọc
                  </button>
                  <button
                    type="button"
                    className={`btn ${localSettings.subtitleMode === "NORMAL" ? "btn-primary" : "btn-outline"}`}
                    onClick={() => setLocalSettings({ ...localSettings, subtitleMode: "NORMAL" })}
                    style={{ fontSize: 12.5, padding: "10px 12px", justifyContent: "center" }}
                  >
                    Bình thường (Hiện theo câu)
                  </button>
                </div>
              </div>

              {/* Position & Font Size */}
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
                <div>
                  <label className="field-label" style={{ fontSize: 12.5, fontWeight: 600, marginBottom: 6, display: "block" }}>
                    Vị trí hiển thị
                  </label>
                  <select
                    className="select-input"
                    value={localSettings.subtitlePosition}
                    onChange={(e) => setLocalSettings({ ...localSettings, subtitlePosition: e.target.value })}
                    style={{ width: "100%", fontSize: 12.5 }}
                  >
                    <option value="bottom">Dưới cùng (Bottom Center)</option>
                    <option value="center">Ở giữa (Center)</option>
                  </select>
                </div>

                <div>
                  <label className="field-label" style={{ fontSize: 12.5, fontWeight: 600, marginBottom: 6, display: "block" }}>
                    Cỡ chữ (1080p)
                  </label>
                  <select
                    className="select-input"
                    value={localSettings.subtitleFontSize}
                    onChange={(e) => setLocalSettings({ ...localSettings, subtitleFontSize: parseInt(e.target.value) })}
                    style={{ width: "100%", fontSize: 12.5 }}
                  >
                    <option value={44}>Nhỏ (44 px)</option>
                    <option value={54}>Vừa (54 px - Tiêu chuẩn)</option>
                    <option value={64}>Lớn (64 px)</option>
                  </select>
                </div>
              </div>

              {/* Highlight Color Selection */}
              {localSettings.subtitleMode === "WORD_HIGHLIGHT" && (
                <div>
                  <label className="field-label" style={{ fontSize: 12.5, fontWeight: 600, marginBottom: 8, display: "block" }}>
                    Màu sắc điểm nhấn (Highlight)
                  </label>
                  <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
                    {highlightColors.map((c) => (
                      <button
                        key={c.value}
                        type="button"
                        onClick={() => setLocalSettings({ ...localSettings, subtitleHighlightColor: c.value })}
                        style={{
                          width: 32,
                          height: 32,
                          borderRadius: "50%",
                          background: c.value,
                          border: localSettings.subtitleHighlightColor === c.value ? "3px solid #0f172a" : "2px solid #e2e8f0",
                          cursor: "pointer",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          boxShadow: "0 2px 5px rgba(0,0,0,0.1)",
                        }}
                        title={c.label}
                      >
                        {localSettings.subtitleHighlightColor === c.value && <Check size={14} color="#0f172a" />}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Preview Box */}
              <div
                style={{
                  padding: "16px 20px",
                  borderRadius: 10,
                  background: "#0f172a",
                  color: "#fff",
                  textAlign: "center",
                  boxShadow: "inset 0 2px 4px rgba(0,0,0,0.3)",
                }}
              >
                <div style={{ fontSize: 11, color: "#94a3b8", marginBottom: 6 }}>Xem trước hiển thị:</div>
                <div style={{ fontSize: 17, fontWeight: 700, letterSpacing: 0.3, textShadow: "0 2px 4px #000" }}>
                  {localSettings.subtitleMode === "WORD_HIGHLIGHT" ? (
                    <span>
                      Ethan walked{" "}
                      <span style={{ color: localSettings.subtitleHighlightColor }}>slowly</span>{" "}
                      toward the lake...
                    </span>
                  ) : (
                    <span>Ethan walked slowly toward the lake...</span>
                  )}
                </div>
              </div>
            </>
          )}
        </div>

        {/* Modal Actions */}
        <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 22, paddingTop: 14, borderTop: "1px solid #e2e8f0" }}>
          <button type="button" className="btn btn-outline" onClick={onClose}>
            Hủy
          </button>
          <button type="button" className="btn btn-primary" onClick={handleSave}>
            Lưu cài đặt
          </button>
        </div>
      </div>
    </div>
  );
}
