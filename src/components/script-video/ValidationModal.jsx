import { AlertTriangle, X, Sparkles, Volume2, Image as ImageIcon } from "lucide-react";

export default function ValidationModal({
  isOpen,
  onClose,
  missingImages = [],
  missingVoices = [],
  onFixMissing,
}) {
  if (!isOpen) return null;

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        backgroundColor: "rgba(15, 23, 42, 0.65)",
        backdropFilter: "blur(4px)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        zIndex: 1000,
        padding: 20,
      }}
      onClick={onClose}
    >
      <div
        className="panel"
        style={{
          width: "100%",
          maxWidth: 520,
          borderRadius: 14,
          padding: 24,
          boxShadow: "0 20px 40px rgba(0,0,0,0.2)",
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div style={{ display: "flex", alignItems: "flex-start", gap: 14 }}>
          <div
            style={{
              width: 44,
              height: 44,
              borderRadius: "50%",
              background: "#fee2e2",
              color: "#dc2626",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              flexShrink: 0,
            }}
          >
            <AlertTriangle size={22} />
          </div>

          <div style={{ flex: 1 }}>
            <h3 style={{ margin: "0 0 6px", fontSize: 17, fontWeight: 700, color: "#1e293b" }}>
              Chưa thể tạo video
            </h3>
            <p style={{ margin: 0, fontSize: 13.5, color: "#64748b", lineHeight: 1.5 }}>
              Mỗi phân cảnh cần có đầy đủ hình ảnh và giọng đọc sẵn sàng trước khi kết xuất video.
            </p>

            <div style={{ marginTop: 16, display: "flex", flexDirection: "column", gap: 12 }}>
              {missingImages.length > 0 && (
                <div
                  style={{
                    padding: "10px 14px",
                    borderRadius: 8,
                    background: "#fff1f2",
                    border: "1px solid #fecdd3",
                    fontSize: 13,
                    color: "#9f1239",
                  }}
                >
                  <div style={{ fontWeight: 600, display: "flex", alignItems: "center", gap: 6, marginBottom: 4 }}>
                    <ImageIcon size={14} />
                    {missingImages.length} cảnh chưa có hình ảnh:
                  </div>
                  <div style={{ color: "#be123c", fontSize: 12.5 }}>
                    {missingImages.map((s) => `Scene ${String(s.order).padStart(2, "0")}`).join(", ")}
                  </div>
                </div>
              )}

              {missingVoices.length > 0 && (
                <div
                  style={{
                    padding: "10px 14px",
                    borderRadius: 8,
                    background: "#fffbeb",
                    border: "1px solid #fde68a",
                    fontSize: 13,
                    color: "#92400e",
                  }}
                >
                  <div style={{ fontWeight: 600, display: "flex", alignItems: "center", gap: 6, marginBottom: 4 }}>
                    <Volume2 size={14} />
                    {missingVoices.length} cảnh chưa có giọng đọc:
                  </div>
                  <div style={{ color: "#b45309", fontSize: 12.5 }}>
                    {missingVoices.map((s) => `Scene ${String(s.order).padStart(2, "0")}`).join(", ")}
                  </div>
                </div>
              )}
            </div>

            <div style={{ marginTop: 22, display: "flex", justifyContent: "flex-end", gap: 10 }}>
              <button type="button" className="btn btn-outline" onClick={onClose}>
                Hủy
              </button>
              <button
                type="button"
                className="btn btn-primary"
                onClick={onFixMissing}
                style={{ display: "inline-flex", alignItems: "center", gap: 6 }}
              >
                <Sparkles size={15} />
                Tạo các tài nguyên còn thiếu
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
