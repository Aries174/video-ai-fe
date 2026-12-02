import { useEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import PreviewArea from "../components/PreviewArea";
import SubtitlePanel from "../components/SubtitlePanel";
import {
  fetchVoices,
  previewVoice,
  uploadVideo,
  uploadBatch,
  getBatchStatus,
  batchDownloadUrl,
  uploadImage,
  getJobStatus,
  renderFinal,
  reRenderVideo,
  downloadUrl,
  apiBaseUrl,
} from "../api";
import {
  Globe,
  UploadCloud,
  Film,
  X,
  ListPlus,
  Loader2,
  CheckCircle2,
  AlertCircle,
  Copy,
  Check,
  Eye,
  Download,
  RefreshCw,
  Play,
  ShieldAlert,
  Sliders,
  Music,
  Sparkles,
  Volume2,
  VolumeX,
  Palette,
  FlipHorizontal,
  Clapperboard,
} from "lucide-react";

const DEFAULT_SUBTITLE_CONFIG = {
  enabled: true,
  textColor: "#FFE600",
  bgColor: "#000000",
  showBg: true,
  bgOpacity: 0.85,
  fontSize: 24,
  boxWidth: 380,
  boxHeight: 56,
  borderRadius: 6,
  fontFamily: "Arial",
  pos_x: 0.5,
  pos_y: 0.86,
  x: 0.5,
  y: 0.86,
};

const DEFAULT_BLUR_REGION = {
  enabled: false,
  x: 0.1,
  y: 0.8,
  width: 0.8,
  height: 0.1,
  intensity: 60,
};

const DEFAULT_VOICES = [
  { value: "vi-VN-HoaiMyNeural", label: "✨ Hoài My - Nữ tự nhiên (Edge-TTS)", lang: "vi" },
  { value: "vi-VN-NamMinhNeural", label: "✨ Nam Minh - Nam trầm ấm (Edge-TTS)", lang: "vi" },
  { value: "en-US-Adam", label: "🌟 Adam — Male — Deep Narrative / Storyteller (Edge-TTS Neural)", lang: "en" },
];

const SOURCE_LANG_OPTIONS = [
  { value: "auto", label: "🌐 Tự động nhận diện (Khuyên dùng)" },
  { value: "zh", label: "🇨🇳 Tiếng Trung (Trung Quốc)" },
  { value: "ko", label: "🇰🇷 Tiếng Hàn (Hàn Quốc)" },
  { value: "ja", label: "🇯🇵 Tiếng Nhật (Nhật Bản)" },
  { value: "en", label: "🇺🇸 Tiếng Anh" },
];

const POLL_INTERVAL_MS = 2000;

function formatStatusLabel(status) {
  if (!status) return "Đang chờ";
  const s = String(status);
  if (s === "Pending" || s.startsWith("Queued")) return "Đang chờ";
  if (s.includes("Downloading")) return "Đang tải video...";
  if (s.includes("Separating")) return "Tách vocal...";
  if (s.includes("Detecting")) return "Nhận diện giọng...";
  if (s.includes("Transcribing")) return "Trích xuất lời thoại...";
  if (s.includes("Translating")) return "Biên kịch Review Phim...";
  if (s.includes("Generating AI title")) return "Tạo tiêu đề giật gân...";
  if (s.includes("Generating voice")) return "Tạo giọng đọc thuyết minh...";
  if (s.includes("Mixing")) return "Lồng nhạc nền kịch tính...";
  if (s.includes("Merging")) return "Ghép video 16:9 lách bản quyền...";
  if (s.includes("Removing Chinese")) return "Xóa watermark...";
  if (s.includes("Burning subtitles")) return "Ghép phụ đề Review...";
  if (s.includes("Completed") || s === "Done") return "Hoàn thành";
  if (s.startsWith("Failed")) return "Lỗi";
  return s;
}

function getStatusBadgeClass(status, isCompleted, isFailed) {
  if (isCompleted) return "badge-success";
  if (isFailed) return "badge-danger";
  const s = String(status || "");
  if (!s || s === "Pending" || s.startsWith("Queued")) return "badge-pending";
  return "badge-processing";
}

export default function MovieReview() {
  const location = useLocation();
  const [videoFile, setVideoFile] = useState(null);
  const [sourceVideoUrl, setSourceVideoUrl] = useState("");
  const [videoFiles, setVideoFiles] = useState([]);
  const [videoUrls, setVideoUrls] = useState("");
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef(null);

  // Nhận URL nếu chuyển từ trang khác sang
  useEffect(() => {
    const incomingUrls = location.state?.addUrls || location.state?.videoUrls;
    if (incomingUrls) {
      const toAdd = Array.isArray(incomingUrls) ? incomingUrls.join("\n") : String(incomingUrls).trim();
      if (toAdd) {
        setVideoUrls((prev) => (prev ? `${prev.trim()}\n${toAdd}` : toAdd));
      }
    }
  }, [location.state]);

  // Bộ lọc lách bản quyền YouTube (Anti-Copyright Shield)
  const [bgCanvasMode, setBgCanvasMode] = useState("blur_canvas"); // "blur_canvas", "cinematic", "original"
  const [flipHorizontal, setFlipHorizontal] = useState(true);
  const [colorGrading, setColorGrading] = useState(true);
  const [muteOriginalAudio, setMuteOriginalAudio] = useState(true);

  // Nhạc nền kịch tính
  const [musicFile, setMusicFile] = useState(null);
  const [musicVolume, setMusicVolume] = useState(0.18);
  const musicInputRef = useRef(null);

  // Logo / Watermark kênh
  const [logoFile, setLogoFile] = useState(null);
  const [logoMeta, setLogoMeta] = useState(null);

  // Khung hình & Tốc độ (Khóa hoặc ưu tiên 16:9 cho YouTube)
  const [aspectRatio, setAspectRatio] = useState("16 / 9");
  const [videoSpeed, setVideoSpeed] = useState(1.0);
  const [zoomCrop, setZoomCrop] = useState(1.0);
  const [burnSubtitles, setBurnSubtitles] = useState(true);

  // Ngôn ngữ & Thuyết minh
  const [sourceLanguage, setSourceLanguage] = useState("auto");
  const [voice, setVoice] = useState("vi-VN-HoaiMyNeural");
  const [rate, setRate] = useState("+0%");
  const [availableVoices, setAvailableVoices] = useState(DEFAULT_VOICES);
  const [isPreviewingVoice, setIsPreviewingVoice] = useState(false);

  // Subtitles & Blur Region
  const [subtitleConfig, setSubtitleConfig] = useState(DEFAULT_SUBTITLE_CONFIG);
  const [blurRegion, setBlurRegion] = useState(DEFAULT_BLUR_REGION);
  const [blurFocusSignal, setBlurFocusSignal] = useState(0);
  const [subtitles, setSubtitles] = useState([]);
  const [selectedSubIndex, setSelectedSubIndex] = useState(0);
  const [textBoxes, setTextBoxes] = useState([]);

  // Queue & Jobs
  const [jobId, setJobId] = useState("");
  const [job, setJob] = useState(null);
  const [batchId, setBatchId] = useState("");
  const [batchData, setBatchData] = useState(null);
  const [activeJobId, setActiveJobId] = useState("");
  const [activeBatchItem, setActiveBatchItem] = useState(null);

  // Media Playback
  const [currentTime, setCurrentTime] = useState(0);
  const [videoFilename, setVideoFilename] = useState("");
  const [videoUrl, setVideoUrl] = useState("");
  const [finalUrl, setFinalUrl] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isReRendering, setIsReRendering] = useState(false);
  const [copiedJobId, setCopiedJobId] = useState(null);
  const videoRef = useRef(null);

  // Load available voices
  useEffect(() => {
    let canceled = false;
    fetchVoices("vi")
      .then((data) => {
        if (!canceled && Array.isArray(data) && data.length > 0) {
          const formatted = data.map((v) => ({
            value: v.id || v.value || v.name,
            label: v.name ? `${v.name} (${v.gender || "vi"})` : v.value,
            lang: v.lang || "vi",
          }));
          setAvailableVoices((prev) => {
            const combined = [...prev];
            formatted.forEach((fv) => {
              if (!combined.some((c) => c.value === fv.value)) combined.push(fv);
            });
            return combined;
          });
        }
      })
      .catch(() => {});
    return () => { canceled = true; };
  }, []);

  // Poll single job
  useEffect(() => {
    if (!jobId) return;
    const interval = setInterval(async () => {
      try {
        const data = await getJobStatus(jobId);
        setJob(data);
        if (data.status === "Completed" || data.status === "Done") {
          clearInterval(interval);
          if (data.result?.video) {
            setVideoFilename(data.result.video);
            setVideoUrl(downloadUrl(data.result.video));
            setFinalUrl(downloadUrl(data.result.video));
          }
          if (data.result?.subtitles) setSubtitles(data.result.subtitles);
        } else if (String(data.status).startsWith("Failed")) {
          clearInterval(interval);
        }
      } catch (err) {
        console.error("Polling job failed:", err);
      }
    }, POLL_INTERVAL_MS);
    return () => clearInterval(interval);
  }, [jobId]);

  // Poll batch
  useEffect(() => {
    if (!batchId) return;
    const interval = setInterval(async () => {
      try {
        const data = await getBatchStatus(batchId);
        setBatchData(data);
        if (data.status === "Completed") {
          clearInterval(interval);
        }
      } catch (err) {
        console.error("Polling batch failed:", err);
      }
    }, POLL_INTERVAL_MS);
    return () => clearInterval(interval);
  }, [batchId]);

  // Nghe thử giọng đọc
  const handlePreviewVoice = async () => {
    setIsPreviewingVoice(true);
    try {
      const sampleText = "Chào mừng các bạn đã quay trở lại với kênh Review Phim! Hôm nay chúng ta sẽ cùng khám phá một tác phẩm đầy kịch tính và bất ngờ.";
      const blob = await previewVoice({ voice, rate, text: sampleText });
      const url = URL.createObjectURL(blob);
      const audio = new Audio(url);
      audio.onended = () => URL.revokeObjectURL(url);
      await audio.play();
    } catch (err) {
      alert(`Không phát thử được giọng: ${err.message}`);
    } finally {
      setIsPreviewingVoice(false);
    }
  };

  // Upload logo watermark
  const handlePickLogo = async (file) => {
    if (!file) return;
    setLogoFile(file);
    try {
      const res = await uploadImage(file);
      const filename = res?.filename || res?.file;
      if (filename) {
        setLogoMeta({
          filename,
          url: `${apiBaseUrl}/download/${encodeURIComponent(filename)}`,
          x: 0.88,
          y: 0.12,
          width: 0.12,
          height: 0.12,
        });
      }
    } catch (err) {
      console.warn("Upload logo preview error:", err);
    }
  };

  const handleAddTextBox = () => {
    setTextBoxes((p) => [
      ...p,
      {
        id: Date.now(),
        text: "Text box mới",
        x: 0.5,
        y: 0.3,
        fontSize: 18,
        color: "#ffffff",
        fontFamily: "Arial",
        bgColor: "#000000",
        bgOpacity: 0.7,
        showBg: true,
        width: 0.25,
        height: 0.08,
      },
    ]);
  };

  // Bắt đầu xử lý Review Phim
  const handleStartProcess = async () => {
    const parsedUrls = videoUrls.split("\n").map((u) => u.trim()).filter((u) => u && !u.startsWith("#"));
    const isBatchMode = videoFiles.length > 1 || parsedUrls.length > 1 || (videoFiles.length > 0 && parsedUrls.length > 0);

    if (videoFiles.length === 0 && parsedUrls.length === 0 && !videoFile && !sourceVideoUrl) {
      alert("Vui lòng tải lên ít nhất một video hoặc dán link video để xử lý!");
      return;
    }

    setIsSubmitting(true);
    try {
      const vidSettings = {
        zoom_crop: zoomCrop,
        scale_mode: "blur",
        video_speed: videoSpeed,
        aspect_ratio: "16 / 9",
        mode: "movie_review",
        bg_canvas_mode: bgCanvasMode,
        flip_horizontal: flipHorizontal,
        color_grading: colorGrading,
        mute_original_audio: muteOriginalAudio,
        translation_style: "movie_review",
        source_language: sourceLanguage,
        keep_original_audio: !muteOriginalAudio,
        original_audio_mode: muteOriginalAudio ? "mute" : "all",
        original_volume: muteOriginalAudio ? 0 : 0.1,
        blur_region: blurRegion,
      };

      if (isBatchMode) {
        const res = await uploadBatch({
          files: videoFiles,
          videoUrls: parsedUrls.join("\n"),
          voice,
          rate,
          language: "vi",
          sourceLanguage,
          aspectRatio: "16 / 9",
          keepOriginalAudio: !muteOriginalAudio,
          audioMode: muteOriginalAudio ? "mute" : "all",
          originalVolume: muteOriginalAudio ? 0 : 0.1,
          videoSpeed,
          zoomCrop,
          music: musicFile,
          bg_music: musicFile,
          musicVolume,
          logo: logoFile,
          subtitleConfig,
          blurRegion,
          burnSubtitles: true,
          mode: "movie_review",
          bgCanvasMode,
          flipHorizontal,
          colorGrading,
          muteOriginalAudio,
          translationStyle: "movie_review",
          video_settings: vidSettings,
        });
        setBatchId(res.batch_id);
      } else {
        const singleFile = videoFiles[0] || videoFile;
        const singleUrl = parsedUrls[0] || sourceVideoUrl;
        const res = await uploadVideo({
          file: singleFile,
          videoUrl: singleUrl,
          voice,
          rate,
          language: "vi",
          sourceLanguage,
          aspectRatio: "16 / 9",
          keepOriginalAudio: !muteOriginalAudio,
          audioMode: muteOriginalAudio ? "mute" : "all",
          originalVolume: muteOriginalAudio ? 0 : 0.1,
          videoSpeed,
          zoomCrop,
          music: musicFile,
          bg_music: musicFile,
          musicVolume,
          logo: logoFile,
          subtitleConfig,
          blurRegion,
          burnSubtitles: true,
          mode: "movie_review",
          bgCanvasMode,
          flipHorizontal,
          colorGrading,
          muteOriginalAudio,
          translationStyle: "movie_review",
          video_settings: vidSettings,
        });
        setJobId(res.job_id);
        setActiveJobId(res.job_id);
      }
    } catch (err) {
      alert(`Xử lý thất bại: ${err.message}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  // Re-render video đã chỉnh sửa
  const handleReRender = async () => {
    const targetVideo = videoFilename;
    if (!targetVideo) {
      alert("Chưa có video để xuất lại.");
      return;
    }
    setIsReRendering(true);
    try {
      const wrapper = document.querySelector(".video-preview-wrapper");
      const videoEl = videoRef.current;
      let pw = 640, ph = 360;
      if (wrapper && videoEl?.videoWidth && videoEl?.videoHeight) {
        const r = wrapper.getBoundingClientRect();
        pw = Math.round(r.width);
        ph = Math.round(r.height);
      }
      const res = await reRenderVideo({
        jobId: activeJobId || jobId,
        video: targetVideo,
        subtitles,
        subtitleConfig,
        blurRegion,
        textBoxes,
        previewWidth: pw,
        previewHeight: ph,
        images: logoMeta ? [{ filename: logoMeta.filename, x: logoMeta.x, y: logoMeta.y, width: logoMeta.width, height: logoMeta.height }] : [],
        videoSettings: {
          aspect_ratio: "16 / 9",
          video_speed: videoSpeed,
          zoom_crop: zoomCrop,
          mode: "movie_review",
          bg_canvas_mode: bgCanvasMode,
          flip_horizontal: flipHorizontal,
          color_grading: colorGrading,
          mute_original_audio: muteOriginalAudio,
          blur_region: blurRegion,
        },
      });
      if (res?.video) {
        setVideoFilename(res.video);
        setVideoUrl(downloadUrl(res.video));
        setFinalUrl(downloadUrl(res.video));
      }
    } catch (err) {
      alert(`Xuất lại thất bại: ${err.message}`);
    } finally {
      setIsReRendering(false);
    }
  };

  const parsedUrls = videoUrls.split("\n").map((u) => u.trim()).filter((u) => u && !u.startsWith("#"));
  const hasActiveBatch = Boolean(batchData && batchData.items && batchData.items.length > 0);
  const displayQueueItems = hasActiveBatch
    ? batchData.items
    : [
        ...parsedUrls.map((url, idx) => ({ job_id: `draft-url-${idx}`, name: url, url, type: "url", status: "Pending", progress: 0, isDraft: true })),
        ...videoFiles.map((file, idx) => ({ job_id: `draft-file-${idx}`, name: file.name, type: "file", status: "Pending", progress: 0, isDraft: true })),
      ];

  return (
    <div className="translate-video-page">
      {/* Page Header */}
      <div className="page-header-row" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
        <div>
          <h1 className="page-title" style={{ margin: 0, display: "flex", alignItems: "center", gap: 10 }}>
            <span style={{ fontSize: 24 }}>🎬</span>
            Review Phim YouTube (16:9 Standard & Anti-Copyright)
          </h1>
          <p style={{ margin: "4px 0 0", fontSize: 13, color: "var(--muted, #64748b)" }}>
            Chuyên biệt cho Review Phim, Tóm tắt phim YouTube · Tự động lách Content ID, nền mờ chuyển động, nhạc kịch tính & giọng đọc truyền cảm
          </p>
        </div>
      </div>

      {/* Batch / URL Input Panel */}
      <div className="batch-input-panel" style={{ background: "var(--panel, #fff)", border: "1px solid var(--border, #e2e8f0)", borderRadius: 12, padding: 16, marginBottom: 20 }}>
        <div className="batch-input-grid" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
          {/* Cột 1: Danh sách video URL */}
          <div className="batch-input-col">
            <label className="field-label" style={{ display: "flex", alignItems: "center", gap: 6, fontWeight: 600, fontSize: 13, marginBottom: 8 }}>
              <Globe size={15} style={{ color: "#3b82f6" }} />
              Danh sách URL phim / trailer (Mỗi dòng 1 link YouTube, Douyin, Bilibili)
            </label>
            <textarea
              className="batch-textarea"
              placeholder={"https://www.youtube.com/watch?v=...\nhttps://www.douyin.com/video/..."}
              rows={4}
              value={videoUrls}
              onChange={(e) => setVideoUrls(e.target.value)}
              style={{ width: "100%", padding: 10, borderRadius: 8, border: "1px solid var(--border, #cbd5e1)", fontSize: 13, boxSizing: "border-box" }}
            />
          </div>

          {/* Cột 2: Upload file video */}
          <div className="batch-input-col">
            <label className="field-label" style={{ display: "flex", alignItems: "center", gap: 6, fontWeight: 600, fontSize: 13, marginBottom: 8 }}>
              <Film size={15} style={{ color: "#8b5cf6" }} />
              Tải lên file video phim (Hỗ trợ chọn nhiều file MP4, MKV)
            </label>
            <div
              className={`batch-dropzone ${isDragging ? "dragging" : ""}`}
              onClick={() => fileInputRef.current?.click()}
              onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setIsDragging(false);
                const files = Array.from(e.dataTransfer.files).filter((f) => f.type.startsWith("video/"));
                if (files.length > 0) setVideoFiles((prev) => [...prev, ...files]);
              }}
              style={{
                border: "2px dashed #cbd5e1",
                borderRadius: 8,
                padding: "20px 14px",
                textAlign: "center",
                cursor: "pointer",
                background: isDragging ? "#eff6ff" : "var(--surface, #f8fafc)",
              }}
            >
              <UploadCloud size={24} style={{ color: "#64748b", marginBottom: 6 }} />
              <div style={{ fontSize: 13, fontWeight: 500 }}>Kéo thả hoặc click để chọn video phim</div>
              <div style={{ fontSize: 11, color: "var(--muted, #94a3b8)", marginTop: 4 }}>
                Đã chọn: <strong style={{ color: "#3b82f6" }}>{videoFiles.length} file</strong>
              </div>
              <input
                ref={fileInputRef}
                type="file"
                multiple
                accept="video/*"
                style={{ display: "none" }}
                onChange={(e) => {
                  const files = Array.from(e.target.files || []);
                  if (files.length > 0) setVideoFiles((prev) => [...prev, ...files]);
                }}
              />
            </div>
          </div>
        </div>

        {/* Action bar for submit */}
        <div style={{ marginTop: 14, display: "flex", justifyContent: "space-between", alignItems: "center", borderTop: "1px solid var(--border, #f1f5f9)", paddingTop: 12 }}>
          <div style={{ fontSize: 12.5, color: "var(--muted, #64748b)" }}>
            Tổng số tác vụ chuẩn bị: <strong>{displayQueueItems.length} video</strong>
          </div>
          <button
            type="button"
            className="btn btn-primary"
            disabled={isSubmitting || displayQueueItems.length === 0}
            onClick={handleStartProcess}
            style={{
              padding: "10px 24px",
              fontWeight: 600,
              fontSize: 14,
              display: "flex",
              alignItems: "center",
              gap: 8,
              background: "#3b82f6",
              color: "#fff",
              border: "none",
              borderRadius: 8,
              cursor: isSubmitting || displayQueueItems.length === 0 ? "not-allowed" : "pointer",
            }}
          >
            {isSubmitting ? <Loader2 size={16} className="spinner" /> : <Clapperboard size={16} />}
            {isSubmitting ? "Đang xử lý Review Phim..." : "🎬 Bắt đầu tạo Review Phim"}
          </button>
        </div>
      </div>

      {/* Main Two-Column Layout (16:9 Landscape Optimized) */}
      <div className="editor-grid editor-grid-landscape">
        {/* Left Column: 16:9 Player Preview */}
        <div className="editor-left-col">
          <PreviewArea
            videoUrl={videoUrl}
            sourceVideoUrl={sourceVideoUrl}
            videoRef={videoRef}
            aspectRatio="16 / 9"
            videoSpeed={videoSpeed}
            zoomCrop={zoomCrop}
            scaleMode="blur"
            bgCanvasMode={bgCanvasMode}
            flipHorizontal={flipHorizontal}
            colorGrading={colorGrading}
            onMetadata={() => {}}
            onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
            subtitleConfig={subtitleConfig}
            setSubtitleConfig={setSubtitleConfig}
            subtitles={subtitles}
            setSubtitles={setSubtitles}
            selectedSubIndex={selectedSubIndex}
            setSelectedSubIndex={setSelectedSubIndex}
            logoMeta={logoMeta}
            setLogoMeta={setLogoMeta}
            onPickVideo={(f) => setVideoFile(f)}
            jobStatus={job?.status}
            jobProgress={job?.progress}
            finalUrl={finalUrl}
            textBoxes={textBoxes}
            setTextBoxes={setTextBoxes}
            blurRegion={blurRegion}
            setBlurRegion={setBlurRegion}
            blurFocusSignal={blurFocusSignal}
          />

          {finalUrl && (
            <div style={{ marginTop: 12, display: "flex", gap: 10 }}>
              <button
                type="button"
                className="btn btn-primary"
                onClick={handleReRender}
                disabled={isReRendering}
                style={{ flex: 1, padding: "10px 14px", fontWeight: 600, fontSize: 13, display: "flex", alignItems: "center", justifyContent: "center", gap: 6 }}
              >
                {isReRendering ? <Loader2 size={15} className="spinner" /> : <RefreshCw size={15} />}
                {isReRendering ? "Đang xuất lại..." : "Áp dụng & Xuất lại video"}
              </button>
              <a
                href={finalUrl}
                download
                className="btn"
                style={{ padding: "10px 16px", fontWeight: 600, fontSize: 13, background: "#10b981", color: "#fff", display: "flex", alignItems: "center", gap: 6, textDecoration: "none", borderRadius: 6 }}
              >
                <Download size={15} /> Tải MP4
              </a>
            </div>
          )}
        </div>

        {/* Right Column: Settings Panels */}
        <div className="editor-right-col" style={{ display: "flex", flexDirection: "column", gap: 18 }}>
          {/* Card 1: Bộ lọc lách bản quyền YouTube (Anti-Copyright Shield) */}
          <div className="panel-card" style={{ background: "var(--panel, #fff)", border: "1px solid var(--border, #e2e8f0)", borderRadius: 12, padding: 18 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 14 }}>
              <ShieldAlert size={18} style={{ color: "#ef4444" }} />
              <h3 style={{ margin: 0, fontSize: 15, fontWeight: 700 }}>
                Bộ lọc lách bản quyền YouTube (Anti-Copyright Shield)
              </h3>
            </div>

            {/* Phông nền canvas */}
            <div style={{ marginBottom: 14 }}>
              <label className="field-label" style={{ fontSize: 12.5, fontWeight: 600, display: "block", marginBottom: 6 }}>
                1. Kiểu phông nền lách quét Content ID
              </label>
              <select
                value={bgCanvasMode}
                onChange={(e) => setBgCanvasMode(e.target.value)}
                style={{ width: "100%", padding: "8px 12px", borderRadius: 8, border: "1px solid #cbd5e1", fontSize: 13, fontWeight: 500 }}
              >
                <option value="blur_canvas">🌟 Nền mờ chuyển động (Blur Motion Canvas) - Khuyên dùng phá quét</option>
                <option value="cinematic">🎬 Khung viền điện ảnh (Cinematic Borders 2.35:1)</option>
                <option value="original">📺 Giữ nguyên gốc 16:9</option>
              </select>
              <div style={{ fontSize: 11, color: "var(--muted, #64748b)", marginTop: 4 }}>
                {bgCanvasMode === "blur_canvas" && "Video chính đặt ở trung tâm thu nhỏ 85%, nền phía sau phóng to làm mờ sâu 25px để bẻ gãy thuật toán so sánh khung hình."}
                {bgCanvasMode === "cinematic" && "Chèn dải đen cinematic ở mép trên và dưới tạo tỉ lệ màn ảnh rộng 2.35:1 chuẩn điện ảnh."}
                {bgCanvasMode === "original" && "Giữ kích thước video 16:9 nguyên bản."}
              </div>
            </div>

            {/* Các tùy chọn Toggle */}
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, background: "var(--surface, #f8fafc)", padding: 12, borderRadius: 8, border: "1px solid #f1f5f9" }}>
              <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 12.5, fontWeight: 500, cursor: "pointer" }}>
                <input
                  type="checkbox"
                  checked={flipHorizontal}
                  onChange={(e) => setFlipHorizontal(e.target.checked)}
                  style={{ width: 16, height: 16, accentColor: "#3b82f6" }}
                />
                <FlipHorizontal size={15} style={{ color: "#3b82f6" }} />
                Lật gương video (Flip)
              </label>

              <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 12.5, fontWeight: 500, cursor: "pointer" }}>
                <input
                  type="checkbox"
                  checked={colorGrading}
                  onChange={(e) => setColorGrading(e.target.checked)}
                  style={{ width: 16, height: 16, accentColor: "#3b82f6" }}
                />
                <Palette size={15} style={{ color: "#10b981" }} />
                Chỉnh màu lách quét
              </label>

              <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 12.5, fontWeight: 500, cursor: "pointer", gridColumn: "span 2" }}>
                <input
                  type="checkbox"
                  checked={muteOriginalAudio}
                  onChange={(e) => setMuteOriginalAudio(e.target.checked)}
                  style={{ width: 16, height: 16, accentColor: "#ef4444" }}
                />
                <VolumeX size={15} style={{ color: "#ef4444" }} />
                Tự động tắt sạch âm thanh/BGM gốc (Tránh dính gậy bản quyền nhạc phim)
              </label>
            </div>
          </div>

          {/* Card 2: Nhạc nền kịch tính / Gay cấn (BGM) */}
          <div className="panel-card" style={{ background: "var(--panel, #fff)", border: "1px solid var(--border, #e2e8f0)", borderRadius: 12, padding: 18 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 12 }}>
              <Music size={18} style={{ color: "#8b5cf6" }} />
              <h3 style={{ margin: 0, fontSize: 15, fontWeight: 700 }}>
                Nhạc nền kịch tính / Gay cấn (BGM)
              </h3>
            </div>

            <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 12 }}>
              <button
                type="button"
                className="btn"
                onClick={() => musicInputRef.current?.click()}
                style={{ padding: "8px 14px", fontSize: 12.5, fontWeight: 600, background: "#f1f5f9", border: "1px solid #cbd5e1", borderRadius: 6, cursor: "pointer" }}
              >
                {musicFile ? `🎵 ${musicFile.name}` : "📂 Chọn file nhạc MP3..."}
              </button>
              {musicFile && (
                <button
                  type="button"
                  onClick={() => setMusicFile(null)}
                  style={{ background: "transparent", border: "none", color: "#ef4444", cursor: "pointer", fontSize: 12 }}
                >
                  Gỡ bỏ
                </button>
              )}
              <input
                ref={musicInputRef}
                type="file"
                accept="audio/*"
                style={{ display: "none" }}
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) setMusicFile(f);
                }}
              />
            </div>

            {/* Slider âm lượng nhạc nền */}
            <div>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, marginBottom: 4 }}>
                <span>Âm lượng nhạc nền:</span>
                <strong>{Math.round(musicVolume * 100)}%</strong>
              </div>
              <input
                type="range"
                min="0.05"
                max="0.4"
                step="0.01"
                value={musicVolume}
                onChange={(e) => setMusicVolume(parseFloat(e.target.value))}
                style={{ width: "100%", accentColor: "#8b5cf6" }}
              />
              <div style={{ fontSize: 11, color: "var(--muted, #64748b)" }}>
                Mức khuyến nghị cho Review Phim: 12% - 22% để giọng đọc thuyết minh luôn nổi rõ trên nền nhạc hồi hộp.
              </div>
            </div>
          </div>

          {/* Card 3: Thuyết minh & Biên tập kịch bản Review */}
          <div className="panel-card" style={{ background: "var(--panel, #fff)", border: "1px solid var(--border, #e2e8f0)", borderRadius: 12, padding: 18 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 14 }}>
              <Clapperboard size={18} style={{ color: "#3b82f6" }} />
              <h3 style={{ margin: 0, fontSize: 15, fontWeight: 700 }}>
                Giọng đọc & Biên kịch Review Phim
              </h3>
            </div>

            {/* Ngôn ngữ gốc */}
            <div style={{ marginBottom: 12 }}>
              <label className="field-label" style={{ fontSize: 12, fontWeight: 600, display: "block", marginBottom: 4 }}>
                Ngôn ngữ gốc của phim:
              </label>
              <select
                value={sourceLanguage}
                onChange={(e) => setSourceLanguage(e.target.value)}
                style={{ width: "100%", padding: "7px 10px", borderRadius: 6, border: "1px solid #cbd5e1", fontSize: 12.5 }}
              >
                {SOURCE_LANG_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>{opt.label}</option>
                ))}
              </select>
            </div>

            {/* Giọng đọc thuyết minh */}
            <div style={{ marginBottom: 14 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 4 }}>
                <label className="field-label" style={{ fontSize: 12, fontWeight: 600 }}>
                  Giọng đọc thuyết minh:
                </label>
                <button
                  type="button"
                  onClick={handlePreviewVoice}
                  disabled={isPreviewingVoice}
                  style={{
                    background: "transparent",
                    border: "none",
                    color: "#3b82f6",
                    fontSize: 12,
                    fontWeight: 600,
                    cursor: "pointer",
                    display: "flex",
                    alignItems: "center",
                    gap: 4,
                  }}
                >
                  {isPreviewingVoice ? <Loader2 size={12} className="spinner" /> : <Play size={12} />}
                  Nghe thử giọng
                </button>
              </div>
              <select
                value={voice}
                onChange={(e) => setVoice(e.target.value)}
                style={{ width: "100%", padding: "8px 10px", borderRadius: 6, border: "1px solid #cbd5e1", fontSize: 13, fontWeight: 600 }}
              >
                {availableVoices.map((v) => (
                  <option key={v.value} value={v.value}>{v.label}</option>
                ))}
              </select>
            </div>

            {/* Phong cách biên kịch Review */}
            <div style={{ background: "#eff6ff", border: "1px solid #bfdbfe", padding: 10, borderRadius: 8, fontSize: 12, color: "#1e40af" }}>
              <div style={{ fontWeight: 700, marginBottom: 2 }}>🎬 Phong cách biên dịch Review Phim AI:</div>
              <div>Tự động biên tập giọng điệu dồn dập, hồi hộp, loại bỏ xưng hô máy móc ("anh chàng này, tiểu soái") và sử dụng danh xưng điện ảnh sắc bén ("hắn, gã sát nhân, cô ta").</div>
            </div>
          </div>

          {/* Subtitle Panel */}
          <SubtitlePanel
            subtitleConfig={subtitleConfig}
            setSubtitleConfig={setSubtitleConfig}
            blurRegion={blurRegion}
            setBlurRegion={setBlurRegion}
            onBlurInteract={() => setBlurFocusSignal((n) => n + 1)}
            textBoxes={textBoxes}
            onAddTextBox={handleAddTextBox}
            setTextBoxes={setTextBoxes}
          />
        </div>
      </div>
    </div>
  );
}
