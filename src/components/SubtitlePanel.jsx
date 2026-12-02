import { useRef } from "react";
import { Type, Plus, Trash2, EyeOff, RotateCcw } from "lucide-react";
import Toggle from "./Toggle";

function normalizeHex(hex, fallback = "#ffffff") {
    if (!hex) return fallback;
    let h = String(hex).trim();
    if (!h.startsWith("#")) h = "#" + h;
    if (h.length === 4) {
        h = "#" + h[1] + h[1] + h[2] + h[2] + h[3] + h[3];
    }
    return /^#[0-9A-Fa-f]{6}$/.test(h) ? h : fallback;
}

function ColorPickerInput({ value, onChange, disabled, fallback = "#ffffff" }) {
    const inputRef = useRef(null);
    const safeHex = normalizeHex(value, fallback);

    return (
        <div className="color-input">
            <div
                onClick={() => {
                    if (!disabled) inputRef.current?.click();
                }}
                title="Nhấp để chọn màu"
                style={{
                    width: 38,
                    height: 36,
                    borderRadius: 8,
                    border: "1px solid var(--border-strong, #ccc)",
                    background: safeHex,
                    cursor: disabled ? "not-allowed" : "pointer",
                    flexShrink: 0,
                    boxShadow: "0 1px 2px rgba(0,0,0,0.12)",
                    position: "relative",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                }}
            >
                <input
                    ref={inputRef}
                    type="color"
                    value={safeHex}
                    onChange={(e) => onChange?.(e.target.value)}
                    disabled={disabled}
                    style={{
                        position: "absolute",
                        opacity: 0,
                        width: 0,
                        height: 0,
                        pointerEvents: "none",
                        padding: 0,
                        border: "none",
                    }}
                />
            </div>
            <input
                type="text"
                className="input-text"
                value={(value || safeHex).toUpperCase()}
                onChange={(e) => {
                    let v = e.target.value.trim();
                    if (!v.startsWith("#") && v.length > 0) v = "#" + v;
                    onChange?.(v);
                }}
                disabled={disabled}
                placeholder={fallback}
                maxLength={7}
                style={{ flex: 1, fontFamily: "monospace", fontSize: 13 }}
            />
        </div>
    );
}

const FONT_OPTIONS = [
    "Arial",
    "Roboto",
    "Inter",
    "Times New Roman",
    "Verdana",
    "Tahoma",
    "Georgia",
    "Courier New",
];

const DEFAULT_BLUR_CFG = {
    enabled: false,
    x: 0.1,
    y: 0.8,
    width: 0.8,
    height: 0.1,
    intensity: 60,
};

export default function SubtitlePanel({
    subtitleConfig = {},
    setSubtitleConfig,
    blurRegion,
    setBlurRegion,
    onBlurInteract,
    textBoxes = [],
    onAddTextBox,
    setTextBoxes,
}) {
    const update = (patch) => setSubtitleConfig?.((p) => ({ ...p, ...patch }));
    const cfg = subtitleConfig || {};
    const blurCfg = { ...DEFAULT_BLUR_CFG, ...(blurRegion || {}) };
    const safeTextBoxes = Array.isArray(textBoxes) ? textBoxes : [];

    const updateBlur = (patch) => {
        setBlurRegion?.((prev) => ({
            ...DEFAULT_BLUR_CFG,
            ...(prev || {}),
            ...patch,
        }));
        onBlurInteract?.();
    };

    const handleBlurWidthChange = (pctVal) => {
        const newW = Math.max(0.05, Math.min(1.0, pctVal / 100));
        const curX = blurCfg.x ?? 0.1;
        const curW = blurCfg.width ?? 0.8;
        const cx = curX + curW / 2;
        const newX = Math.max(0, Math.min(1 - newW, cx - newW / 2));
        updateBlur({
            width: Number(newW.toFixed(4)),
            x: Number(newX.toFixed(4)),
        });
    };

    const handleBlurHeightChange = (pctVal) => {
        const newH = Math.max(0.02, Math.min(0.5, pctVal / 100));
        const curY = blurCfg.y ?? 0.8;
        const curH = blurCfg.height ?? 0.1;
        const cy = curY + curH / 2;
        const newY = Math.max(0, Math.min(1 - newH, cy - newH / 2));
        updateBlur({
            height: Number(newH.toFixed(4)),
            y: Number(newY.toFixed(4)),
        });
    };

    const handleResetBlurPosition = () => {
        updateBlur({
            x: 0.1,
            y: 0.8,
            width: 0.8,
            height: 0.1,
        });
    };

    const updateTextBox = (id, patch) =>
        setTextBoxes?.((prev) => (prev || []).map((tb) => tb.id === id ? { ...tb, ...patch } : tb));

    const removeTextBox = (id) =>
        setTextBoxes?.((prev) => (prev || []).filter((tb) => tb.id !== id));

    return (
        <section className="panel">
            <div className="row-between" style={{ marginBottom: 12 }}>
                <h3 className="panel-title">
                    <Type size={16} color="#3b6cf6" /> Hiển thị phụ đề (subtitle)
                </h3>
                <Toggle
                    checked={cfg.enabled}
                    onChange={(v) => update({ enabled: v })}
                />
            </div>

            {/* ===== Làm mờ chữ/phụ đề gốc (Blur Text Region - độc lập với Hiển thị phụ đề) ===== */}
            {setBlurRegion && (
                <div
                    style={{
                        marginBottom: 14,
                        padding: "12px 14px",
                        border: blurCfg.enabled
                            ? "1.5px solid #06b6d4"
                            : "1px solid var(--border)",
                        borderRadius: 10,
                        background: blurCfg.enabled
                            ? "rgba(6, 182, 212, 0.06)"
                            : !cfg.enabled
                            ? "rgba(245, 158, 11, 0.05)"
                            : "var(--panel-2, #fafbff)",
                    }}
                >
                    <div className="row-between" style={{ alignItems: "center" }}>
                        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                            <EyeOff size={15} color="#0891b2" />
                            <div>
                                <div style={{ fontSize: 13.5, fontWeight: 600 }}>
                                    Làm mờ chữ/phụ đề gốc
                                </div>
                                <div style={{ fontSize: 11.5, color: "var(--muted)" }}>
                                    {blurCfg.enabled
                                        ? "Đang bật — kéo/chỉnh khung mờ trực tiếp trên video preview"
                                        : !cfg.enabled
                                        ? "Phụ đề đang TẮT · Bật để che mờ chữ gốc trên video"
                                        : "Độc lập với phụ đề mới (có thể làm mờ trước khi chèn phụ đề)"}
                                </div>
                            </div>
                        </div>
                        <Toggle
                            checked={!!blurCfg.enabled}
                            onChange={(v) => updateBlur({ enabled: v })}
                        />
                    </div>

                    {(blurCfg.enabled || !cfg.enabled) && (
                        <div style={{ marginTop: 12, paddingTop: 10, borderTop: "1px dashed var(--border)" }}>
                            {/* Intensity 0-100% */}
                            <div>
                                <div className="row-between" style={{ marginBottom: 4 }}>
                                    <label className="field-label" style={{ margin: 0 }}>
                                        Độ mạnh làm mờ ({Math.round(blurCfg.intensity ?? 60)}%)
                                    </label>
                                    <span style={{ fontSize: 11, color: "var(--muted)" }}>
                                        0% = tắt · 100% = rất mờ
                                    </span>
                                </div>
                                <input
                                    type="range"
                                    min={0}
                                    max={100}
                                    step={1}
                                    value={blurCfg.intensity ?? 60}
                                    onChange={(e) => updateBlur({ intensity: parseInt(e.target.value, 10) })}
                                    className="range-slider"
                                    disabled={!blurCfg.enabled}
                                />
                            </div>

                            {/* Width & Height sliders */}
                            <div className="two-col" style={{ marginTop: 10 }}>
                                <div>
                                    <label className="field-label">
                                        Chiều rộng thanh mờ ({Math.round((blurCfg.width ?? 0.8) * 100)}%)
                                    </label>
                                    <input
                                        type="range"
                                        min={5}
                                        max={100}
                                        step={1}
                                        value={Math.round((blurCfg.width ?? 0.8) * 100)}
                                        onChange={(e) => handleBlurWidthChange(parseInt(e.target.value, 10))}
                                        className="range-slider"
                                        disabled={!blurCfg.enabled}
                                    />
                                </div>
                                <div>
                                    <label className="field-label">
                                        Chiều cao thanh mờ ({Math.round((blurCfg.height ?? 0.1) * 100)}%)
                                    </label>
                                    <input
                                        type="range"
                                        min={2}
                                        max={50}
                                        step={1}
                                        value={Math.round((blurCfg.height ?? 0.1) * 100)}
                                        onChange={(e) => handleBlurHeightChange(parseInt(e.target.value, 10))}
                                        className="range-slider"
                                        disabled={!blurCfg.enabled}
                                    />
                                </div>
                            </div>

                            {/* Coordinates badge & Reset button */}
                            <div className="row-between" style={{ marginTop: 10, alignItems: "center", gap: 8 }}>
                                <span style={{ fontSize: 11.5, color: "var(--muted)", fontWeight: 500 }}>
                                    Vị trí: X {Math.round((blurCfg.x ?? 0.1) * 100)}% · Y {Math.round((blurCfg.y ?? 0.8) * 100)}%
                                </span>
                                <button
                                    type="button"
                                    className="btn btn-outline"
                                    style={{ fontSize: 12, padding: "5px 10px" }}
                                    onClick={handleResetBlurPosition}
                                    disabled={!blurCfg.enabled}
                                    title="Đưa vùng làm mờ về giữa phía dưới (80% × 10%)"
                                >
                                    <RotateCcw size={12} /> Đặt lại vị trí mặc định
                                </button>
                            </div>
                        </div>
                    )}
                </div>
            )}

            {/* Color row */}
            <div className="two-col">
                <div>
                    <label className="field-label">Màu chữ phụ đề</label>
                    <ColorPickerInput
                        value={cfg.textColor}
                        onChange={(val) => update({ textColor: val })}
                        disabled={!cfg.enabled}
                        fallback="#FFFFFF"
                    />
                </div>
                <div>
                    <label className="field-label">Màu nền text box</label>
                    <ColorPickerInput
                        value={cfg.bgColor}
                        onChange={(val) => update({ bgColor: val })}
                        disabled={!cfg.enabled}
                        fallback="#000000"
                    />
                </div>
            </div>

            {/* Show bg toggle */}
            <div
                className="row-between"
                style={{
                    marginTop: 14,
                    padding: "10px 12px",
                    border: "1px solid var(--border)",
                    borderRadius: 8,
                }}
            >
                <span style={{ fontSize: 13 }}>Hiển thị nền cho box chữ</span>
                <Toggle
                    checked={cfg.showBg}
                    onChange={(v) => update({ showBg: v })}
                    disabled={!cfg.enabled}
                />
            </div>

            {/* Background opacity */}
            <div style={{ marginTop: 14 }}>
                <label className="field-label">
                    Độ trong suốt nền ({Math.round(cfg.bgOpacity * 100)}%)
                </label>
                <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.01}
                    value={cfg.bgOpacity}
                    onChange={(e) => update({ bgOpacity: parseFloat(e.target.value) })}
                    className="range-slider"
                    disabled={!cfg.enabled || !cfg.showBg}
                />
                <p className="helper-text">0% = trong suốt hoàn toàn, 100% = đặc</p>
            </div>

            {/* Font size */}
            <div style={{ marginTop: 12 }}>
                <label className="field-label">Cỡ chữ phụ đề</label>
                <input
                    type="range"
                    min={10}
                    max={80}
                    step={1}
                    value={cfg.fontSize}
                    onChange={(e) => update({ fontSize: parseInt(e.target.value) })}
                    className="range-slider"
                    disabled={!cfg.enabled}
                />
                <p className="helper-text">{cfg.fontSize}px</p>
            </div>

            {/* Box width */}
            <div style={{ marginTop: 8 }}>
                <label className="field-label">
                    Độ rộng box phụ đề ({cfg.boxWidth}px)
                </label>
                <input
                    type="range"
                    min={100}
                    max={1000}
                    step={10}
                    value={cfg.boxWidth}
                    onChange={(e) => update({ boxWidth: parseInt(e.target.value) })}
                    className="range-slider"
                    disabled={!cfg.enabled}
                />
            </div>

            {/* Box height */}
            <div style={{ marginTop: 8 }}>
                <label className="field-label">
                    Chiều cao box phụ đề ({cfg.boxHeight}px)
                </label>
                <input
                    type="range"
                    min={20}
                    max={300}
                    step={1}
                    value={cfg.boxHeight}
                    onChange={(e) => update({ boxHeight: parseInt(e.target.value) })}
                    className="range-slider"
                    disabled={!cfg.enabled}
                />
            </div>

            {/* Border radius */}
            <div style={{ marginTop: 8 }}>
                <label className="field-label">
                    Độ bo góc box phụ đề ({cfg.borderRadius}px)
                </label>
                <input
                    type="range"
                    min={0}
                    max={30}
                    step={1}
                    value={cfg.borderRadius}
                    onChange={(e) => update({ borderRadius: parseInt(e.target.value) })}
                    className="range-slider"
                    disabled={!cfg.enabled}
                />
                <p className="helper-text">0 = vuông góc, 30 = bo tròn nhiều</p>
            </div>

            {/* Font */}
            <div style={{ marginTop: 12 }}>
                <label className="field-label">Kiểu chữ (font)</label>
                <select
                    className="select-input"
                    value={cfg.fontFamily}
                    onChange={(e) => update({ fontFamily: e.target.value })}
                    disabled={!cfg.enabled}
                >
                    {FONT_OPTIONS.map((f) => (
                        <option key={f} value={f}>
                            {f}
                        </option>
                    ))}
                </select>
            </div>

            {/* Vị trí phụ đề (Position) */}
            <div style={{ marginTop: 14 }}>
                <div className="row-between" style={{ marginBottom: 6 }}>
                    <label className="field-label" style={{ margin: 0 }}>
                        Vị trí phụ đề
                    </label>
                    <span style={{ fontSize: 11.5, color: "var(--muted)", fontWeight: 600 }}>
                        X: {Math.round((cfg.pos_x ?? cfg.x ?? 0.5) * 100)}% · Y: {Math.round((cfg.pos_y ?? cfg.y ?? 0.85) * 100)}%
                    </span>
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 8 }}>
                    <button
                        type="button"
                        className="btn btn-outline"
                        style={{
                            fontSize: 12,
                            padding: "6px 8px",
                            background: Math.abs((cfg.pos_y ?? 0.85) - 0.15) < 0.05 ? "var(--primary, #3b6cf6)" : "transparent",
                            color: Math.abs((cfg.pos_y ?? 0.85) - 0.15) < 0.05 ? "#fff" : "inherit",
                        }}
                        disabled={!cfg.enabled}
                        onClick={() => update({ pos_x: 0.5, pos_y: 0.15, x: 0.5, y: 0.15 })}
                    >
                        Nửa trên
                    </button>
                    <button
                        type="button"
                        className="btn btn-outline"
                        style={{
                            fontSize: 12,
                            padding: "6px 8px",
                            background: Math.abs((cfg.pos_y ?? 0.85) - 0.5) < 0.05 ? "var(--primary, #3b6cf6)" : "transparent",
                            color: Math.abs((cfg.pos_y ?? 0.85) - 0.5) < 0.05 ? "#fff" : "inherit",
                        }}
                        disabled={!cfg.enabled}
                        onClick={() => update({ pos_x: 0.5, pos_y: 0.5, x: 0.5, y: 0.5 })}
                    >
                        Ở giữa
                    </button>
                    <button
                        type="button"
                        className="btn btn-outline"
                        style={{
                            fontSize: 12,
                            padding: "6px 8px",
                            background: Math.abs((cfg.pos_y ?? 0.85) - 0.85) < 0.05 ? "var(--primary, #3b6cf6)" : "transparent",
                            color: Math.abs((cfg.pos_y ?? 0.85) - 0.85) < 0.05 ? "#fff" : "inherit",
                        }}
                        disabled={!cfg.enabled}
                        onClick={() => update({ pos_x: 0.5, pos_y: 0.85, x: 0.5, y: 0.85 })}
                    >
                        Dưới cùng
                    </button>
                </div>
                <p className="helper-text" style={{ marginTop: 6 }}>
                    🖱️ Kéo & thả trực tiếp box phụ đề trên video preview để đặt vào vị trí bất kỳ
                </p>
            </div>

            {/* Text box tự do */}
            <div style={{ marginTop: 16 }}>
                <div
                    className="row-between"
                    style={{ alignItems: "center", marginBottom: 8 }}
                >
                    <span className="label-strong">
                        📝 Text box tự do ({safeTextBoxes.length})
                    </span>
                    <button className="btn btn-purple" onClick={onAddTextBox}>
                        <Plus size={13} /> Thêm
                    </button>
                </div>

                {safeTextBoxes.length === 0 ? (
                    <p className="muted-italic" style={{ margin: 0 }}>
                        Chưa có text box. Bấm "Thêm" để tạo. Trên video: kéo để di chuyển, double-click để sửa nội dung, kéo góc vàng để resize.
                    </p>
                ) : (
                    <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                        {safeTextBoxes.map((tb, i) => (
                            <div
                                key={tb.id}
                                style={{
                                    border: "1px solid var(--border)",
                                    borderRadius: 8,
                                    padding: "10px 12px",
                                    background: "var(--surface, #f8fafc)",
                                }}
                            >
                                {/* Header row */}
                                <div className="row-between" style={{ marginBottom: 8 }}>
                                    <span style={{ fontSize: 12, fontWeight: 600, color: "var(--muted)" }}>
                                        Text Box #{i + 1}
                                    </span>
                                    <button
                                        className="btn"
                                        style={{ padding: "2px 8px", fontSize: 11, color: "#ef4444", borderColor: "#ef4444", background: "transparent" }}
                                        onClick={() => removeTextBox(tb.id)}
                                    >
                                        <Trash2 size={11} /> Xóa
                                    </button>
                                </div>

                                {/* Text content */}
                                <div style={{ marginBottom: 8 }}>
                                    <label className="field-label">Nội dung</label>
                                    <textarea
                                        value={tb.text}
                                        onChange={(e) => updateTextBox(tb.id, { text: e.target.value })}
                                        rows={2}
                                        style={{
                                            width: "100%",
                                            boxSizing: "border-box",
                                            padding: "6px 8px",
                                            borderRadius: 6,
                                            border: "1px solid var(--border)",
                                            fontSize: 13,
                                            resize: "vertical",
                                            fontFamily: "inherit",
                                            background: "var(--input-bg, #fff)",
                                            color: "var(--text)",
                                        }}
                                    />
                                </div>

                                {/* Color + Font size row */}
                                <div className="two-col" style={{ marginBottom: 8 }}>
                                    <div>
                                        <label className="field-label">Màu chữ</label>
                                        <ColorPickerInput
                                            value={tb.color || "#ffffff"}
                                            onChange={(val) => updateTextBox(tb.id, { color: val })}
                                            fallback="#FFFFFF"
                                        />
                                    </div>
                                    <div>
                                        <label className="field-label">Cỡ chữ ({tb.fontSize || 18}px)</label>
                                        <input
                                            type="range"
                                            min={10}
                                            max={80}
                                            step={1}
                                            value={tb.fontSize || 18}
                                            onChange={(e) => updateTextBox(tb.id, { fontSize: parseInt(e.target.value) })}
                                            className="range-slider"
                                        />
                                    </div>
                                </div>

                                {/* Background row */}
                                <div
                                    className="row-between"
                                    style={{
                                        padding: "8px 10px",
                                        border: "1px solid var(--border)",
                                        borderRadius: 6,
                                        marginBottom: 8,
                                    }}
                                >
                                    <span style={{ fontSize: 12 }}>Hiển thị nền</span>
                                    <Toggle
                                        checked={tb.showBg !== false}
                                        onChange={(v) => updateTextBox(tb.id, { showBg: v })}
                                    />
                                </div>

                                {tb.showBg !== false && (
                                    <div className="two-col" style={{ marginBottom: 8 }}>
                                        <div>
                                            <label className="field-label">Màu nền</label>
                                            <ColorPickerInput
                                                value={tb.bgColor || "#000000"}
                                                onChange={(val) => updateTextBox(tb.id, { bgColor: val })}
                                                fallback="#000000"
                                            />
                                        </div>
                                        <div>
                                            <label className="field-label">
                                                Độ mờ nền ({Math.round((tb.bgOpacity ?? 0.7) * 100)}%)
                                            </label>
                                            <input
                                                type="range"
                                                min={0}
                                                max={1}
                                                step={0.05}
                                                value={tb.bgOpacity ?? 0.7}
                                                onChange={(e) => updateTextBox(tb.id, { bgOpacity: parseFloat(e.target.value) })}
                                                className="range-slider"
                                            />
                                        </div>
                                    </div>
                                )}

                                {/* Font family */}
                                <div>
                                    <label className="field-label">Kiểu chữ</label>
                                    <select
                                        className="select-input"
                                        value={tb.fontFamily || "Times New Roman"}
                                        onChange={(e) => updateTextBox(tb.id, { fontFamily: e.target.value })}
                                    >
                                        {FONT_OPTIONS.map((f) => (
                                            <option key={f} value={f}>{f}</option>
                                        ))}
                                    </select>
                                </div>

                                <p className="muted-italic" style={{ margin: "8px 0 0", fontSize: 11 }}>
                                    🖱 Kéo để di chuyển · Kéo góc vàng để resize · Double-click để sửa nhanh
                                </p>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </section>
    );
}