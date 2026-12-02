import { useState, useEffect, useRef, useMemo } from "react";
import {
  FileText,
  SlidersHorizontal,
  Sparkles,
  Globe,
  Volume2,
  Clock,
  Layers,
  Palette,
  CheckCircle2,
  Circle,
  Loader2,
  Play,
  Square,
  AlertCircle,
} from "lucide-react";
import { fetchEnglishVoices, previewScriptVoiceApi, getScriptVideoFileUrl } from "../../api";

const VIETNAMESE_VOICES = [
  { id: "vi-VN-HoaiMyNeural", name: "Hoài My", gender: "Female", locale: "vi-VN" },
  { id: "vi-VN-NamMinhNeural", name: "Nam Minh", gender: "Male", locale: "vi-VN" },
];

export default function ScriptInput({
  scriptText,
  setScriptText,
  settings,
  setSettings,
  onAnalyze,
  isAnalyzing,
  analysisStage,
}) {
  const [voices, setVoices] = useState([]);
  const [isLoadingVoices, setIsLoadingVoices] = useState(false);
  const [voiceError, setVoiceError] = useState("");

  // Voice preview state
  const [isPreviewing, setIsPreviewing] = useState(false);
  const [isPlayingPreview, setIsPlayingPreview] = useState(false);
  const previewAudioRef = useRef(null);

  const charCount = scriptText.length;
  const wordCount = scriptText.trim() ? scriptText.trim().split(/\s+/).length : 0;

  // Load English voices on mount
  useEffect(() => {
    let alive = true;
    setIsLoadingVoices(true);
    fetchEnglishVoices()
      .then((data) => {
        if (!alive) return;
        setVoices(data || []);
        // Set default voice if not yet selected
        if (!settings.voiceId && data && data.length > 0) {
          const defaultV = data.find((v) => v.id === "en-US-Adam") || data.find((v) => v.id === "en-US-JennyNeural") || data[0];
          setSettings((prev) => ({
            ...prev,
            voiceId: defaultV.id,
            voiceLocale: defaultV.locale,
            voiceGender: defaultV.gender,
          }));
        }
      })
      .catch((err) => {
        console.error("Failed to fetch voices:", err);
        if (alive) {
          setVoiceError("Không thể tải danh sách giọng đọc.");
        }
      })
      .finally(() => {
        if (alive) setIsLoadingVoices(false);
      });

    return () => {
      alive = false;
      if (previewAudioRef.current) {
        previewAudioRef.current.pause();
        previewAudioRef.current = null;
      }
    };
  }, []);

  // Split voices by locale
  const { usVoices, ukVoices } = useMemo(() => {
    const us = [];
    const uk = [];
    for (const v of voices) {
      if (v.locale === "en-US" || v.locale.startsWith("en-US")) {
        us.push(v);
      } else if (v.locale === "en-GB" || v.locale.startsWith("en-GB")) {
        uk.push(v);
      } else {
        us.push(v);
      }
    }
    return { usVoices: us, ukVoices: uk };
  }, [voices]);

  // Current selected voice object
  const selectedVoice = useMemo(() => {
    return voices.find((v) => v.id === settings.voiceId) || null;
  }, [voices, settings.voiceId]);

  // Handle language change
  const handleLanguageChange = (e) => {
    const lang = e.target.value;
    if (lang === "vi") {
      setSettings((prev) => ({
        ...prev,
        language: "vi",
        voiceId: "vi-VN-HoaiMyNeural",
        voiceLocale: "vi-VN",
        voiceGender: "female",
      }));
    } else {
      const defaultEn = voices.find((v) => v.id === "en-US-Adam") || voices.find((v) => v.id === "en-US-JennyNeural") || voices[0] || {
        id: "en-US-Adam",
        locale: "en-US",
        gender: "Male",
      };
      setSettings((prev) => ({
        ...prev,
        language: "en",
        voiceId: defaultEn.id,
        voiceLocale: defaultEn.locale,
        voiceGender: (defaultEn.gender || "female").toLowerCase(),
      }));
    }
  };

  // Handle voice selection change
  const handleVoiceChange = (e) => {
    const selectedId = e.target.value;
    const viMatch = VIETNAMESE_VOICES.find((v) => v.id === selectedId);
    if (viMatch) {
      setSettings((prev) => ({
        ...prev,
        voiceId: viMatch.id,
        voiceLocale: viMatch.locale,
        voiceGender: viMatch.gender.toLowerCase(),
      }));
      return;
    }
    const v = voices.find((item) => item.id === selectedId);
    if (v) {
      setSettings((prev) => ({
        ...prev,
        voiceId: v.id,
        voiceLocale: v.locale,
        voiceGender: (v.gender || "female").toLowerCase(),
      }));
    } else {
      setSettings((prev) => ({ ...prev, voiceId: selectedId }));
    }
  };

  // Preview voice handler
  const handlePreviewVoice = async () => {
    if (isPlayingPreview && previewAudioRef.current) {
      previewAudioRef.current.pause();
      setIsPlayingPreview(false);
      return;
    }

    const isVi = settings.language === "vi";
    const currentVoiceId = settings.voiceId || (isVi ? "vi-VN-HoaiMyNeural" : "en-US-Adam");
    const currentSpeed = settings.speechRate || 1.0;
    const previewText = isVi
      ? "Đây là bản nghe thử giọng đọc được chọn cho video câu chuyện của bạn."
      : "This is a preview of the voice selected for your storytelling video.";

    setIsPreviewing(true);
    setVoiceError("");

    try {
      const res = await previewScriptVoiceApi({
        voiceId: currentVoiceId,
        speed: currentSpeed,
        text: previewText,
      });

      const audioUrl = getScriptVideoFileUrl(res.audioUrl);
      if (previewAudioRef.current) {
        previewAudioRef.current.pause();
        previewAudioRef.current = null;
      }

      const audio = new Audio(audioUrl);
      previewAudioRef.current = audio;

      audio.onended = () => {
        setIsPlayingPreview(false);
      };
      audio.onerror = () => {
        setIsPlayingPreview(false);
        setVoiceError("Không thể tạo giọng đọc. Vui lòng thử lại.");
      };

      await audio.play();
      setIsPlayingPreview(true);
    } catch (err) {
      console.error(err);
      setVoiceError("Không thể tạo giọng đọc. Vui lòng thử lại.");
    } finally {
      setIsPreviewing(false);
    }
  };

  const analysisSteps = [
    { id: 1, label: "Đọc kịch bản & bảo tồn 100% câu chữ gốc" },
    { id: 2, label: "Phân chia phân cảnh chuẩn điện ảnh" },
    { id: 3, label: "Khởi tạo Storyboard tức thì" },
    { id: 4, label: "Sẵn sàng sinh ảnh Ollama + Fooocus" },
    { id: 5, label: "Bắt đầu tạo ảnh!" },
  ];

  const currentStepIndex = analysisStage || 1;

  // Metadata label for selected voice
  const voiceMetadataText = useMemo(() => {
    if (settings.language === "vi") {
      const viMatch = VIETNAMESE_VOICES.find((v) => v.id === settings.voiceId);
      return viMatch ? `Tiếng Việt · ${viMatch.gender} (${viMatch.name})` : "Tiếng Việt · Female (Hoài My)";
    }
    if (selectedVoice) {
      if (selectedVoice.id === "en-US-Adam") {
        return "US English · Male · Deep Narrative / Storyteller (Miễn phí 100%)";
      }
      return `${selectedVoice.locale === "en-US" ? "US English" : "UK English"} · ${selectedVoice.gender}`;
    }
    return "US English · Female";
  }, [settings.language, settings.voiceId, selectedVoice]);

  return (
    <div className="script-input-container">
      {/* Page Header */}
      <div style={{ marginBottom: 22 }}>
        <h1 className="page-title" style={{ marginBottom: 4 }}>
          <span className="badge-dot" />
          Tạo video bằng script
        </h1>
        <p className="panel-subtitle" style={{ fontSize: 13.5, color: "var(--muted)", margin: 0 }}>
          Biến kịch bản thành video kể chuyện bằng hình ảnh và giọng đọc AI
        </p>
      </div>

      {/* Script Card */}
      <div className="panel" style={{ padding: 22, marginBottom: 20 }}>
        <div className="panel-header" style={{ marginBottom: 14 }}>
          <div>
            <h2 className="panel-title" style={{ fontSize: 16 }}>
              <FileText size={18} color="var(--primary)" />
              Kịch bản
            </h2>
            <p className="panel-subtitle">
              Nhập hoặc dán nội dung câu chuyện của bạn tại đây
            </p>
          </div>
          <span
            style={{
              fontSize: 13,
              fontWeight: 500,
              color: charCount > 0 ? "var(--primary)" : "var(--muted)",
              background: charCount > 0 ? "var(--primary-soft)" : "#f1f5f9",
              padding: "4px 10px",
              borderRadius: 6,
            }}
          >
            {charCount.toLocaleString()} ký tự · {wordCount.toLocaleString()} từ
          </span>
        </div>

        <textarea
          className="input-text"
          rows={11}
          value={scriptText}
          onChange={(e) => setScriptText(e.target.value)}
          placeholder="Nhập hoặc dán nội dung câu chuyện của bạn tại đây..."
          disabled={isAnalyzing}
          style={{
            width: "100%",
            resize: "vertical",
            lineHeight: 1.6,
            fontSize: 14,
            padding: "14px",
            fontFamily: "inherit",
            minHeight: 220,
            borderRadius: 8,
          }}
        />

        {/* Project Settings Grid */}
        <div style={{ marginTop: 22, paddingTop: 18, borderTop: "1px solid var(--border)" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 16 }}>
            <SlidersHorizontal size={16} color="var(--primary)" />
            <span style={{ fontWeight: 600, fontSize: 14 }}>Cài đặt dự án</span>
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))",
              gap: 16,
            }}
          >
            {/* Ngôn ngữ */}
            <div>
              <label className="field-label" style={{ display: "flex", alignItems: "center", gap: 6 }}>
                <Globe size={14} color="var(--muted)" />
                Ngôn ngữ
              </label>
              <select
                className="select-input"
                value={settings.language || "en"}
                onChange={handleLanguageChange}
                disabled={isAnalyzing}
              >
                <option value="en">English (Tiếng Anh)</option>
                <option value="vi">Tiếng Việt (Vietnamese)</option>
              </select>
              <div style={{ fontSize: 11.5, color: "var(--muted)", marginTop: 4 }}>
                {settings.language === "vi"
                  ? "Giữ nguyên tiếng Việt cho lời thoại và giọng đọc"
                  : "Giữ nguyên tiếng Anh cho lời thoại và giọng đọc"}
              </div>
            </div>

            {/* Giọng đọc (Neural Voice Selector + Preview Button) */}
            <div>
              <label className="field-label" style={{ display: "flex", alignItems: "center", gap: 6 }}>
                <Volume2 size={14} color="var(--muted)" />
                Giọng đọc
              </label>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <select
                  className="select-input"
                  value={settings.voiceId || (settings.language === "vi" ? "vi-VN-HoaiMyNeural" : "en-US-Adam")}
                  onChange={handleVoiceChange}
                  disabled={isAnalyzing || (settings.language !== "vi" && isLoadingVoices)}
                  style={{ flex: 1, minWidth: 0 }}
                >
                  {settings.language === "vi" ? (
                    <optgroup label="Tiếng Việt (Vietnam)">
                      {VIETNAMESE_VOICES.map((v) => (
                        <option key={v.id} value={v.id}>
                          {v.name} — {v.gender} — Tiếng Việt
                        </option>
                      ))}
                    </optgroup>
                  ) : (
                    <>
                      {isLoadingVoices && <option>Đang tải danh sách giọng...</option>}
                      {usVoices.length > 0 && (
                        <optgroup label="English (US)">
                          {usVoices.map((v) => (
                            <option key={v.id} value={v.id}>
                              {v.id === "en-US-Adam"
                                ? "🌟 Adam — Male — Deep Narrative / Storyteller (Miễn phí)"
                                : `${v.name} — ${v.gender} — US English`}
                            </option>
                          ))}
                        </optgroup>
                      )}
                      {ukVoices.length > 0 && (
                        <optgroup label="English (UK)">
                          {ukVoices.map((v) => (
                            <option key={v.id} value={v.id}>
                              {v.name} — {v.gender} — UK English
                            </option>
                          ))}
                        </optgroup>
                      )}
                    </>
                  )}
                </select>

                <button
                  type="button"
                  className="btn btn-outline"
                  onClick={handlePreviewVoice}
                  disabled={isPreviewing || isAnalyzing}
                  title="Nghe thử giọng đọc đã chọn"
                  style={{
                    whiteSpace: "nowrap",
                    flexShrink: 0,
                    padding: "7px 12px",
                    fontSize: 12.5,
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 6,
                  }}
                >
                  {isPreviewing ? (
                    <>
                      <Loader2 size={13} className="spin" />
                      <span>Đang tạo...</span>
                    </>
                  ) : isPlayingPreview ? (
                    <>
                      <Square size={12} fill="currentColor" />
                      <span>Dừng</span>
                    </>
                  ) : (
                    <>
                      <Play size={13} fill="currentColor" />
                      <span>Nghe thử</span>
                    </>
                  )}
                </button>
              </div>

              {/* Voice Metadata Display */}
              <div style={{ fontSize: 11.5, color: "var(--muted)", marginTop: 4 }}>
                {voiceMetadataText}
              </div>

              {voiceError && (
                <div style={{ fontSize: 11.5, color: "#dc2626", marginTop: 4, display: "flex", alignItems: "center", gap: 4 }}>
                  <AlertCircle size={12} />
                  <span>{voiceError}</span>
                </div>
              )}
            </div>

            {/* Tốc độ đọc */}
            <div>
              <div className="row-between" style={{ marginBottom: 6 }}>
                <label className="field-label" style={{ margin: 0 }}>
                  Tốc độ đọc
                </label>
                <span style={{ fontSize: 12.5, fontWeight: 600, color: "var(--primary)" }}>
                  {Number(settings.speechRate || 1.0).toFixed(2)}x
                </span>
              </div>
              <input
                type="range"
                className="range-slider"
                min="0.75"
                max="1.5"
                step="0.25"
                value={settings.speechRate || 1.0}
                onChange={(e) => setSettings({ ...settings, speechRate: parseFloat(e.target.value) })}
                disabled={isAnalyzing}
              />
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11, color: "var(--muted)", marginTop: 4 }}>
                <span>0.75x</span>
                <span>1.0x</span>
                <span>1.25x</span>
                <span>1.5x</span>
              </div>
            </div>

            {/* Phong cách hình ảnh */}
            <div>
              <label className="field-label" style={{ display: "flex", alignItems: "center", gap: 6 }}>
                <Palette size={14} color="var(--muted)" />
                Phong cách hình ảnh
              </label>
              <select
                className="select-input"
                value={settings.visualStyle}
                onChange={(e) => setSettings({ ...settings, visualStyle: e.target.value })}
                disabled={isAnalyzing}
              >
                <option value="Cinematic Realistic">Cinematic Realistic</option>
                <option value="Photorealistic">Photorealistic</option>
                <option value="Documentary">Documentary</option>
                <option value="Illustration">Illustration</option>
              </select>
            </div>

            {/* Tỉ lệ video */}
            <div>
              <label className="field-label">Tỉ lệ video</label>
              <div className="aspect-group" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
                <button
                  type="button"
                  className={`aspect-btn ${settings.aspectRatio === "16:9" ? "active" : ""}`}
                  onClick={() => setSettings({ ...settings, aspectRatio: "16:9" })}
                  disabled={isAnalyzing}
                  style={{ padding: "8px 6px" }}
                >
                  <span className="aspect-title">16:9</span>
                  <span style={{ fontSize: 11, opacity: 0.85 }}>Ngang</span>
                </button>
                <button
                  type="button"
                  className={`aspect-btn ${settings.aspectRatio === "9:16" ? "active" : ""}`}
                  onClick={() => setSettings({ ...settings, aspectRatio: "9:16" })}
                  disabled={isAnalyzing}
                  style={{ padding: "8px 6px" }}
                >
                  <span className="aspect-title">9:16</span>
                  <span style={{ fontSize: 11, opacity: 0.85 }}>Dọc</span>
                </button>
              </div>
            </div>

            {/* Thời lượng dự kiến */}
            <div>
              <label className="field-label" style={{ display: "flex", alignItems: "center", gap: 6 }}>
                <Clock size={14} color="var(--muted)" />
                Thời lượng dự kiến
              </label>
              <select
                className="select-input"
                value={settings.durationTarget}
                onChange={(e) => setSettings({ ...settings, durationTarget: e.target.value })}
                disabled={isAnalyzing}
              >
                <option value="auto">Tự động</option>
                <option value="1">1 phút</option>
                <option value="2-3">2–3 phút</option>
                <option value="5">5 phút</option>
                <option value="10">10 phút</option>
              </select>
            </div>

            {/* Số lượng cảnh */}
            <div>
              <label className="field-label" style={{ display: "flex", alignItems: "center", gap: 6 }}>
                <Layers size={14} color="var(--muted)" />
                Số lượng cảnh
              </label>
              <div className="btn-row" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
                <button
                  type="button"
                  className={`btn ${settings.sceneCountMode === "auto" ? "btn-primary" : "btn-outline"}`}
                  onClick={() => setSettings({ ...settings, sceneCountMode: "auto" })}
                  disabled={isAnalyzing}
                  style={{ fontSize: 13, padding: "7px 10px" }}
                >
                  AI tự động
                </button>
                <button
                  type="button"
                  className={`btn ${settings.sceneCountMode === "custom" ? "btn-primary" : "btn-outline"}`}
                  onClick={() => setSettings({ ...settings, sceneCountMode: "custom" })}
                  disabled={isAnalyzing}
                  style={{ fontSize: 13, padding: "7px 10px" }}
                >
                  Tùy chỉnh
                </button>
              </div>
              {settings.sceneCountMode === "custom" && (
                <div style={{ marginTop: 8 }}>
                  <input
                    type="number"
                    className="input-text"
                    min={1}
                    max={50}
                    value={settings.customSceneCount}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        customSceneCount: Math.max(1, parseInt(e.target.value) || 1),
                      })
                    }
                    placeholder="Số lượng cảnh (ví dụ: 8)"
                    disabled={isAnalyzing}
                  />
                </div>
              )}
            </div>

            {/* Giữ nhất quán nhân vật (Character Consistency) */}
            <div>
              <label className="field-label" style={{ display: "flex", alignItems: "center", gap: 6 }}>
                <Sparkles size={14} color="var(--primary)" />
                Nhất quán nhân vật
              </label>
              <button
                type="button"
                className={`btn ${settings.characterConsistency ? "btn-primary" : "btn-outline"}`}
                onClick={() => setSettings({ ...settings, characterConsistency: !settings.characterConsistency })}
                disabled={isAnalyzing}
                style={{
                  width: "100%",
                  fontSize: 13,
                  padding: "7px 10px",
                  display: "flex",
                  justifyContent: "center",
                  alignItems: "center",
                  gap: 6,
                }}
              >
                <span>{settings.characterConsistency ? "⭐ Đang BẬT (Khóa mặt & đồ)" : "⚪ Đang TẮT"}</span>
              </button>
              <div style={{ fontSize: 11.5, color: "var(--muted)", marginTop: 4 }}>
                Khóa diện mạo, trang phục và seed qua các cảnh
              </div>
            </div>

            {/* Chế độ tạo ảnh (Pipeline Mode) */}
            <div>
              <label className="field-label" style={{ display: "flex", alignItems: "center", gap: 6 }}>
                <Clock size={14} color="var(--primary)" />
                Chế độ tạo ảnh Local
              </label>
              <select
                className="form-control"
                value={settings.pipelineMode || "stream"}
                onChange={(e) => setSettings({ ...settings, pipelineMode: e.target.value })}
                disabled={isAnalyzing}
                style={{ fontSize: 13, height: 38 }}
              >
                <option value="stream">⚡ Xem ảnh sớm (nhóm 2 cảnh, vẽ ngay)</option>
                <option value="batch_all">📦 Tối ưu tổng thời gian (tạo hết prompt rồi vẽ)</option>
              </select>
              <div style={{ fontSize: 11.5, color: "var(--muted)", marginTop: 4 }}>
                {settings.pipelineMode === "batch_all"
                  ? "Tạo prompt toàn bộ kịch bản trước, sau đó vẽ 1 lượt"
                  : "Ollama viết prompt 2 cảnh → Fooocus vẽ ngay 2 cảnh (~1.5p có ảnh)"}
              </div>
            </div>
          </div>
        </div>

        {/* Primary Action Button */}
        <div style={{ marginTop: 24, display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 14 }}>
          <div style={{ fontSize: 13, color: "var(--muted)", maxWidth: 520, lineHeight: 1.5 }}>
            <span style={{ color: "#16a34a", fontWeight: 700 }}>✓ Local 100%:</span> Ollama qwen3:4b (Prompt) + Fooocus (Vẽ). Giữ nguyên 100% câu chữ, tự động giải phóng VRAM cho GPU 4GB.
          </div>
          <button
            type="button"
            className="btn btn-primary"
            onClick={onAnalyze}
            disabled={isAnalyzing || !scriptText.trim()}
            style={{
              padding: "14px 34px",
              fontSize: 15,
              fontWeight: 700,
              borderRadius: 10,
              display: "inline-flex",
              alignItems: "center",
              gap: 10,
              boxShadow: "var(--shadow-md)",
              background: "linear-gradient(135deg, #2563eb, #1d4ed8)",
            }}
          >
            {isAnalyzing ? (
              <>
                <Loader2 size={18} className="spin" />
                Đang chuẩn bị phân cảnh...
              </>
            ) : (
              <>
                <Sparkles size={18} />
                TẠO ẢNH TRỰC TIẾP
              </>
            )}
          </button>
        </div>

        {/* Analysis Loading UI */}
        {isAnalyzing && (
          <div
            style={{
              marginTop: 20,
              padding: "18px 22px",
              borderRadius: 10,
              background: "#eff6ff",
              border: "1px solid #bfdbfe",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 14 }}>
              <Loader2 size={18} color="var(--primary)" className="spin" />
              <span style={{ fontWeight: 600, color: "#1e40af", fontSize: 14.5 }}>
                Đang phân tích kịch bản và chuẩn bị storyboard...
              </span>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {analysisSteps.map((step) => {
                const isDone = step.id < currentStepIndex;
                const isCurrent = step.id === currentStepIndex;
                return (
                  <div
                    key={step.id}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 10,
                      fontSize: 13.5,
                      color: isDone ? "#15803d" : isCurrent ? "#1e40af" : "#94a3b8",
                      fontWeight: isCurrent ? 600 : 400,
                    }}
                  >
                    {isDone ? (
                      <CheckCircle2 size={16} color="#16a34a" />
                    ) : isCurrent ? (
                      <div
                        style={{
                          width: 16,
                          height: 16,
                          borderRadius: "50%",
                          background: "#3b82f6",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                        }}
                      >
                        <span style={{ width: 6, height: 6, borderRadius: "50%", background: "#fff" }} />
                      </div>
                    ) : (
                      <Circle size={16} color="#cbd5e1" />
                    )}
                    <span>{step.label}</span>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
