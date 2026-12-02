import {
    Globe,
    Mic,
    Play,
    Save,
    FolderOpen,
    Bookmark,
    RotateCcw,
    Film,
} from "lucide-react";

const LANGUAGES = [
    { value: "vi", label: "Tiếng Việt" },
    { value: "en", label: "English" },
    { value: "zh", label: "中文 (Trung)" },
    { value: "ja", label: "日本語 (Nhật)" },
    { value: "ko", label: "한국어 (Hàn)" },
];

export default function ExportPanel({
    language,
    setLanguage,
    voice,
    setVoice,
    voiceOptions,
    onPreviewVoice,
    previewing = false,
    onExport,
    isProcessing,
    batchCount = 0,
    hasSubtitles,
    onBurnSubtitles,
    isBurning,
    subtitleEnabled = true,
    finalUrl,
    onSaveTemplate,
    onApplyTemplate,
    onReset,
    activeBatchItem = null,
    onReRenderActive,
    isReRendering = false,
}) {
    return (
        <section className="panel">
            {/* Language + Voice */}
            <div className="two-col">
                <div>
                    <label className="field-label">
                        <Globe size={13} style={{ marginRight: 4, verticalAlign: -2 }} />
                        Ngôn ngữ phụ đề
                    </label>
                    <select
                        className="select-input"
                        value={language}
                        onChange={(e) => setLanguage(e.target.value)}
                    >
                        {LANGUAGES.map((l) => (
                            <option key={l.value} value={l.value}>
                                {l.label}
                            </option>
                        ))}
                    </select>
                </div>
                <div>
                    <label className="field-label">
                        <Mic size={13} style={{ marginRight: 4, verticalAlign: -2 }} />
                        Giọng đọc thuyết minh
                    </label>
                    <select
                        className="select-input"
                        value={voice}
                        onChange={(e) => setVoice(e.target.value)}
                    >
                        {(() => {
                            const adamVoices = (voiceOptions || []).filter(
                                (v) => v.value === "en-US-Adam" || v.value === "adam" || v.value === "clone:adam"
                            );

                            const edgeVoices = (voiceOptions || []).filter(
                                (v) =>
                                    (v.value.startsWith("vi-VN-") || v.value.startsWith("edge:")) &&
                                    !v.value.startsWith("capcut:") &&
                                    !adamVoices.some((a) => a.value === v.value)
                            );
                            const capcutVoices = (voiceOptions || []).filter((v) =>
                                v.value.startsWith("capcut:") &&
                                !adamVoices.some((a) => a.value === v.value)
                            );
                            const otherVoices = (voiceOptions || []).filter(
                                (v) =>
                                    !v.value.startsWith("capcut:") &&
                                    !v.value.startsWith("vi-VN-") &&
                                    !v.value.startsWith("edge:") &&
                                    !adamVoices.some((a) => a.value === v.value)
                            );

                            const hasGroups =
                                adamVoices.length > 0 ||
                                edgeVoices.length > 0 ||
                                capcutVoices.length > 0 ||
                                otherVoices.length > 0;

                            if (!hasGroups) {
                                return (voiceOptions || []).map((v) => (
                                    <option key={v.value} value={v.value}>
                                        {v.label}
                                    </option>
                                ));
                            }

                            return (
                                <>
                                    {adamVoices.length > 0 && (
                                        <optgroup label="🇺🇸 Tiếng Anh (English - Adam Storyteller)">
                                            {adamVoices.map((v) => (
                                                <option key={v.value} value={v.value}>
                                                    {v.label}
                                                </option>
                                            ))}
                                        </optgroup>
                                    )}

                                    {edgeVoices.length > 0 && (
                                        <optgroup label="✨ Giọng Edge TTS (Miễn phí vĩnh viễn)">
                                            {edgeVoices.map((v) => (
                                                <option key={v.value} value={v.value}>
                                                    {v.label}
                                                </option>
                                            ))}
                                        </optgroup>
                                    )}
                                    {capcutVoices.length > 0 && (
                                        <optgroup label="🎬 Giọng CapCut">
                                            {capcutVoices.map((v) => (
                                                <option key={v.value} value={v.value}>
                                                    {v.label}
                                                </option>
                                            ))}
                                        </optgroup>
                                    )}
                                    {otherVoices.length > 0 && (
                                        <optgroup label="🌐 Ngôn ngữ khác">
                                            {otherVoices.map((v) => (
                                                <option key={v.value} value={v.value}>
                                                    {v.label}
                                                </option>
                                            ))}
                                        </optgroup>
                                    )}
                                </>
                            );
                        })()}
                    </select>
                    <button
                        className="btn-listen"
                        onClick={onPreviewVoice}
                        disabled={previewing}
                    >
                        <Play size={12} style={{ verticalAlign: -2, marginRight: 4 }} />
                        {previewing ? "Đang phát..." : "Nghe thử giọng"}
                    </button>
                </div>
            </div>

            {/* Bước 1: Xử lý dịch + TTS */}
            <button
                className="btn btn-primary btn-block"
                style={{ marginTop: 18 }}
                onClick={onExport}
                disabled={isProcessing || isBurning}
            >
                <Save size={16} />
                {isProcessing
                    ? "Đang xử lý hàng loạt..."
                    : batchCount > 1
                        ? `Bắt đầu xử lý (${batchCount} video)`
                        : "Bắt đầu xử lý video"}
            </button>

            {/* Re-render nút cho video active đang hậu kỳ */}
            {activeBatchItem && (
                <div style={{ marginTop: 14, padding: "12px 14px", background: "#f0fdf4", border: "1px solid #86efac", borderRadius: 8 }}>
                    <div style={{ fontSize: 12.5, fontWeight: 600, color: "#166534", marginBottom: 4 }}>
                        🎯 Đang hậu kỳ: <span style={{ fontWeight: 700 }}>{activeBatchItem.name || activeBatchItem.url}</span>
                    </div>
                    <div style={{ fontSize: 11.5, color: "#15803d", marginBottom: 10, lineHeight: 1.4 }}>
                        Kéo thả phụ đề / chỉnh style trên preview, sau đó bấm để render lại nhanh video này:
                    </div>
                    <button
                        className="btn btn-block"
                        style={{
                            background: "#059669",
                            color: "#fff",
                            borderColor: "#059669",
                            fontWeight: 600,
                        }}
                        onClick={onReRenderActive}
                        disabled={isReRendering || isProcessing}
                    >
                        <RotateCcw size={15} style={{ marginRight: 6 }} className={isReRendering ? "spin-icon" : ""} />
                        {isReRendering ? "Đang xuất lại video..." : "Áp dụng & Xuất lại video này"}
                    </button>
                </div>
            )}

            {/* Bước 2: Burn subtitle (chỉ khi đã có subtitles) */}
            {hasSubtitles && (
                <>
                    <p
                        style={{
                            marginTop: 12,
                            marginBottom: 6,
                            fontSize: 12,
                            color: subtitleEnabled ? "var(--muted)" : "#f97316",
                            textAlign: "center",
                        }}
                    >
                        {subtitleEnabled
                            ? "Kéo phụ đề trên video để chỉnh vị trí, sau đó bấm bên dưới"
                            : "⚠ Phụ đề đang TẮT — video sẽ xuất không có phụ đề"}
                    </p>
                    <button
                        className="btn btn-block"
                        style={{
                            background: subtitleEnabled ? "#16a34a" : "#475569",
                            color: "#fff",
                            borderColor: subtitleEnabled ? "#16a34a" : "#475569",
                        }}
                        onClick={onBurnSubtitles}
                        disabled={isBurning || isProcessing}
                    >
                        <Film size={16} />
                        {isBurning
                            ? "Đang ghép phụ đề..."
                            : subtitleEnabled
                                ? "Ghép phụ đề vào video"
                                : "Xuất video (không phụ đề)"}
                    </button>
                </>
            )}

            {/* Template buttons */}
            <div className="btn-row" style={{ marginTop: 10 }}>
                <button className="btn btn-outline" onClick={onSaveTemplate}>
                    <Bookmark size={14} /> Lưu thành template
                </button>
                <button className="btn btn-outline" onClick={onApplyTemplate}>
                    <FolderOpen size={14} /> Áp dụng template
                </button>
            </div>

            {/* Reset link */}
            <div style={{ display: "flex", justifyContent: "center" }}>
                <button className="text-link-reset" onClick={onReset}>
                    <RotateCcw size={13} /> Đặt lại trình chỉnh sửa
                </button>
            </div>

            {finalUrl && (
                <div style={{ marginTop: 12, textAlign: "center" }}>
                    <a
                        href={finalUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="btn btn-outline"
                        download
                    >
                        ⬇ Tải video đã xuất
                    </a>
                </div>
            )}
        </section>
    );
}
