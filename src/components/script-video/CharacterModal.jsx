import { useState } from "react";
import { X, Users, User, Save, Sparkles } from "lucide-react";

export default function CharacterModal({
  isOpen,
  onClose,
  characters = [],
  onUpdateCharacter,
}) {
  const [editingChars, setEditingChars] = useState({});

  if (!isOpen) return null;

  const handleChange = (charId, field, value) => {
    setEditingChars((prev) => ({
      ...prev,
      [charId]: {
        ...(prev[charId] || {}),
        [field]: value,
      },
    }));
  };

  const handleSaveChar = (char) => {
    const changes = editingChars[char.id];
    if (changes) {
      onUpdateCharacter(char.id, changes);
    }
  };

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
          maxWidth: 680,
          maxHeight: "85vh",
          display: "flex",
          flexDirection: "column",
          borderRadius: 14,
          padding: 0,
          overflow: "hidden",
          boxShadow: "0 20px 40px rgba(0,0,0,0.2)",
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div
          style={{
            padding: "16px 22px",
            borderBottom: "1px solid var(--border)",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            background: "#fff",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <div
              style={{
                width: 34,
                height: 34,
                borderRadius: 8,
                background: "var(--primary-soft)",
                color: "var(--primary)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Users size={18} />
            </div>
            <div>
              <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700 }}>Hồ sơ nhân vật đồng nhất</h3>
              <p style={{ margin: 0, fontSize: 12.5, color: "var(--muted)" }}>
                Đảm bảo nhân vật giữ nguyên ngoại hình & trang phục trong suốt câu chuyện
              </p>
            </div>
          </div>
          <button
            type="button"
            className="btn btn-ghost"
            onClick={onClose}
            style={{ width: 32, height: 32, padding: 0, borderRadius: "50%" }}
          >
            <X size={18} />
          </button>
        </div>

        {/* Modal Body */}
        <div style={{ padding: 22, overflowY: "auto", flex: 1, display: "flex", flexDirection: "column", gap: 18 }}>
          <div
            style={{
              padding: "11px 15px",
              borderRadius: 8,
              background: "#eff6ff",
              border: "1px solid #bfdbfe",
              fontSize: 12.5,
              color: "#1e40af",
              display: "flex",
              alignItems: "flex-start",
              gap: 9,
              lineHeight: 1.45,
            }}
          >
            <Sparkles size={16} color="#2563eb" style={{ flexShrink: 0, marginTop: 2 }} />
            <div>
              <strong>Cơ chế Nhất Quán Nhân Vật (Consistency Engine):</strong> Các đặc điểm diện mạo (gương mặt, mắt, râu tóc, tuổi tác) và trang phục bên dưới được khóa cố định và tự động bơm vào tất cả hình ảnh phân cảnh có nhân vật xuất hiện, đảm bảo AI sinh ảnh 100% đồng nhất từ đầu đến cuối video.
            </div>
          </div>

          {characters.map((char) => {
            const current = { ...char, ...(editingChars[char.id] || {}) };
            const isDirty = Boolean(editingChars[char.id]);

            return (
              <div
                key={char.id}
                style={{
                  border: "1px solid var(--border)",
                  borderRadius: 10,
                  padding: 16,
                  background: "#fafbff",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 12 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                    <div
                      style={{
                        width: 32,
                        height: 32,
                        borderRadius: "50%",
                        background: "#e0e7ff",
                        color: "#3730a3",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        fontWeight: 700,
                        fontSize: 13,
                      }}
                    >
                      <User size={16} />
                    </div>
                    <div>
                      <span style={{ fontWeight: 700, fontSize: 15 }}>{current.name}</span>
                      <span style={{ marginLeft: 8, fontSize: 12, color: "var(--muted)" }}>
                        {current.age ? `${current.age} tuổi` : ""} · {current.gender || "Nhân vật"}
                      </span>
                    </div>
                  </div>

                  {isDirty && (
                    <button
                      type="button"
                      className="btn btn-primary"
                      onClick={() => handleSaveChar(char)}
                      style={{ padding: "4px 12px", fontSize: 12, borderRadius: 6 }}
                    >
                      <Save size={13} />
                      Lưu
                    </button>
                  )}
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                  <div>
                    <label className="field-label" style={{ fontSize: 12 }}>
                      Diện mạo (Appearance)
                    </label>
                    <textarea
                      className="input-text"
                      rows={2}
                      value={current.appearance || ""}
                      onChange={(e) => handleChange(char.id, "appearance", e.target.value)}
                      placeholder="Khuôn mặt, màu tóc, vóc dáng..."
                      style={{ fontSize: 12.5, lineHeight: 1.4 }}
                    />
                  </div>
                  <div>
                    <label className="field-label" style={{ fontSize: 12 }}>
                      Trang phục (Clothing)
                    </label>
                    <textarea
                      className="input-text"
                      rows={2}
                      value={current.clothing || ""}
                      onChange={(e) => handleChange(char.id, "clothing", e.target.value)}
                      placeholder="Quần áo đặc trưng..."
                      style={{ fontSize: 12.5, lineHeight: 1.4 }}
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Modal Footer */}
        <div
          style={{
            padding: "14px 22px",
            borderTop: "1px solid var(--border)",
            display: "flex",
            justifyContent: "flex-end",
            background: "#fff",
          }}
        >
          <button type="button" className="btn btn-primary" onClick={onClose} style={{ padding: "8px 20px" }}>
            Đóng
          </button>
        </div>
      </div>
    </div>
  );
}
