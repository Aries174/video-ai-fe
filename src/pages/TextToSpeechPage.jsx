import { useState, useEffect, useRef } from "react";
import {
  Volume2,
  VolumeX,
  Play,
  Pause,
  Download,
  RotateCcw,
  Search,
  Sparkles,
  Mic,
  Check,
  Copy,
  Sliders,
  FileText,
  Clock,
  Radio,
  Layers,
  ChevronRight,
  Info,
  Upload,
  Plus,
  AlertCircle,
  FileAudio,
  X,
  ShieldCheck,
  Trash2,
  CheckCircle2,
} from "lucide-react";
import {
  fetchTtsVoices,
  synthesizeSpeechApi,
  previewVoiceTtsApi,
  fetchTtsHistory,
  getTtsAudioUrl,
  getTtsDownloadUrl,
  uploadLocalVoiceProfile,
} from "../api";

const PRESET_SCRIPTS = [
  {
    label: "📖 Reddit Story (American Narrator)",
    voiceId: "local_clone:american_story_narrator",
    lang: "en",
    text: `For twenty-four years, my mother-in-law called me lazy. Every Sunday dinner, she found a new way to remind me that I had never accomplished anything.\n\nI never argued. I never defended myself.\n\nBecause there was something she didn't know.\n\nEvery single morning, she sat at her kitchen table, drinking her coffee, solving the crossword puzzle she loved more than anything.\n\nAnd the person who wrote that crossword?\n\nIt was me.`,
  },
  {
    label: "🎬 Review Phim",
    voiceId: "vi-VN-HoaiMyNeural",
    lang: "vi",
    text: "Người đàn ông này không ngờ rằng, chiếc vali cũ mà anh nhặt được dưới gầm cầu thang lại ẩn chứa một bí mật kinh hoàng suốt hai mươi năm qua. Hãy cùng theo dõi đến cuối để biết điều bất ngờ nhất!",
  },
  {
    label: "🎬 Hoạt Ngôn (CapCut)",
    voiceId: "capcut:BV074_streaming",
    lang: "vi",
    text: "Màn đêm dần buông xuống bao trùm ngôi làng cổ. Những ngọn đèn dầu le lói bên ô cửa sổ, như muốn giữ lại chút ấm áp cuối cùng trước khi cơn gió đông lạnh buốt ùa về.",
  },
  {
    label: "📰 Nam Tự Tin (CapCut)",
    voiceId: "capcut:BV075_streaming",
    lang: "vi",
    text: "Chào mừng quý vị và các bạn đến với bản tin hôm nay. Hệ thống giọng đọc AI thế hệ mới hỗ trợ chuyển đổi văn bản sang tiếng Việt và tiếng Anh mượt mà, tự nhiên.",
  },
  {
    label: "🌟 Adam Storyteller",
    voiceId: "en-US-Adam",
    lang: "en",
    text: "In a world where technology and human imagination converge, every voice tells a unique story. Listen closely, as the journey into the unknown is just about to begin.",
  },
  {
    label: "🇺🇸 English Natural (Jenny)",
    voiceId: "en-US-JennyNeural",
    lang: "en",
    text: "The years teach much which the days never know. Welcome to the artificial intelligence studio, where words effortlessly transform into authentic spoken sound.",
  },
];

export default function TextToSpeechPage() {
  // Voice catalog state
  const [voices, setVoices] = useState([]);
  const [loadingVoices, setLoadingVoices] = useState(true);
  const [selectedVoiceId, setSelectedVoiceId] = useState("vi-VN-HoaiMyNeural");
  const selectedVoice = voices.find((v) => v.id === selectedVoiceId) || null;

  // Filters
  const [selectedLanguage, setSelectedLanguage] = useState("all");
  const [selectedProvider, setSelectedProvider] = useState("all");
  const [selectedGender, setSelectedGender] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");

  // Text state
  const [text, setText] = useState(
    "Chào mừng bạn đến với công cụ chuyển văn bản thành giọng nói AI. Tại đây bạn có thể lựa chọn các giọng đọc tự nhiên từ CapCut, Edge-TTS và Local Clone!"
  );

  // Voice settings
  const [ratePercent, setRatePercent] = useState(0); // -30 to +50
  const rateStr = ratePercent >= 0 ? `+${ratePercent}%` : `${ratePercent}%`;

  // Storytelling Presets state (Default: deep_emotional)
  const [selectedPreset, setSelectedPreset] = useState("deep_emotional");

  const STORYTELLING_PRESETS = [
    {
      id: "deep_emotional",
      label: "🍷 Deep Emotional",
      badge: "Trầm Sâu • Từng Trải",
      tagline: "Chất giọng sâu lắng, trầm ấm, giàu cảm xúc và từng trải (Gia đình, phản bội, tâm sự)",
      desc: "Cộng hưởng lồng ngực ấm, ngữ điệu điềm tĩnh, kiềm chế ở đoạn buồn và sâu sắc ở các nút thắt bí mật.",
    },
    {
      id: "warm_natural",
      label: "🌿 Warm Natural",
      badge: "Ấm Áp • Tự Nhiên",
      tagline: "Giọng ấm, tự nhiên, mềm mại, nhịp kể như đang tâm sự trực tiếp (Đời thường, Reddit Stories)",
      desc: "Chất giọng gần gũi, điềm tĩnh, suy ngẫm, kết thúc câu tiếp đất tự nhiên, phù hợp truyện đời thường và chia sẻ cá nhân.",
    },
  ];

  const handlePlayPresetDemo = async (e, presetId) => {
    if (e && e.stopPropagation) e.stopPropagation();
    const demoKey = `demo_${presetId}`;
    const audio = previewAudioRef.current;
    if (previewingVoiceId === demoKey) {
      audio.pause();
      setPreviewingVoiceId(null);
      return;
    }
    try {
      setPreviewingVoiceId(demoKey);
      audio.pause();
      audio.src = `/api/tts/storytelling/demo/${presetId}`;
      await audio.play();
    } catch (err) {
      console.error("Play demo error:", err);
      setPreviewingVoiceId(null);
      alert("Không thể phát demo preset: " + err.message);
    }
  };

  // Generation state
  const [isSynthesizing, setIsSynthesizing] = useState(false);
  const [synthesizeStatus, setSynthesizeStatus] = useState("");
  const [currentResult, setCurrentResult] = useState(null);
  const [errorMsg, setErrorMsg] = useState(null);

  // Preview state
  const [previewingVoiceId, setPreviewingVoiceId] = useState(null);
  const previewAudioRef = useRef(new Audio());

  // Result audio player
  const resultAudioRef = useRef(null);
  const [isPlayingResult, setIsPlayingResult] = useState(false);
  const [resultCurrentTime, setResultCurrentTime] = useState(0);
  const [resultDuration, setResultDuration] = useState(0);

  // Local voice clone upload modal state
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [uploadTargetProfileId, setUploadTargetProfileId] = useState("chimai_local");
  const [uploadName, setUploadName] = useState("Chi Mai tham chiếu — Local");
  const [uploadLang, setUploadLang] = useState("en");
  const [uploadFile, setUploadFile] = useState(null);
  const [confirmedRights, setConfirmedRights] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState(null);
  const [uploadSuccess, setUploadSuccess] = useState(null);

  // History state
  const [history, setHistory] = useState([]);
  const [copyFeedback, setCopyFeedback] = useState(false);

  // Load voices & history on mount
  useEffect(() => {
    loadVoices();
    loadHistory();

    const audio = previewAudioRef.current;
    const handleEnded = () => setPreviewingVoiceId(null);
    audio.addEventListener("ended", handleEnded);
    return () => {
      audio.pause();
      audio.removeEventListener("ended", handleEnded);
    };
  }, []);

  const loadVoices = async () => {
    try {
      setLoadingVoices(true);
      const data = await fetchTtsVoices();
      setVoices(data.voices || []);
      if (data.defaultVoice) {
        setSelectedVoiceId((prev) => {
          const vbeeDeleted = ["vbee", "free_vbee", "chimai", "manhdung", "ngochuyen", "huonggiang", "minhhoang", "bella"];
          const isDeleted = !prev || vbeeDeleted.some((vc) => prev.toLowerCase().includes(vc));
          const exists = (data.voices || []).some((v) => v.id === prev);
          return (isDeleted || !exists) ? data.defaultVoice : prev;
        });
      }
    } catch (err) {
      console.error("Load voices error:", err);
      setErrorMsg("Không thể tải danh sách giọng đọc từ máy chủ.");
    } finally {
      setLoadingVoices(false);
    }
  };

  const loadHistory = async () => {
    try {
      const data = await fetchTtsHistory(20);
      setHistory(data.history || []);
    } catch (err) {
      console.warn("Load history error:", err);
    }
  };

  // Filtered voice list
  const filteredVoices = voices.filter((v) => {
    if (selectedLanguage !== "all") {
      if (v.lang !== selectedLanguage && !v.locale.toLowerCase().startsWith(selectedLanguage)) {
        return false;
      }
    }
    if (selectedProvider !== "all") {
      if (v.provider.toLowerCase() !== selectedProvider.toLowerCase()) {
        return false;
      }
    }
    if (selectedGender !== "all") {
      if (v.gender !== selectedGender) {
        return false;
      }
    }
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      const inName = v.name.toLowerCase().includes(q);
      const inId = v.id.toLowerCase().includes(q);
      const inDesc = (v.description || "").toLowerCase().includes(q);
      const inTags = (v.tags || []).some((t) => t.toLowerCase().includes(q));
      if (!inName && !inId && !inDesc && !inTags) return false;
    }
    return true;
  });

  // Upload reference audio & register local profile
  const handleUploadProfile = async (e) => {
    e.preventDefault();
    if (!uploadFile) {
      setUploadError("Vui lòng chọn tệp âm thanh tham chiếu (.wav, .mp3, .m4a).");
      return;
    }
    if (!confirmedRights) {
      setUploadError("Bạn phải đánh dấu xác nhận có quyền sử dụng tệp âm thanh này để nhân bản giọng nói.");
      return;
    }

    try {
      setUploading(true);
      setUploadError(null);
      setUploadSuccess(null);

      const res = await uploadLocalVoiceProfile({
        profile_id: uploadTargetProfileId,
        name: uploadName,
        language: uploadLang,
        confirmed_rights: confirmedRights,
        file: uploadFile,
      });

      setUploadSuccess(res.message || "Đã kích hoạt giọng clone local thành công!");
      await loadVoices();
      setSelectedVoiceId(`local_clone:${uploadTargetProfileId}`);

      setTimeout(() => {
        setShowUploadModal(false);
        setUploadFile(null);
        setConfirmedRights(false);
        setUploadSuccess(null);
      }, 1500);
    } catch (err) {
      console.error("Upload profile error:", err);
      setUploadError(err.message || "Tải lên và xử lý audio thất bại.");
    } finally {
      setUploading(false);
    }
  };


  // Play authentic demo sample (S3 / asset)
  const handlePlaySample = async (e, v) => {
    e.stopPropagation();
    const sampleKey = `sample_${v.id}`;
    const audio = previewAudioRef.current;
    if (previewingVoiceId === sampleKey) {
      audio.pause();
      setPreviewingVoiceId(null);
      return;
    }

    try {
      setPreviewingVoiceId(sampleKey);
      audio.pause();

      if (v.sample_url && (v.sample_url.startsWith("http://") || v.sample_url.startsWith("https://"))) {
        audio.src = v.sample_url;
        await audio.play();
      } else {
        const blob = await previewVoiceTtsApi({
          voice: v.id,
          rate: rateStr,
          text: "", // Không gửi text -> backend trả về file mẫu chuẩn
        });
        const url = URL.createObjectURL(blob);
        audio.src = url;
        await audio.play();
      }
    } catch (err) {
      console.error("Play sample failed:", err);
      setPreviewingVoiceId(null);
      alert("Không thể phát file mẫu giọng đọc: " + err.message);
    }
  };

  // Preview voice click with custom entered text
  const handlePreviewVoice = async (e, v) => {
    e.stopPropagation();
    const voiceId = v.id;
    if (v.can_synthesize === false) {
      alert(`Giọng đọc "${v.name}" hiện chỉ có file mẫu nghe thử từ S3. Vui lòng bấm "Mẫu" để nghe.`);
      return;
    }

    const audio = previewAudioRef.current;
    if (previewingVoiceId === voiceId) {
      audio.pause();
      setPreviewingVoiceId(null);
      return;
    }

    try {
      setPreviewingVoiceId(voiceId);
      audio.pause();

      const blob = await previewVoiceTtsApi({
        voice: voiceId,
        rate: rateStr,
        text: text.slice(0, 100),
        preset: selectedPreset,
      });

      const url = URL.createObjectURL(blob);
      audio.src = url;
      await audio.play();
    } catch (err) {
      console.error("Preview voice failed:", err);
      setPreviewingVoiceId(null);
      alert("Không thể phát thử câu vừa nhập: " + err.message);
    }
  };

  // Synthesize Speech
  const handleSynthesize = async () => {
    if (!text || !text.trim()) {
      alert("Vui lòng nhập nội dung văn bản kịch bản trước khi tạo giọng nói.");
      return;
    }
    if (selectedVoice?.can_synthesize === false) {
      alert(`Giọng đọc "${selectedVoice.name}" hiện chỉ có file mẫu nghe thử từ S3. Chưa hỗ trợ tổng hợp văn bản mới. Vui lòng chọn giọng CapCut, Edge-TTS hoặc Local Clone.`);
      return;
    }
    if (selectedVoice?.is_local_clone && selectedVoice?.configured === false) {
      alert(`Giọng clone local "${selectedVoice.name}" chưa có tệp âm thanh tham chiếu. Vui lòng tải lên audio mẫu trong mục "Quản lý giọng Clone Local".`);
      return;
    }


    try {
      setIsSynthesizing(true);
      setErrorMsg(null);
      setSynthesizeStatus("Đang khởi tạo kết nối bộ tổng hợp âm thanh...");

      if (text.length > 250) {
        setSynthesizeStatus(
          `Văn bản dài (${text.length} ký tự): Đang tự động chia đoạn và ghép nối...`
        );
      } else {
        setSynthesizeStatus("Đang tạo file âm thanh chất lượng cao...");
      }

      const res = await synthesizeSpeechApi({
        text,
        voice: selectedVoiceId,
        rate: rateStr,
        preset: selectedPreset,
      });

      setCurrentResult(res);
      setSynthesizeStatus("Đã tạo thành công!");
      await loadHistory();

      // Autoplay result
      setTimeout(() => {
        if (resultAudioRef.current) {
          resultAudioRef.current.currentTime = 0;
          resultAudioRef.current.play().catch(() => {});
        }
      }, 300);
    } catch (err) {
      console.error("Synthesize error:", err);
      setErrorMsg(err.message || "Tạo giọng nói thất bại.");
    } finally {
      setIsSynthesizing(false);
    }
  };

  // Word & Char counts
  const charCount = text.length;
  const wordCount = text.trim() ? text.trim().split(/\s+/).length : 0;
  const estimatedSeconds = Math.max(1, Math.round(wordCount / 3.0));

  const getProviderBadge = (v) => {
    const provider = v?.provider || "";
    let baseBadge;
    switch (provider) {
      case "Storytelling AI":
        baseBadge = (
          <span
            className="badge badge-adam"
            style={{
              background: "linear-gradient(135deg, #f59e0b 0%, #d97706 100%)",
              color: "#ffffff",
              boxShadow: "0 2px 8px rgba(245, 158, 11, 0.25)",
            }}
          >
            Story AI
          </span>
        );
        break;
      case "CapCut":
        baseBadge = <span className="badge badge-capcut">CapCut</span>;
        break;
      case "Edge-TTS":
        baseBadge = <span className="badge badge-edge">Edge-TTS</span>;
        break;
      case "Local Voice Clone":
      case "Local Clone":
        baseBadge = <span className="badge badge-adam" style={{ background: "linear-gradient(135deg, #10b981 0%, #059669 100%)", color: "#ffffff" }}>Local Clone</span>;
        break;
      case "Adam Narrative":
      case "ElevenLabs Style":
      case "ElevenLabs":
        baseBadge = <span className="badge badge-adam">ElevenLabs</span>;
        break;
      default:
        baseBadge = <span className="badge badge-default">{provider}</span>;
        break;
    }

    return baseBadge;
  };

  return (
    <div className="tts-page-container">
      {/* Top Banner */}
      <div className="tts-header">
        <div className="tts-header-content">
          <div className="tts-title-row">
            <div className="tts-icon-circle">
              <Mic size={24} className="text-primary" />
            </div>
            <div>
              <h1 className="tts-title">Text to Speech Studio</h1>
              <p className="tts-subtitle">
                Kho giọng đọc AI chọn lọc (Tiếng Anh & Tiếng Việt): <strong>Storytelling AI (YouTube Long-form)</strong>, <strong>64 giọng CapCut</strong>,{" "}
                <strong>24 giọng Edge-TTS Neural</strong> & <strong>Local Clone (100% Offline)</strong>.
              </p>
            </div>
          </div>
          <div className="tts-stats-chips">
            <span className="tts-chip">
              <Sparkles size={14} /> 90 Giọng đọc Tiếng Anh & Tiếng Việt
            </span>
            <span className="tts-chip">
              <Radio size={14} /> Không giới hạn ký tự
            </span>
            <span className="tts-chip">
              <Layers size={14} /> Tự động ghép nối FFmpeg
            </span>
          </div>
        </div>
      </div>

      {/* Main Workspace Layout */}
      <div className="tts-workspace">
        {/* Left Column: Script Input & Settings */}
        <div className="tts-left-col">
          {/* Card 1: Text Input */}
          <div className="tts-card">
            <div className="tts-card-header">
              <div className="tts-card-title">
                <FileText size={18} />
                <span>Nội dung kịch bản / Văn bản</span>
              </div>
              <div className="tts-card-actions">
                <button
                  className="tts-btn-subtle"
                  onClick={() => setText("")}
                  title="Xóa văn bản"
                >
                  <RotateCcw size={14} /> Xóa
                </button>
              </div>
            </div>

            {/* Presets */}
            <div className="tts-presets-bar">
              <span className="tts-preset-label">Mẫu nhanh:</span>
              {PRESET_SCRIPTS.map((ps, idx) => (
                <button
                  key={idx}
                  className="tts-preset-pill"
                  onClick={() => {
                    setText(ps.text);
                    if (ps.voiceId) setSelectedVoiceId(ps.voiceId);
                    if (ps.lang) setSelectedLanguage(ps.lang);
                  }}
                >
                  {ps.label}
                </button>
              ))}
            </div>

            {/* Textarea */}
            <div className="tts-textarea-wrap">
              <textarea
                className="tts-textarea"
                rows={8}
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder="Nhập hoặc dán nội dung văn bản kịch bản cần chuyển thành giọng nói tại đây..."
              />
              <div className="tts-textarea-footer">
                <span className="tts-counter">
                  {charCount} ký tự • {wordCount} từ • Khoảng ~{estimatedSeconds}s đọc
                </span>
                {text.length > 250 && (
                  <span className="tts-tag-chunked">
                    ✓ Tự động cắt câu & ghép nối mượt mà
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Card: Storytelling Presets (Phong cách Kể chuyện AI) */}
          {(selectedVoiceId === "local_clone:american_story_narrator" || selectedVoice?.provider === "Storytelling AI") && (
            <div className="tts-card" style={{ border: "1px solid rgba(245, 158, 11, 0.35)", background: "rgba(245, 158, 11, 0.04)" }}>
              <div className="tts-card-header" style={{ marginBottom: "12px" }}>
                <div className="tts-card-title">
                  <Sparkles size={18} color="#f59e0b" />
                  <span style={{ color: "#f59e0b", fontWeight: "700" }}>
                    Phong cách Kể chuyện AI (Storytelling Presets)
                  </span>
                </div>
                <span style={{ fontSize: "12px", color: "rgba(255, 255, 255, 0.6)" }}>
                  2 Phong cách chuẩn hóa
                </span>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr", gap: "12px" }}>
                {STORYTELLING_PRESETS.map((p) => {
                  const isSelected = selectedPreset === p.id;
                  const isPlaying = previewingVoiceId === `demo_${p.id}`;
                  return (
                    <div
                      key={p.id}
                      onClick={() => setSelectedPreset(p.id)}
                      style={{
                        padding: "14px 16px",
                        borderRadius: "10px",
                        border: isSelected ? "2px solid #f59e0b" : "1px solid rgba(255,255,255,0.12)",
                        background: isSelected ? "rgba(245, 158, 11, 0.16)" : "rgba(255,255,255,0.03)",
                        cursor: "pointer",
                        transition: "all 0.2s ease",
                      }}
                    >
                      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "6px" }}>
                        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                          <span style={{ fontWeight: "700", fontSize: "15px", color: isSelected ? "#f59e0b" : "inherit" }}>
                            {p.label}
                          </span>
                          <span style={{ fontSize: "11px", background: "rgba(255,255,255,0.1)", padding: "1px 8px", borderRadius: "10px", opacity: 0.85 }}>
                            {p.badge}
                          </span>
                        </div>
                        {isSelected ? (
                          <span style={{ fontSize: "10px", background: "#f59e0b", color: "#000", fontWeight: "700", padding: "2px 8px", borderRadius: "10px" }}>
                            ✓ ĐANG CHỌN
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedPreset(p.id);
                            }}
                            style={{
                              fontSize: "11px",
                              padding: "2px 10px",
                              borderRadius: "6px",
                              border: "1px solid rgba(255,255,255,0.2)",
                              background: "rgba(255,255,255,0.06)",
                              color: "rgba(255,255,255,0.8)",
                              cursor: "pointer"
                            }}
                          >
                            Chọn phong cách này
                          </button>
                        )}
                      </div>

                      <div style={{ fontSize: "12px", opacity: 0.9, marginBottom: "4px", lineHeight: "1.4" }}>
                        {p.tagline}
                      </div>
                      <div style={{ fontSize: "11px", opacity: 0.65, marginBottom: "12px", lineHeight: "1.3" }}>
                        {p.desc}
                      </div>

                      {/* Demo Audio Button */}
                      <div style={{ display: "flex", alignItems: "center", gap: "8px", paddingTop: "8px", borderTop: "1px dashed rgba(255,255,255,0.12)" }}>
                        <button
                          type="button"
                          onClick={(e) => handlePlayPresetDemo(e, p.id)}
                          style={{
                            padding: "6px 14px",
                            borderRadius: "6px",
                            border: isPlaying ? "1px solid #10b981" : "1px solid rgba(245, 158, 11, 0.6)",
                            background: isPlaying ? "rgba(16, 185, 129, 0.25)" : "linear-gradient(135deg, rgba(245, 158, 11, 0.25) 0%, rgba(217, 119, 6, 0.25) 100%)",
                            color: isPlaying ? "#10b981" : "#f59e0b",
                            cursor: "pointer",
                            fontWeight: "600",
                            fontSize: "12px",
                            display: "inline-flex",
                            alignItems: "center",
                            gap: "6px"
                          }}
                          title={`Nghe file âm thanh demo chính thức của ${p.label}`}
                        >
                          {isPlaying ? <VolumeX size={14} /> : <Volume2 size={14} />}
                          {isPlaying ? "Dừng phát" : `🎧 Nghe Demo (${p.label.replace(/^[^\w\s]*\s*/, "")})`}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Card 2: Voice Adjustments */}
          <div className="tts-card">
            <div className="tts-card-header">
              <div className="tts-card-title">
                <Sliders size={18} />
                <span>Tốc độ đọc & Cài đặt</span>
              </div>
              <span className="tts-rate-indicator">
                {ratePercent === 0 ? "Bình thường (1.0x)" : `${rateStr}`}
              </span>
            </div>

            <div className="tts-slider-group">
              <div className="tts-slider-row">
                <span className="tts-slider-bound">Chậm (-30%)</span>
                <input
                  type="range"
                  min="-30"
                  max="40"
                  step="5"
                  value={ratePercent}
                  onChange={(e) => setRatePercent(parseInt(e.target.value))}
                  className="tts-range-slider"
                />
                <span className="tts-slider-bound">Nhanh (+40%)</span>
              </div>

              {/* Quick rate buttons */}
              <div className="tts-rate-buttons">
                {[-15, 0, 10, 20, 30].map((r) => (
                  <button
                    key={r}
                    className={`tts-rate-btn ${ratePercent === r ? "active" : ""}`}
                    onClick={() => setRatePercent(r)}
                  >
                    {r === 0 ? "1.0x (Chuẩn)" : r > 0 ? `+${r}%` : `${r}%`}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* CTA Generate Button */}
          {selectedVoice?.is_local_clone && selectedVoice?.configured === false && (
            <div style={{ marginBottom: "14px", padding: "12px 16px", background: "#fffbeb", border: "1px solid #fef3c7", borderRadius: "10px", color: "#b45309", display: "flex", gap: "10px", alignItems: "flex-start", fontSize: "13px" }}>
              <AlertCircle size={18} style={{ flexShrink: 0, marginTop: "2px", color: "#f59e0b" }} />
              <div style={{ flex: 1 }}>
                <strong>Cần audio tham chiếu:</strong> Giọng <em>{selectedVoice.name}</em> là giọng nhân bản chạy 100% offline trên máy (không dùng ElevenLabs API). Bạn cần tải lên một file audio mẫu (3s - 30s) và xác nhận bản quyền để kích hoạt.
                <div style={{ marginTop: "8px" }}>
                  <button
                    type="button"
                    style={{ padding: "6px 14px", background: "#8b5cf6", color: "#ffffff", border: "none", borderRadius: "6px", cursor: "pointer", fontWeight: "600", fontSize: "12px", display: "inline-flex", alignItems: "center", gap: "6px" }}
                    onClick={() => {
                      setUploadTargetProfileId(selectedVoice.id.replace("local_clone:", ""));
                      setUploadName(selectedVoice.name.replace("🎙️ ", ""));
                      setShowUploadModal(true);
                    }}
                  >
                    <Upload size={13} /> Tải lên audio tham chiếu ngay
                  </button>
                </div>
              </div>
            </div>
          )}





          <div className="tts-cta-wrap">
            <button
              className="tts-btn-generate"
              onClick={handleSynthesize}
              disabled={isSynthesizing || !text.trim() || selectedVoice?.can_synthesize === false || (selectedVoice?.is_local_clone && !selectedVoice?.configured)}
              style={(selectedVoice?.can_synthesize === false || (selectedVoice?.is_local_clone && !selectedVoice?.configured)) ? { opacity: 0.6, cursor: "not-allowed" } : {}}
            >
              {isSynthesizing ? (
                <>
                  <div className="tts-spinner" />
                  <span>{synthesizeStatus || "Đang tạo giọng nói..."}</span>
                </>
              ) : selectedVoice?.can_synthesize === false ? (
                <>
                  <VolumeX size={20} />
                  <span>Chỉ có file mẫu ({selectedVoice?.name || "Chọn giọng"})</span>
                </>
              ) : selectedVoice?.is_local_clone && selectedVoice?.configured === false ? (
                <>
                  <VolumeX size={20} />
                  <span>Thiếu audio tham chiếu ({selectedVoice?.name || "Chọn giọng"})</span>
                </>
              ) : (
                <>
                  <Volume2 size={20} />
                  <span>Tạo Giọng Nói Ngay ({selectedVoice?.name || "Chọn giọng"})</span>
                </>
              )}
            </button>
          </div>

          {/* Error Message */}
          {errorMsg && (
            <div className="tts-alert-error">
              <strong>Lỗi:</strong> {errorMsg}
            </div>
          )}

          {/* Result Player Card */}
          {currentResult && (
            <div className="tts-card tts-result-card">
              <div className="tts-card-header">
                <div className="tts-card-title">
                  <Sparkles size={18} className="text-success" />
                  <span>Kết quả âm thanh hoàn thành</span>
                </div>
                <div className="tts-result-meta">
                  <span className="tts-pill-meta">{currentResult.duration}s</span>
                  <span className="tts-pill-meta">
                    {(currentResult.fileSize / 1024).toFixed(1)} KB
                  </span>
                  {currentResult.chunksCount > 1 && (
                    <span className="tts-pill-meta">
                      {currentResult.chunksCount} đoạn ghép
                    </span>
                  )}
                </div>
              </div>

              <div className="tts-player-box">
                <audio
                  ref={resultAudioRef}
                  src={getTtsAudioUrl(currentResult.filename)}
                  controls
                  className="tts-html-audio"
                  onPlay={() => setIsPlayingResult(true)}
                  onPause={() => setIsPlayingResult(false)}
                />

                <div className="tts-player-actions">
                  <a
                    href={getTtsAudioUrl(currentResult.filename)}
                    download={currentResult.filename}
                    className="tts-btn-download"
                  >
                    <Download size={16} /> Tải xuống MP3
                  </a>
                  <button
                    className="tts-btn-subtle"
                    onClick={() => {
                      navigator.clipboard.writeText(
                        getTtsAudioUrl(currentResult.filename)
                      );
                      setCopyFeedback(true);
                      setTimeout(() => setCopyFeedback(false), 2000);
                    }}
                  >
                    <Copy size={14} />{" "}
                    {copyFeedback ? "Đã chép link!" : "Sao chép link"}
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Right Column: Voice Selection Catalog */}
        <div className="tts-right-col">
          <div className="tts-card tts-voices-card">
            <div className="tts-card-header">
              <div className="tts-card-title">
                <Mic size={18} />
                <span>Thư viện Giọng đọc ({filteredVoices.length}/{voices.length})</span>
              </div>
              <button
                className="tts-btn-subtle"
                onClick={loadVoices}
                title="Tải lại danh sách"
              >
                <RotateCcw size={14} />
              </button>
            </div>

            {/* Filter 1: Search */}
            <div className="tts-search-box">
              <Search size={16} className="tts-search-icon" />
              <input
                type="text"
                placeholder="Tìm tên giọng đọc, phong cách, ngôn ngữ..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="tts-search-input"
              />
              {searchQuery && (
                <button
                  className="tts-clear-search"
                  onClick={() => setSearchQuery("")}
                >
                  ×
                </button>
              )}
            </div>

            {/* Filter 2: Provider Tabs & Local Clone Button */}
            <div className="tts-provider-tabs" style={{ display: "flex", flexWrap: "wrap", gap: "6px", alignItems: "center" }}>
              {[
                { id: "all", label: "Tất cả" },
                { id: "Storytelling AI", label: "📖 Storytelling AI (1)" },
                { id: "Edge-TTS", label: "✨ Edge-TTS (24)" },
                { id: "CapCut", label: "🎬 CapCut (64)" },
                { id: "Local Clone", label: "🎙️ Local Clone (1)" },
              ].map((p) => (
                <button
                  key={p.id}
                  className={`tts-tab-pill ${selectedProvider === p.id ? "active" : ""}`}
                  onClick={() => setSelectedProvider(p.id)}
                >
                  {p.label}
                </button>
              ))}
            </div>

            <div style={{ margin: "10px 0 6px 0", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <button
                type="button"
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "6px",
                  background: "linear-gradient(135deg, #10b981 0%, #059669 100%)",
                  color: "#ffffff",
                  border: "none",
                  padding: "7px 14px",
                  borderRadius: "8px",
                  fontWeight: "600",
                  fontSize: "12px",
                  cursor: "pointer",
                  boxShadow: "0 2px 8px rgba(16, 185, 129, 0.25)"
                }}
                onClick={() => setShowUploadModal(true)}
              >
                <Mic size={14} /> Quản lý Mẫu Giọng Local (100% Offline)
              </button>
            </div>

            {/* Filter 3: Language & Gender Pills */}
            <div className="tts-subfilters-row">
              <div className="tts-subfilter-item">
                <span className="tts-subfilter-label">Ngôn ngữ:</span>
                <select
                  value={selectedLanguage}
                  onChange={(e) => setSelectedLanguage(e.target.value)}
                  className="tts-select"
                >
                  <option value="all">🌍 Tất cả ngôn ngữ (All Languages)</option>
                  <option value="vi">🇻🇳 Tiếng Việt (26 giọng)</option>
                  <option value="en">🇺🇸/🇬🇧 Tiếng Anh (63 giọng)</option>
                </select>
              </div>

              <div className="tts-subfilter-item">
                <span className="tts-subfilter-label">Giới tính:</span>
                <select
                  value={selectedGender}
                  onChange={(e) => setSelectedGender(e.target.value)}
                  className="tts-select"
                >
                  <option value="all">Tất cả</option>
                  <option value="female">Nữ</option>
                  <option value="male">Nam</option>
                </select>
              </div>
            </div>

            {/* Voice Cards List */}
            <div className="tts-voice-list">
              {loadingVoices ? (
                <div className="tts-loading-box">
                  <div className="tts-spinner" />
                  <span>Đang nạp 159 giọng đọc từ hệ thống...</span>
                </div>
              ) : filteredVoices.length === 0 ? (
                <div className="tts-empty-voices">
                  <VolumeX size={32} />
                  <p>Không tìm thấy giọng đọc phù hợp với bộ lọc hiện tại.</p>
                  <button
                    className="tts-btn-subtle"
                    onClick={() => {
                      setSelectedLanguage("all");
                      setSelectedProvider("all");
                      setSelectedGender("all");
                      setSearchQuery("");
                    }}
                  >
                    Đặt lại bộ lọc
                  </button>
                </div>
              ) : (
                filteredVoices.map((v) => {
                  const isSelected = v.id === selectedVoiceId;
                  const isPreviewing = previewingVoiceId === v.id;

                  return (
                    <div
                      key={v.id}
                      className={`tts-voice-card ${isSelected ? "selected" : ""}`}
                      onClick={() => setSelectedVoiceId(v.id)}
                    >
                      <div className="tts-voice-card-left">
                        <div className="tts-voice-radio">
                          {isSelected && <div className="tts-voice-radio-dot" />}
                        </div>
                        <div className="tts-voice-info">
                          <div className="tts-voice-name-row">
                            <span className="tts-voice-name">{v.name}</span>
                            {getProviderBadge(v)}
                          </div>
                          <div className="tts-voice-meta-row">
                            <span className="tts-voice-tag">
                              {v.gender === "female" ? "Nữ" : "Nam"}
                            </span>
                            <span className="tts-voice-tag">{v.locale}</span>
                            {(v.tags || []).slice(0, 2).map((tg, ti) => (
                              <span key={ti} className="tts-voice-tag">
                                {tg}
                              </span>
                            ))}
                          </div>
                        </div>
                      </div>

                      <div className="tts-voice-card-right" style={{ display: "flex", gap: "8px", alignItems: "center" }}>
                        
                        {v.is_local_clone && !v.configured && (
                          <button
                            type="button"
                            style={{
                              fontSize: "11px",
                              padding: "4px 8px",
                              borderRadius: "6px",
                              background: "#f59e0b",
                              color: "#ffffff",
                              border: "none",
                              cursor: "pointer",
                              display: "inline-flex",
                              alignItems: "center",
                              gap: "4px",
                              fontWeight: "600"
                            }}
                            onClick={(e) => {
                              e.stopPropagation();
                              setUploadTargetProfileId(v.id.replace("local_clone:", ""));
                              setUploadName(v.name.replace("🎙️ ", ""));
                              setShowUploadModal(true);
                            }}
                            title="Tải lên tệp âm thanh mẫu để kích hoạt"
                          >
                            <Upload size={12} /> Tải mẫu
                          </button>
                        )}

                        <button
                          type="button"
                          className="tts-btn-subtle"
                          style={{
                            fontSize: "11px",
                            padding: "4px 8px",
                            borderRadius: "6px",
                            background: isSelected ? "var(--color-primary, #6366f1)" : "rgba(255,255,255,0.08)",
                            color: isSelected ? "#ffffff" : "inherit",
                            border: "none",
                            cursor: "pointer",
                            display: "inline-flex",
                            alignItems: "center",
                            gap: "4px"
                          }}
                          onClick={() => setSelectedVoiceId(v.id)}
                        >
                          {isSelected && <Check size={12} />}
                          <span>{isSelected ? "Đang chọn" : "Dùng giọng"}</span>
                        </button>

                        <div style={{ display: "inline-flex", gap: "6px", alignItems: "center" }}>
                          {(v.sample_url || v.is_local_clone) && (
                            <button
                              className={`tts-preview-btn ${previewingVoiceId === `sample_${v.id}` ? "playing" : ""}`}
                              onClick={(e) => handlePlaySample(e, v)}
                              title="Nghe mẫu có sẵn từ S3 / hệ thống"
                              style={{ background: "#f8fafc", borderColor: "#cbd5e1", color: "#334155" }}
                            >
                              {previewingVoiceId === `sample_${v.id}` ? (
                                <>
                                  <Pause size={12} />
                                  <span>Dừng</span>
                                </>
                              ) : (
                                <>
                                  <Volume2 size={12} />
                                  <span>Mẫu</span>
                                </>
                              )}
                            </button>
                          )}

                          <button
                            className={`tts-preview-btn ${isPreviewing ? "playing" : ""}`}
                            onClick={(e) => handlePreviewVoice(e, v)}
                            disabled={v.can_synthesize === false}
                            title={v.can_synthesize === false ? "Giọng này chỉ có file mẫu nghe thử" : isPreviewing ? "Dừng nghe thử" : "Nghe thử câu vừa nhập"}
                            style={v.can_synthesize === false ? { opacity: 0.45, cursor: "not-allowed" } : {}}
                          >
                            {isPreviewing ? (
                              <>
                                <div className="tts-wave-anim">
                                  <span />
                                  <span />
                                  <span />
                                </div>
                                <Pause size={13} />
                              </>
                            ) : (
                              <>
                                <Play size={13} />
                                <span>Thử</span>
                              </>
                            )}
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* History Card */}
          {history.length > 0 && (
            <div className="tts-card tts-history-card">
              <div className="tts-card-header">
                <div className="tts-card-title">
                  <Clock size={16} />
                  <span>Bản ghi âm gần đây ({history.length})</span>
                </div>
              </div>
              <div className="tts-history-list">
                {history.slice(0, 5).map((h) => (
                  <div key={h.id} className="tts-history-item">
                    <div className="tts-history-info">
                      <span className="tts-history-voice">{h.voiceName}</span>
                      <span className="tts-history-text">{h.text}</span>
                      <span className="tts-history-meta">
                        {h.duration}s • {h.provider} • {h.createdAt?.split("T")[1]?.slice(0, 5)}
                      </span>
                    </div>
                    <div className="tts-history-actions">
                      <a
                        href={getTtsDownloadUrl(h.filename)}
                        download={h.filename}
                        className="tts-btn-icon"
                        title="Tải về"
                      >
                        <Download size={14} />
                      </a>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
      {/* Upload Reference Audio Modal */}
      {showUploadModal && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.65)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 9999, backdropFilter: "blur(4px)" }}>
          <div style={{ background: "var(--color-card-bg, #1e1e24)", border: "1px solid rgba(255,255,255,0.15)", borderRadius: "14px", width: "90%", maxWidth: "520px", padding: "24px", color: "var(--color-text, #ffffff)", boxShadow: "0 20px 40px rgba(0,0,0,0.5)" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                <FileAudio size={22} style={{ color: "#8b5cf6" }} />
                <h3 style={{ margin: 0, fontSize: "17px", fontWeight: "700" }}>Tải lên Audio Tham Chiếu Local</h3>
              </div>
              <button
                type="button"
                onClick={() => { setShowUploadModal(false); setUploadError(null); setUploadSuccess(null); }}
                style={{ background: "none", border: "none", color: "inherit", cursor: "pointer", opacity: 0.7 }}
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleUploadProfile}>
              <div style={{ marginBottom: "14px" }}>
                <label style={{ display: "block", fontSize: "12px", marginBottom: "6px", opacity: 0.85, fontWeight: "600" }}>Tên Profile giọng clone:</label>
                <input
                  type="text"
                  value={uploadName}
                  onChange={(e) => setUploadName(e.target.value)}
                  required
                  style={{ width: "100%", padding: "8px 12px", borderRadius: "8px", border: "1px solid rgba(255,255,255,0.2)", background: "rgba(0,0,0,0.3)", color: "inherit", fontSize: "13px" }}
                />
              </div>

              <div style={{ marginBottom: "14px" }}>
                <label style={{ display: "block", fontSize: "12px", marginBottom: "6px", opacity: 0.85, fontWeight: "600" }}>Ngôn ngữ đọc chính:</label>
                <select
                  value={uploadLang}
                  onChange={(e) => setUploadLang(e.target.value)}
                  style={{ width: "100%", padding: "8px 12px", borderRadius: "8px", border: "1px solid rgba(255,255,255,0.2)", background: "rgba(0,0,0,0.3)", color: "inherit", fontSize: "13px" }}
                >
                  <option value="en">🇺🇸 Tiếng Anh (English - US)</option>
                  <option value="vi">🇻🇳 Tiếng Việt</option>
                </select>
              </div>

              <div style={{ marginBottom: "14px" }}>
                <label style={{ display: "block", fontSize: "12px", marginBottom: "6px", opacity: 0.85, fontWeight: "600" }}>Tệp âm thanh mẫu (WAV, MP3, M4A):</label>
                <input
                  type="file"
                  accept="audio/wav,audio/mp3,audio/mpeg,audio/x-m4a,audio/mp4"
                  onChange={(e) => setUploadFile(e.target.files?.[0] || null)}
                  required
                  style={{ width: "100%", padding: "8px", borderRadius: "8px", border: "1px dashed rgba(255,255,255,0.3)", background: "rgba(255,255,255,0.04)", fontSize: "12px" }}
                />
                <div style={{ marginTop: "6px", fontSize: "11px", opacity: 0.7 }}>
                  * Khuyến nghị: Độ dài từ <strong>3 đến 30 giây</strong>, một người nói rõ ràng, không nhạc nền và ít tạp âm.
                </div>
              </div>

              <div style={{ marginBottom: "18px", padding: "10px 12px", background: "rgba(255,255,255,0.05)", borderRadius: "8px", border: "1px solid rgba(255,255,255,0.1)" }}>
                <label style={{ display: "flex", alignItems: "flex-start", gap: "8px", fontSize: "12px", cursor: "pointer", lineHeight: "1.4" }}>
                  <input
                    type="checkbox"
                    checked={confirmedRights}
                    onChange={(e) => setConfirmedRights(e.target.checked)}
                    required
                    style={{ marginTop: "3px" }}
                  />
                  <span>
                    <ShieldCheck size={14} style={{ display: "inline", verticalAlign: "middle", marginRight: "4px", color: "#10b981" }} />
                    Tôi xác nhận sở hữu hoặc có quyền sử dụng hợp pháp tệp âm thanh này để trích xuất đặc trưng và tạo giọng clone offline.
                  </span>
                </label>
              </div>

              {uploadError && (
                <div style={{ marginBottom: "14px", padding: "8px 12px", background: "#fef2f2", border: "1px solid #fecaca", borderRadius: "8px", color: "#991b1b", fontSize: "12px" }}>
                  <strong>Lỗi:</strong> {uploadError}
                </div>
              )}

              {uploadSuccess && (
                <div style={{ marginBottom: "14px", padding: "8px 12px", background: "#ecfdf5", border: "1px solid #a7f3d0", borderRadius: "8px", color: "#065f46", fontSize: "12px" }}>
                  <strong>Thành công:</strong> {uploadSuccess}
                </div>
              )}

              <div style={{ display: "flex", justifyContent: "flex-end", gap: "10px" }}>
                <button
                  type="button"
                  onClick={() => setShowUploadModal(false)}
                  disabled={uploading}
                  style={{ padding: "8px 14px", borderRadius: "8px", border: "1px solid rgba(255,255,255,0.2)", background: "transparent", color: "inherit", cursor: "pointer", fontSize: "13px" }}
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={uploading || !uploadFile || !confirmedRights}
                  style={{ padding: "8px 18px", borderRadius: "8px", border: "none", background: "#8b5cf6", color: "#ffffff", fontWeight: "600", cursor: "pointer", fontSize: "13px", opacity: (uploading || !uploadFile || !confirmedRights) ? 0.6 : 1 }}
                >
                  {uploading ? "Đang trích xuất Embedding..." : "Trích xuất & Kích hoạt"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
