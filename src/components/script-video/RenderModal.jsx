import { Film, Loader2, Sparkles, CheckCircle2 } from "lucide-react";

export default function RenderModal({
  isOpen,
  progress = 0,
  stage = "Chuẩn bị dữ liệu",
  error = null,
  onCancel,
}) {
  if (!isOpen) return null;

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        backgroundColor: "rgba(15, 23, 42, 0.75)",
        backdropFilter: "blur(6px)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        zIndex: 1100,
        padding: 20,
      }}
    >
      <div
        className="panel"
        style={{
          width: "100%",
          maxWidth: 500,
          borderRadius: 16,
          padding: 30,
          textAlign: "center",
          boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.25)",
        }}
      >
        <div
          style={{
            width: 64,
            height: 64,
            borderRadius: "50%",
            background: error ? "#fee2e2" : "var(--primary-soft)",
            color: error ? "#ef4444" : "var(--primary)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            margin: "0 auto 18px",
          }}
        >
          {error ? (
            <Film size={28} />
          ) : progress >= 100 ? (
            <CheckCircle2 size={32} color="#16a34a" />
          ) : (
            <Loader2 size={32} className="spin" />
          )}
        </div>

        <h3 style={{ margin: "0 0 8px", fontSize: 19, fontWeight: 700 }}>
          {error ? "Tạo video thất bại" : "Đang tạo video..."}
        </h3>
        <p style={{ margin: "0 0 20px", fontSize: 13.5, color: "var(--muted)" }}>
          {error || stage || "Vui lòng đợi hệ thống ghép các phân cảnh và giọng đọc AI"}
        </p>

        {/* Progress Bar */}
        {!error && (
          <div style={{ marginBottom: 18 }}>
            <div
              style={{
                width: "100%",
                height: 10,
                borderRadius: 999,
                background: "#e2e8f0",
                overflow: "hidden",
                position: "relative",
              }}
            >
              <div
                style={{
                  height: "100%",
                  width: `${Math.min(100, Math.max(5, progress))}%`,
                  background: "linear-gradient(90deg, #3b82f6, #2563eb)",
                  borderRadius: 999,
                  transition: "width 0.3s ease",
                }}
              />
            </div>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                fontSize: 12.5,
                color: "#64748b",
                marginTop: 8,
                fontWeight: 600,
              }}
            >
              <span>{stage}</span>
              <span>{progress}%</span>
            </div>
          </div>
        )}

        {error && (
          <div style={{ marginTop: 20 }}>
            <button type="button" className="btn btn-outline" onClick={onCancel}>
              Đóng và kiểm tra lại
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
