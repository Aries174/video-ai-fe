import { useEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import PreviewArea from "../components/PreviewArea";
import VideoAdjustPanel from "../components/VideoAdjustPanel";
import SubtitlePanel from "../components/SubtitlePanel";
import ExportPanel from "../components/ExportPanel";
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
} from "lucide-react";

const DEFAULT_SUBTITLE_CONFIG = {
  enabled: true,
  textColor: "#FFFFFF",
  bgColor: "#000000",
  showBg: true,
  bgOpacity: 1,
  fontSize: 21,
  boxWidth: 300,
  boxHeight: 50,
  borderRadius: 4,
  fontFamily: "Arial",
  pos_x: 0.5,
  pos_y: 0.85,
  x: 0.5,
  y: 0.85,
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
  { value: "vi-VN-HoaiMyNeural", label: "✨ Hoài My - Nữ truyền cảm (Edge-TTS)", lang: "vi" },
  { value: "vi-VN-NamMinhNeural", label: "✨ Nam Minh - Nam trầm ấm (Edge-TTS)", lang: "vi" },
  { value: "en-US-Adam", label: "🌟 Adam — Male — Deep Narrative / Storyteller (Edge-TTS Neural)", lang: "en" },
];
const POLL_INTERVAL_MS = 2000;

function formatStatusLabel(status) {
  if (!status) return "Đang chờ";
  const s = String(status);
  if (s === "Pending" || s.startsWith("Queued")) return "Đang chờ";
  if (s.includes("Downloading")) return "Đang tải video...";
  if (s.includes("Separating")) return "Tách vocal...";
  if (s.includes("Detecting")) return "Nhận diện giọng...";
  if (s.includes("Transcribing")) return "Trích xuất phụ đề...";
  if (s.includes("Translating")) return "Đang dịch kịch bản...";
  if (s.includes("Generating AI title")) return "Tạo tiêu đề AI...";
  if (s.includes("Generating voice")) return "Tạo giọng đọc...";
  if (s.includes("Mixing")) return "Lồng nhạc nền...";
  if (s.includes("Merging")) return "Ghép video...";
  if (s.includes("Removing Chinese")) return "Xóa chữ Trung...";
  if (s.includes("Burning subtitles")) return "Ghép phụ đề...";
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

export default function TranslateVideoPage() {
  // --- Files & Batch Input ---
  const location = useLocation();
  const [videoFile, setVideoFile] = useState(null);
  const [sourceVideoUrl, setSourceVideoUrl] = useState("");
  const [videoFiles, setVideoFiles] = useState([]); // Multiple files
  const [videoUrls, setVideoUrls] = useState("");   // Multiple URLs (newline separated)
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef(null);

  // Nhận URL được đẩy sang từ trang Crawler Video
  useEffect(() => {
    const incomingUrls = location.state?.addUrls || location.state?.videoUrls;
    const sessionUrls = sessionStorage.getItem("pending_translate_urls");
    if (incomingUrls) {
      const toAdd = Array.isArray(incomingUrls) ? incomingUrls.join("\n") : String(incomingUrls).trim();
      if (toAdd) {
        setVideoUrls((prev) => (prev ? `${prev.trim()}\n${toAdd}` : toAdd));
      }
    } else if (sessionUrls) {
      try {
        const parsed = JSON.parse(sessionUrls);
        const toAdd = Array.isArray(parsed) ? parsed.join("\n") : String(parsed).trim();
        if (toAdd) {
          setVideoUrls((prev) => (prev ? `${prev.trim()}\n${toAdd}` : toAdd));
        }
      } catch {
        const toAdd = String(sessionUrls).trim();
        if (toAdd) {
          setVideoUrls((prev) => (prev ? `${prev.trim()}\n${toAdd}` : toAdd));
        }
      }
      sessionStorage.removeItem("pending_translate_urls");
    }
  }, [location.state]);

  const [logoFile, setLogoFile] = useState(null);
  const [musicFile, setMusicFile] = useState(null);
  const [musicVolume, setMusicVolume] = useState(0.25);
  const [autoGenerateTitle, setAutoGenerateTitle] = useState(true);
  const [burnSubtitles, setBurnSubtitles] = useState(true);

  // Logo overlay (sau khi upload lên backend) — vị trí trên video
  const [logoMeta, setLogoMeta] = useState(null);

  // --- Aspect / Adjust ---
  const [aspectRatio, setAspectRatio] = useState("9 / 16");
  const [keepOriginalAudio, setKeepOriginalAudio] = useState(true);
  const [audioMode, setAudioMode] = useState("all");
  const [originalVolume, setOriginalVolume] = useState(0.1);
  const [removeWatermark, setRemoveWatermark] = useState(false);
  const [zoomCrop, setZoomCrop] = useState(1.0);
  const [scaleMode, setScaleMode] = useState("blur");
  const [videoSpeed, setVideoSpeed] = useState(1.0);

  // --- Subtitle config (style chung) ---
  const [subtitleConfig, setSubtitleConfig] = useState(DEFAULT_SUBTITLE_CONFIG);

  // --- Blur text region (độc lập với Hiển thị phụ đề) ---
  const [blurRegion, setBlurRegion] = useState(DEFAULT_BLUR_REGION);
  const [blurFocusSignal, setBlurFocusSignal] = useState(0);

  // --- Subtitle list (do backend trả về) ---
  const [subtitles, setSubtitles] = useState([]);
  const [selectedSubIndex, setSelectedSubIndex] = useState(0);
  const [textBoxes, setTextBoxes] = useState([]);

  // --- Language / Voice ---
  const [language, setLanguage] = useState("vi");
  const [voice, setVoice] = useState(DEFAULT_VOICES[0].value);
  const [voiceOptions, setVoiceOptions] = useState(DEFAULT_VOICES);
  const [previewing, setPreviewing] = useState(false);

  // --- Job / Batch Queue / video preview ---
  const [videoUrl, setVideoUrl] = useState(""); // video preview (đã có audio mới)
  const [videoFilename, setVideoFilename] = useState(""); // tên file backend trả về
  const [jobId, setJobId] = useState("");
  const [job, setJob] = useState(null);

  // --- Batch State ---
  const [batchId, setBatchId] = useState("");
  const [batchData, setBatchData] = useState(null);
  const [copiedJobId, setCopiedJobId] = useState(null);
  const [activeJobId, setActiveJobId] = useState("");
  const [activeBatchItem, setActiveBatchItem] = useState(null);

  const [, setCurrentTime] = useState(0);
  const [isProcessing, setIsProcessing] = useState(false); // bước 1: dịch + TTS
  const [isBurning, setIsBurning] = useState(false); // bước 2: burn-in subtitle
  const [isReRendering, setIsReRendering] = useState(false); // hậu kỳ / xuất lại video active
  const [finalUrl, setFinalUrl] = useState(""); // video cuối cùng

  const videoRef = useRef(null);
  const previewAudioRef = useRef(null);

  // ===== Cleanup local blob =====
  useEffect(() => {
    return () => {
      if (videoUrl?.startsWith("blob:")) URL.revokeObjectURL(videoUrl);
    };
  }, [videoUrl]);

  // ===== Load voices when language changes =====
  useEffect(() => {
    let alive = true;
    fetchVoices(language)
      .then((data) => {
        if (!alive) return;
        const list = data?.voices?.length ? data.voices : DEFAULT_VOICES;
        setVoiceOptions(list);
        if (!list.some((v) => v.value === voice)) {
          setVoice(data?.defaultVoice || list[0]?.value || "");
        }
      })
      .catch(() => {
        if (!alive) return;
        const fallback = DEFAULT_VOICES.filter((v) => v.lang === language);
        setVoiceOptions(fallback.length ? fallback : DEFAULT_VOICES);
      });
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [language]);

  // ===== Poll batch =====
  useEffect(() => {
    if (!batchId) return;
    let alive = true;
    let timer;

    const tickBatch = async () => {
      try {
        const data = await getBatchStatus(batchId);
        if (!alive) return;
        setBatchData(data);

        if (data.is_finished) {
          setIsProcessing(false);
          const firstDone = data.items?.find((it) => it.progress === 100 && it.result?.video);
          if (firstDone && !videoFilename) {
            handleSelectBatchItem(firstDone);
          }
          return;
        }

        timer = setTimeout(tickBatch, POLL_INTERVAL_MS);
      } catch (err) {
        console.error("Poll batch error:", err);
        if (alive) {
          timer = setTimeout(tickBatch, POLL_INTERVAL_MS * 2);
        }
      }
    };

    timer = setTimeout(tickBatch, 1000);
    return () => {
      alive = false;
      clearTimeout(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [batchId]);

  // ===== Poll single job (nếu có jobId cũ) =====
  useEffect(() => {
    if (!jobId) return;
    let alive = true;
    let timer;

    const tick = async () => {
      try {
        const data = await getJobStatus(jobId);
        if (!alive) return;
        setJob(data);

        if (data.progress === 100 && data.result?.video) {
          const filename = data.result.video;
          if (videoUrl?.startsWith("blob:")) URL.revokeObjectURL(videoUrl);
          setVideoFilename(filename);
          setVideoUrl(downloadUrl(filename));
          setSubtitles(data.result.subtitles || []);
          setSelectedSubIndex(0);
          setIsProcessing(false);
          return;
        }

        if (data.status?.startsWith("Failed")) {
          setIsProcessing(false);
          alert(`Xử lý thất bại: ${data.status}`);
          return;
        }
        timer = setTimeout(tick, POLL_INTERVAL_MS);
      } catch (err) {
        console.error(err);
        setIsProcessing(false);
      }
    };

    timer = setTimeout(tick, POLL_INTERVAL_MS);
    return () => {
      alive = false;
      clearTimeout(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [jobId]);

  // ===== Handlers =====
  const isDirectVideoUrl = (value) => {
    if (!value) return false;
    try {
      const url = new URL(value.trim());
      return /\.(mp4|mov|webm|ogg)$/i.test(url.pathname);
    } catch {
      return false;
    }
  };

  const handlePickVideo = (file) => {
    if (videoUrl?.startsWith("blob:")) URL.revokeObjectURL(videoUrl);
    setVideoFile(file);
    setVideoFiles([file]);
    setSourceVideoUrl("");
    setVideoUrl(URL.createObjectURL(file));
    setVideoFilename("");
    setSubtitles([]);
    setSelectedSubIndex(0);
    setFinalUrl("");
    setJob(null);
    setJobId("");
  };

  const handleFilesSelected = (newFiles) => {
    const list = Array.from(newFiles);
    if (!list.length) return;
    setVideoFiles((prev) => {
      const combined = [...prev, ...list];
      if (!videoUrl && list[0]) {
        setVideoUrl(URL.createObjectURL(list[0]));
        setVideoFile(list[0]);
      }
      return combined;
    });
  };

  const handleRemoveFile = (indexToRemove) => {
    setVideoFiles((prev) => {
      const updated = prev.filter((_, idx) => idx !== indexToRemove);
      if (updated.length === 0) {
        setVideoFile(null);
        if (videoUrl?.startsWith("blob:")) URL.revokeObjectURL(videoUrl);
        setVideoUrl("");
      } else if (videoFile === prev[indexToRemove]) {
        setVideoFile(updated[0]);
        if (videoUrl?.startsWith("blob:")) URL.revokeObjectURL(videoUrl);
        setVideoUrl(URL.createObjectURL(updated[0]));
      }
      return updated;
    });
  };

  const handleClearAllFiles = () => {
    setVideoFiles([]);
    setVideoFile(null);
    if (videoUrl?.startsWith("blob:")) URL.revokeObjectURL(videoUrl);
    setVideoUrl("");
  };

  const handleSelectBatchItem = (item) => {
    if (!item?.result) return;
    const rawVideo = item.result.raw_video || (item.result.video?.replace(/^(subbed_|blurred_|rendered_)/, ""));
    const outputVideo = item.result.video || rawVideo;

    setActiveJobId(item.job_id);
    setActiveBatchItem(item);
    setVideoFilename(rawVideo);
    setVideoUrl(downloadUrl(rawVideo));
    setFinalUrl(outputVideo ? downloadUrl(outputVideo) : "");
    setSubtitles(item.result.subtitles || []);
    setSelectedSubIndex(0);

    // Nạp style phụ đề nếu có
    if (item.result.subtitle_config) {
      setSubtitleConfig((prev) => ({
        ...prev,
        ...item.result.subtitle_config,
      }));
    }
    // Nạp text boxes nếu có
    if (item.result.text_boxes) {
      setTextBoxes(item.result.text_boxes);
    }
    // Nạp video settings nếu có
    if (item.result.video_settings) {
      const vs = item.result.video_settings;
      if (vs.aspect_ratio) setAspectRatio(vs.aspect_ratio);
      if (vs.keep_original_audio !== undefined) setKeepOriginalAudio(vs.keep_original_audio);
      if (vs.audio_mode) setAudioMode(vs.audio_mode);
      if (vs.original_volume !== undefined) setOriginalVolume(vs.original_volume);
      if (vs.zoom_crop !== undefined) setZoomCrop(vs.zoom_crop);
      if (vs.scale_mode) setScaleMode(vs.scale_mode);
      if (vs.video_speed !== undefined) setVideoSpeed(vs.video_speed);
      if (vs.remove_chinese !== undefined) setRemoveWatermark(vs.remove_chinese);
    }
    // Nạp cấu hình vùng làm mờ chữ gốc nếu có
    const loadedBlur = item.result.blur_region || item.result.video_settings?.blur_region;
    if (loadedBlur && typeof loadedBlur === "object") {
      setBlurRegion({ ...DEFAULT_BLUR_REGION, ...loadedBlur });
    }
  };

  const handleReRenderActiveVideo = async (targetItem = null) => {
    const item = targetItem || activeBatchItem;
    const jId = item?.job_id || activeJobId;
    const rawCandidate = item?.result?.raw_video || (videoFilename?.startsWith("subbed_") ? videoFilename.replace(/^subbed_/, "") : videoFilename) || (item?.result?.video?.startsWith("subbed_") ? item.result.video.replace(/^subbed_/, "") : item?.result?.video);
    const targetVideo = rawCandidate;

    if (!targetVideo) {
      alert("Chưa chọn video để xuất lại.");
      return;
    }

    setIsReRendering(true);
    try {
      // Tính kích thước pixel thật của vùng video trong wrapper preview
      const wrapper = document.querySelector(".video-preview-wrapper");
      const video = videoRef.current;
      let pw = 0, ph = 0;

      if (wrapper && video?.videoWidth && video?.videoHeight) {
        const r = wrapper.getBoundingClientRect();
        const vRatio = video.videoWidth / video.videoHeight;
        const wRatio = r.width / r.height;
        if (wRatio > vRatio) {
          ph = r.height;
          pw = ph * vRatio;
        } else {
          pw = r.width;
          ph = pw / vRatio;
        }
      }
      if (!pw || !ph) {
        pw = subtitleConfig.preview_width || 360;
        ph = subtitleConfig.preview_height || 640;
      }

      const res = await reRenderVideo({
        jobId: jId,
        video: targetVideo,
        subtitles: subtitleConfig.enabled ? subtitles : [],
        subtitleConfig,
        blurRegion,
        textBoxes,
        images: logoMeta ? [logoMeta] : [],
        previewWidth: Math.round(pw),
        previewHeight: Math.round(ph),
        videoSettings: {
          aspect_ratio: aspectRatio,
          keep_original_audio: keepOriginalAudio,
          audio_mode: audioMode,
          original_volume: originalVolume,
          zoom_crop: zoomCrop,
          scale_mode: scaleMode,
          video_speed: videoSpeed,
          remove_chinese: removeWatermark,
          blur_region: blurRegion,
        },
      });

      const newFilename = res.video || res.filename;
      if (!newFilename) throw new Error("Backend không trả về tên file video");

      const nextBlur = res.blur_region || blurRegion;
      setFinalUrl(downloadUrl(newFilename));

      // Cập nhật lại batch item trong bảng queue
      if (jId && batchData?.items) {
        setBatchData((prev) => {
          if (!prev) return prev;
          return {
            ...prev,
            items: prev.items.map((it) => {
              if (it.job_id === jId) {
                const updatedResult = {
                  ...(it.result || {}),
                  video: newFilename,
                  subtitles: subtitles,
                  subtitle_config: subtitleConfig,
                  blur_region: nextBlur,
                  text_boxes: textBoxes,
                };
                return {
                  ...it,
                  result: updatedResult,
                };
              }
              return it;
            }),
          };
        });

        setActiveBatchItem((prev) => {
          if (!prev || prev.job_id !== jId) return prev;
          return {
            ...prev,
            result: {
              ...(prev.result || {}),
              video: newFilename,
              subtitles: subtitles,
              subtitle_config: subtitleConfig,
              blur_region: nextBlur,
              text_boxes: textBoxes,
            },
          };
        });
      }

      alert("Đã áp dụng và xuất lại video thành công!");
    } catch (err) {
      console.error("Re-render error:", err);
      alert(`Xuất lại video thất bại: ${err.message || err}`);
    } finally {
      setIsReRendering(false);
    }
  };

  const handleCopyTitle = (id, title) => {
    if (!title) return;
    navigator.clipboard.writeText(title);
    setCopiedJobId(id);
    setTimeout(() => setCopiedJobId(null), 2000);
  };

  const handleDownloadAllZip = () => {
    if (!batchId) return;
    window.open(batchDownloadUrl(batchId), "_blank");
  };

  const handleSourceVideoUrlChange = (value) => {
    const trimmed = value?.trim() || "";
    setSourceVideoUrl(trimmed);
    setVideoUrls(trimmed);
    if (videoUrl?.startsWith("blob:")) URL.revokeObjectURL(videoUrl);
    setVideoFile(null);
    setVideoUrl(isDirectVideoUrl(trimmed) ? trimmed : "");
    setVideoFilename("");
    setSubtitles([]);
    setSelectedSubIndex(0);
    setFinalUrl("");
    setJob(null);
    setJobId("");
  };

  // Upload logo lên backend ngay khi user chọn file → lưu meta để preview drag/resize
  const handleLogoFileChange = async (file) => {
    setLogoFile(file);
    if (!file) {
      setLogoMeta(null);
      return;
    }
    try {
      const data = await uploadImage(file);
      if (data?.filename) {
        setLogoMeta({
          filename: data.filename,
          url: `${apiBaseUrl}${data.url}`,
          x: 0.85,
          y: 0.1,
          width: 0.12,
          height: 0.12,
        });
      }
    } catch (err) {
      console.error("Upload logo failed:", err);
      alert("Upload logo thất bại. Kiểm tra backend.");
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

  const handlePreviewVoice = async () => {
    if (previewing) return;
    setPreviewing(true);
    try {
      const blob = await previewVoice({ voice });
      const url = URL.createObjectURL(blob);

      if (previewAudioRef.current) {
        previewAudioRef.current.pause();
        previewAudioRef.current.src = "";
      }
      const audio = new Audio(url);
      previewAudioRef.current = audio;
      audio.onended = () => URL.revokeObjectURL(url);
      audio.onerror = () => URL.revokeObjectURL(url);
      await audio.play();
    } catch (err) {
      console.error(err);
      alert(`Không phát thử được giọng: ${err.message || err}`);
    } finally {
      setPreviewing(false);
    }
  };

  // ===== Xử lý dịch & lồng tiếng hàng loạt (Batch Processing) =====
  const handleExport = async () => {
    const urls = videoUrls
      .split("\n")
      .map((u) => u.trim())
      .filter((u) => u && !u.startsWith("#"));

    const hasMultipleFiles = videoFiles && videoFiles.length > 0;
    const hasUrls = urls.length > 0;
    const hasSingleFile = !!videoFile;
    const hasSingleUrl = !!sourceVideoUrl?.trim();

    if (!hasMultipleFiles && !hasUrls && !hasSingleFile && !hasSingleUrl) {
      alert("Vui lòng dán danh sách URL hoặc chọn ít nhất một file video để xử lý.");
      return;
    }

    setIsProcessing(true);
    setFinalUrl("");
    setJob(null);

    let filesToSend = [];
    if (hasMultipleFiles) {
      filesToSend = videoFiles;
    } else if (hasSingleFile) {
      filesToSend = [videoFile];
    }

    let urlsToSend = "";
    if (hasUrls) {
      urlsToSend = urls.join("\n");
    } else if (hasSingleUrl) {
      urlsToSend = sourceVideoUrl.trim();
    }

    try {
      const subtitle_settings = {
        pos_x: subtitleConfig.pos_x ?? subtitleConfig.x ?? 0.5,
        pos_y: subtitleConfig.pos_y ?? subtitleConfig.y ?? 0.85,
        font_size: subtitleConfig.fontSize ?? 21,
        font_family: subtitleConfig.fontFamily ?? "Arial",
        font_color: subtitleConfig.textColor ?? "#FFFFFF",
        bg_color: subtitleConfig.bgColor ?? "#000000",
        bg_opacity: subtitleConfig.bgOpacity ?? 1,
        box_width: subtitleConfig.boxWidth ?? 300,
        box_height: subtitleConfig.boxHeight ?? 50,
        border_radius: subtitleConfig.borderRadius ?? 4,
        is_show_bg: subtitleConfig.showBg ?? true,
        enabled: subtitleConfig.enabled ?? true,
        // camelCase compatibility
        fontSize: subtitleConfig.fontSize ?? 21,
        fontFamily: subtitleConfig.fontFamily ?? "Arial",
        textColor: subtitleConfig.textColor ?? "#FFFFFF",
        bgColor: subtitleConfig.bgColor ?? "#000000",
        bgOpacity: subtitleConfig.bgOpacity ?? 1,
        boxWidth: subtitleConfig.boxWidth ?? 300,
        boxHeight: subtitleConfig.boxHeight ?? 50,
        borderRadius: subtitleConfig.borderRadius ?? 4,
        showBg: subtitleConfig.showBg ?? true,
        preview_width: subtitleConfig.preview_width || 360,
        preview_height: subtitleConfig.preview_height || 640,
      };

      const video_settings = {
        zoom_crop: zoomCrop,
        scale_mode: scaleMode,
        video_speed: videoSpeed,
        remove_chinese_watermark: removeWatermark,
        remove_chinese: removeWatermark,
        keep_original_audio: keepOriginalAudio && audioMode !== "mute",
        original_audio_mode: audioMode,
        original_volume: originalVolume,
        aspect_ratio: aspectRatio,
        blur_region: blurRegion,
      };

      const payload = {
        files: filesToSend,
        videoUrls: urlsToSend,
        voice,
        rate: "+0%",
        language,
        aspectRatio,
        keepOriginalAudio: keepOriginalAudio && audioMode !== "mute",
        audioMode,
        originalVolume,
        zoomCrop,
        scaleMode,
        videoSpeed,
        subtitleConfig: subtitle_settings,
        subtitle_settings,
        video_settings,
        blurRegion,
        blur_region: blurRegion,
        textBoxes,
        logo: logoFile,
        music: musicFile,
        bg_music: musicFile,
        musicVolume,
        removeWatermark,
        removeChinese: removeWatermark,
        autoGenerateTitle,
        ai_title_enabled: autoGenerateTitle,
        burnSubtitles,
        previewWidth: subtitleConfig.preview_width || 0,
        previewHeight: subtitleConfig.preview_height || 0,
      };

      const data = await uploadBatch(payload);
      if (!data?.batch_id) throw new Error("Server không trả về batch_id");

      setBatchId(data.batch_id);
      setBatchData({
        batch_id: data.batch_id,
        total: data.total,
        completed: 0,
        failed: 0,
        is_finished: false,
        items: data.items || [],
      });
    } catch (err) {
      console.error(err);
      alert(`Khởi chạy xử lý thất bại: ${err.message || err}`);
      setIsProcessing(false);
    }
  };

  const handleBurnSubtitles = async () => {
    if (!videoFilename || (subtitles.length === 0 && !blurRegion.enabled)) {
      return alert("Chưa có video hoặc subtitle.");
    }
    setIsBurning(true);
    try {
      // Tính kích thước pixel thật của vùng video trong wrapper preview
      const wrapper = document.querySelector(".video-preview-wrapper");
      const video = videoRef.current;
      let pw = 0, ph = 0;

      if (wrapper && video?.videoWidth && video?.videoHeight) {
        const r = wrapper.getBoundingClientRect();
        const vRatio = video.videoWidth / video.videoHeight;
        const wRatio = r.width / r.height;
        if (wRatio > vRatio) {
          ph = r.height;
          pw = ph * vRatio;
        } else {
          pw = r.width;
          ph = pw / vRatio;
        }
      }

      console.log("[BurnSubtitles] preview dims:", {
        pw, ph,
        video: { w: video?.videoWidth, h: video?.videoHeight },
      });

      if (!pw || !ph) {
        alert("Không lấy được kích thước preview. Hãy đợi video load xong rồi thử lại.");
        setIsBurning(false);
        return;
      }

      const data = await renderFinal({
        jobId: activeJobId || jobId,
        video: videoFilename,
        subtitles: subtitleConfig.enabled ? subtitles : [],
        subtitleConfig,
        blurRegion,
        textBoxes,
        images: logoMeta ? [logoMeta] : [],
        previewWidth: Math.round(pw),
        previewHeight: Math.round(ph),
        videoSettings: {
          aspect_ratio: aspectRatio,
          zoom_crop: zoomCrop,
          scale_mode: scaleMode,
          video_speed: videoSpeed,
          blur_region: blurRegion,
        },
      });

      if (data?.filename) {
        setFinalUrl(downloadUrl(data.filename));
      } else {
        alert("Backend không trả filename");
      }
    } catch (err) {
      console.error(err);
      alert(`Render subtitle lỗi: ${err.message || err}`);
    } finally {
      setIsBurning(false);
    }
  };

  const handleSaveTemplate = () => {
    const template = {
      aspectRatio,
      keepOriginalAudio,
      audioMode,
      originalVolume,
      zoomCrop,
      subtitleConfig,
      blurRegion,
      language,
      voice,
    };
    localStorage.setItem("video-ai-template", JSON.stringify(template));
    alert("Đã lưu template vào trình duyệt.");
  };

  const handleApplyTemplate = () => {
    const raw = localStorage.getItem("video-ai-template");
    if (!raw) return alert("Chưa có template nào được lưu.");
    try {
      const t = JSON.parse(raw);
      setAspectRatio(t.aspectRatio ?? aspectRatio);
      setKeepOriginalAudio(t.keepOriginalAudio ?? true);
      setAudioMode(t.audioMode ?? "all");
      setOriginalVolume(t.originalVolume ?? 0.1);
      setZoomCrop(t.zoomCrop ?? 1.0);
      setSubtitleConfig(t.subtitleConfig ?? DEFAULT_SUBTITLE_CONFIG);
      setBlurRegion(t.blurRegion ? { ...DEFAULT_BLUR_REGION, ...t.blurRegion } : DEFAULT_BLUR_REGION);
      setLanguage(t.language ?? "vi");
      setVoice(t.voice ?? voice);
      alert("Đã áp dụng template.");
    } catch {
      alert("Template lỗi, không áp dụng được.");
    }
  };

  const handleReset = () => {
    if (!confirm("Đặt lại toàn bộ chỉnh sửa và hàng đợi?")) return;
    if (videoUrl?.startsWith("blob:")) URL.revokeObjectURL(videoUrl);
    setVideoFile(null);
    setVideoFiles([]);
    setSourceVideoUrl("");
    setVideoUrls("");
    setVideoUrl("");
    setVideoFilename("");
    setLogoFile(null);
    setLogoMeta(null);
    setMusicFile(null);
    setMusicVolume(0.25);
    setAutoGenerateTitle(true);
    setBurnSubtitles(true);
    setAspectRatio("9 / 16");
    setKeepOriginalAudio(true);
    setAudioMode("all");
    setOriginalVolume(0.1);
    setRemoveWatermark(false);
    setZoomCrop(1.0);
    setSubtitleConfig(DEFAULT_SUBTITLE_CONFIG);
    setBlurRegion(DEFAULT_BLUR_REGION);
    setSubtitles([]);
    setSelectedSubIndex(0);
    setTextBoxes([]);
    setLanguage("vi");
    setFinalUrl("");
    setJob(null);
    setJobId("");
    setBatchId("");
    setBatchData(null);
    setCopiedJobId(null);
    setActiveJobId("");
    setActiveBatchItem(null);
    setIsReRendering(false);
  };

  const parsedUrls = videoUrls
    .split("\n")
    .map((u) => u.trim())
    .filter((u) => u && !u.startsWith("#"));
  const urlCount = parsedUrls.length;

  const hasActiveBatch = Boolean(batchData && batchData.items && batchData.items.length > 0);

  const displayQueueItems = hasActiveBatch
    ? batchData.items
    : [
        ...parsedUrls.map((url, idx) => ({
          job_id: `draft-url-${idx}`,
          name: url,
          url: url,
          type: "url",
          status: "Pending",
          progress: 0,
          isDraft: true,
        })),
        ...videoFiles.map((file, idx) => ({
          job_id: `draft-file-${idx}`,
          name: file.name,
          type: "file",
          status: "Pending",
          progress: 0,
          isDraft: true,
        })),
        ...(videoFile && videoFiles.length === 0 && parsedUrls.length === 0
          ? [{ job_id: "draft-file-single", name: videoFile.name, type: "file", status: "Pending", progress: 0, isDraft: true }]
          : []),
        ...(sourceVideoUrl && videoFiles.length === 0 && parsedUrls.length === 0 && !videoFile
          ? [{ job_id: "draft-url-single", name: sourceVideoUrl, url: sourceVideoUrl, type: "url", status: "Pending", progress: 0, isDraft: true }]
          : []),
      ];

  const totalCount = hasActiveBatch ? (batchData.total || batchData.items.length) : displayQueueItems.length;
  const completedCount = hasActiveBatch ? (batchData.completed || 0) : 0;
  const failedCount = hasActiveBatch ? (batchData.failed || 0) : 0;
  const runningCount = hasActiveBatch ? Math.max(0, totalCount - completedCount - failedCount) : 0;

  return (
    <div className="translate-video-page">
      <div className="page-header-row">
        <h1 className="page-title" style={{ margin: 0 }}>
          <span className="badge-dot" />
          Dịch video ngắn (Shorts / TikTok)
        </h1>
      </div>

      {/* Batch Input: Textarea nhiều URL + Upload nhiều file video */}
      <div className="batch-input-panel">
        <div className="batch-input-grid">
          {/* Cột 1: Danh sách video URL */}
          <div className="batch-input-col">
            <div className="row-between" style={{ marginBottom: 6 }}>
              <label className="field-label" style={{ margin: 0, display: "flex", alignItems: "center" }}>
                <Globe size={14} style={{ marginRight: 6, color: "#3b82f6" }} />
                Danh sách URL video (Douyin / TikTok / YouTube)
              </label>
              <span className="batch-counter-badge">
                {urlCount > 0 ? `${urlCount} link URL` : "0 link"}
              </span>
            </div>
            <textarea
              className="batch-url-textarea"
              rows={4}
              value={videoUrls}
              onChange={(e) => {
                setVideoUrls(e.target.value);
                const firstUrl = e.target.value.split("\n").map(u => u.trim()).find(u => u);
                setSourceVideoUrl(firstUrl || "");
              }}
              placeholder={`Dán danh sách link Douyin / TikTok / YouTube vào đây (mỗi dòng 1 link)...
https://www.douyin.com/video/...
https://www.tiktok.com/@user/video/...
https://www.youtube.com/watch?v=...`}
            />
            <div style={{ fontSize: 12, color: "#64748b", marginTop: 4 }}>
              Hệ thống sẽ tự động tải video từ từng URL trong danh sách vào hàng đợi nền.
            </div>
          </div>

          {/* Cột 2: Upload nhiều file video */}
          <div className="batch-input-col">
            <div className="row-between" style={{ marginBottom: 6 }}>
              <label className="field-label" style={{ margin: 0, display: "flex", alignItems: "center" }}>
                <UploadCloud size={14} style={{ marginRight: 6, color: "#3b82f6" }} />
                Upload nhiều file video từ máy tính
              </label>
              <span className="batch-counter-badge">
                {videoFiles.length > 0 ? `${videoFiles.length} file video` : "0 file"}
              </span>
            </div>

            <div
              className={`batch-file-dropzone ${isDragging ? "dragging" : ""}`}
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setIsDragging(false);
                if (e.dataTransfer.files?.length) {
                  handleFilesSelected(e.dataTransfer.files);
                }
              }}
              onClick={() => fileInputRef.current?.click()}
            >
              <input
                ref={fileInputRef}
                type="file"
                multiple
                accept="video/*"
                style={{ display: "none" }}
                onChange={(e) => {
                  if (e.target.files?.length) {
                    handleFilesSelected(e.target.files);
                  }
                }}
              />
              <UploadCloud size={24} color="#3b82f6" />
              <div style={{ fontSize: 13, fontWeight: 500, marginTop: 4 }}>
                Kéo & thả nhiều video vào đây, hoặc <span style={{ color: "#3b82f6", textDecoration: "underline" }}>bấm để chọn file</span>
              </div>
              <div style={{ fontSize: 11.5, color: "#64748b", marginTop: 2 }}>
                Hỗ trợ chọn nhiều file MP4, MOV, WebM cùng lúc
              </div>
            </div>

            {videoFiles.length > 0 && (
              <div className="selected-files-list">
                <div className="row-between" style={{ marginBottom: 6 }}>
                  <span style={{ fontSize: 12, fontWeight: 600 }}>
                    File đã chọn ({videoFiles.length}):
                  </span>
                  <button
                    type="button"
                    className="btn-text-danger"
                    onClick={handleClearAllFiles}
                    style={{ fontSize: 11.5 }}
                  >
                    Xóa tất cả
                  </button>
                </div>
                <div className="file-badges-container">
                  {videoFiles.map((f, idx) => (
                    <div key={idx} className="file-badge">
                      <Film size={11} style={{ marginRight: 4, flexShrink: 0 }} />
                      <span className="file-badge-name" title={f.name}>{f.name}</span>
                      <span className="file-badge-size">({(f.size / (1024 * 1024)).toFixed(1)}MB)</span>
                      <button
                        type="button"
                        className="file-badge-remove"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleRemoveFile(idx);
                        }}
                        title="Xóa file này"
                      >
                        <X size={11} />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Thanh nút lớn Bắt đầu xử lý hàng loạt */}
      <div
        className="batch-action-bar"
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: 16,
          background: "#f8fafc",
          border: "1px solid #e2e8f0",
          borderRadius: 10,
          padding: "12px 18px",
        }}
      >
        <div style={{ fontSize: 13.5, color: "#334155" }}>
          {totalCount > 0 ? (
            <span>
              🎯 Đã chuẩn bị <strong>{totalCount} video</strong> trong hàng đợi ({urlCount} link URL, {videoFiles.length} file tải lên)
            </span>
          ) : (
            <span style={{ color: "#64748b" }}>
              💡 Dán danh sách link hoặc tải các file video lên để bắt đầu dịch và lồng tiếng tự động
            </span>
          )}
        </div>
        <button
          type="button"
          className="btn btn-primary"
          style={{
            fontSize: 14.5,
            padding: "8px 24px",
            fontWeight: 600,
            display: "inline-flex",
            alignItems: "center",
            boxShadow: "0 2px 6px rgba(59, 108, 246, 0.3)",
          }}
          disabled={isProcessing || totalCount === 0}
          onClick={handleExport}
        >
          {isProcessing ? (
            <>
              <Loader2 size={16} className="spin-icon" style={{ marginRight: 8 }} />
              Đang xử lý hàng loạt ({totalCount} video)...
            </>
          ) : (
            <>
              <Play size={16} style={{ marginRight: 8 }} fill="currentColor" />
              {totalCount > 1
                ? `Bắt đầu xử lý (${totalCount} video)`
                : totalCount === 1
                ? "Bắt đầu xử lý (1 video)"
                : "Bắt đầu xử lý hàng loạt"}
            </>
          )}
        </button>
      </div>

      {/* Batch Queue & Progress Table (Luôn hiển thị trực tiếp dưới phần input) */}
      <div className="batch-queue-card" style={{ marginBottom: 20 }}>
        <div className="batch-queue-header">
          <div className="batch-queue-title-group">
            <h3 className="batch-queue-title">
              <ListPlus size={18} color="#3b82f6" /> Danh sách video trong hàng đợi ({totalCount})
            </h3>
            <div className="batch-stats-badges">
              <span className="batch-stat-badge">Tổng: {totalCount}</span>
              <span className="batch-stat-badge success">Hoàn thành: {completedCount}</span>
              {runningCount > 0 && (
                <span className="batch-stat-badge running">Đang chạy: {runningCount}</span>
              )}
              {failedCount > 0 && (
                <span className="batch-stat-badge danger">Lỗi: {failedCount}</span>
              )}
              {!hasActiveBatch && totalCount > 0 && (
                <span className="batch-stat-badge pending">Chờ xử lý: {totalCount}</span>
              )}
            </div>
          </div>

          <div className="batch-queue-actions">
            <button
              type="button"
              className="btn btn-primary"
              style={{ fontSize: 13, padding: "6px 14px", display: "inline-flex", alignItems: "center" }}
              disabled={isProcessing || totalCount === 0}
              onClick={handleExport}
              title="Bắt đầu dịch và lồng tiếng tất cả video trong hàng đợi"
            >
              {isProcessing ? (
                <>
                  <Loader2 size={14} className="spin-icon" style={{ marginRight: 6 }} /> Đang xử lý...
                </>
              ) : (
                <>
                  <Play size={14} style={{ marginRight: 6 }} fill="currentColor" />
                  {totalCount > 1 ? `Bắt đầu xử lý (${totalCount})` : "Bắt đầu xử lý"}
                </>
              )}
            </button>
            <button
              type="button"
              className="btn btn-outline"
              disabled={!batchData?.completed || batchData.completed === 0}
              onClick={handleDownloadAllZip}
              title="Tải tất cả video đã hoàn thành dạng file nén ZIP"
            >
              <Download size={15} style={{ marginRight: 6 }} />
              Tải tất cả (ZIP)
            </button>
          </div>
        </div>

        <div className="batch-table-wrapper">
          <table className="batch-table">
            <thead>
              <tr>
                <th style={{ width: 45 }}>#</th>
                <th>Tên / URL video</th>
                <th style={{ width: 150 }}>Trạng thái</th>
                <th style={{ width: 140 }}>Tiến trình</th>
                <th>Tiêu đề AI sinh ra</th>
                <th style={{ width: 230, textAlign: "center" }}>Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {displayQueueItems.length === 0 ? (
                <tr>
                  <td colSpan={6} style={{ textAlign: "center", padding: "36px 16px", color: "#64748b" }}>
                    <Film size={28} style={{ margin: "0 auto 8px", display: "block", color: "#94a3b8" }} />
                    Chưa có video nào trong hàng đợi. Nhập link hoặc kéo thả file video ở trên và bấm "Bắt đầu xử lý hàng loạt".
                  </td>
                </tr>
              ) : (
                displayQueueItems.map((item, index) => {
                  const isDraft = !!item.isDraft;
                  const isCompleted = !isDraft && (item.progress === 100 || item.status === "Done" || item.status?.includes("Completed")) && !!item.result?.video;
                  const isFailed = !isDraft && (item.status?.startsWith("Failed") || !!item.error);
                  const isRunning = !isDraft && !isCompleted && !isFailed;
                  const isSelected = activeJobId === item.job_id;
                  const aiTitle = item.ai_title || item.result?.ai_title;

                  return (
                    <tr
                      key={item.job_id || index}
                      className={`${isCompleted ? "row-completed" : ""} ${isSelected ? "row-active" : ""}`}
                    >
                      <td>{index + 1}</td>
                      <td>
                        <div className="batch-item-name" title={item.name || item.url}>
                          {item.type === "url" ? (
                            <span className="badge-url">URL</span>
                          ) : (
                            <span className="badge-file">FILE</span>
                          )}
                          <span className="item-name-text">{item.name || item.url}</span>
                          {isSelected && <span className="badge-active-tag">Đang chọn</span>}
                        </div>
                      </td>
                      <td>
                        <span className={`status-badge ${getStatusBadgeClass(item.status, isCompleted, isFailed)}`}>
                          {isRunning && <Loader2 size={12} className="spin-icon" style={{ marginRight: 4 }} />}
                          {isCompleted && <CheckCircle2 size={12} style={{ marginRight: 4 }} />}
                          {isFailed && <AlertCircle size={12} style={{ marginRight: 4 }} />}
                          {isDraft ? "Đang chờ" : formatStatusLabel(item.status)}
                        </span>
                      </td>
                      <td>
                        <div className="batch-progress-bar-container">
                          <div
                            className={`batch-progress-bar-fill ${isCompleted ? "done" : isFailed ? "error" : isRunning ? "active" : ""}`}
                            style={{ width: `${item.progress || 0}%` }}
                          />
                          <span className="batch-progress-text">{item.progress || 0}%</span>
                        </div>
                      </td>
                      <td>
                        {aiTitle ? (
                          <div className="batch-ai-title-cell">
                            <span className="batch-ai-title-text" title={aiTitle}>
                              {aiTitle}
                            </span>
                            <button
                              type="button"
                              className="btn-copy-title"
                              onClick={() => handleCopyTitle(item.job_id, aiTitle)}
                              title="Sao chép tiêu đề video"
                            >
                              {copiedJobId === item.job_id ? (
                                <Check size={13} color="#16a34a" />
                              ) : (
                                <Copy size={13} />
                              )}
                            </button>
                          </div>
                        ) : (
                          <span style={{ color: "#94a3b8", fontSize: 12 }}>
                            {isRunning ? "Đang chờ sinh tiêu đề..." : isDraft ? "— (Sẽ tạo tự động)" : "—"}
                          </span>
                        )}
                      </td>
                      <td style={{ textAlign: "center" }}>
                        <div className="batch-row-actions">
                          {isCompleted && (
                            <>
                              <button
                                type="button"
                                className={`btn-action-view ${isSelected ? "active" : ""}`}
                                onClick={() => {
                                  handleSelectBatchItem(item);
                                  document.querySelector(".preview-card")?.scrollIntoView({ behavior: "smooth", block: "start" });
                                }}
                                title="Xem trước và hậu kỳ video này"
                              >
                                <Eye size={13} style={{ marginRight: 4 }} />
                                {isSelected ? "Đang xem" : "Xem"}
                              </button>
                              {isSelected && (
                                <button
                                  type="button"
                                  className="btn-action-rerender"
                                  onClick={() => handleReRenderActiveVideo(item)}
                                  disabled={isReRendering}
                                  title="Áp dụng các thay đổi và xuất lại video này"
                                >
                                  {isReRendering ? (
                                    <Loader2 size={13} className="spin-icon" style={{ marginRight: 4 }} />
                                  ) : (
                                    <RefreshCw size={13} style={{ marginRight: 4 }} />
                                  )}
                                  Xuất lại
                                </button>
                              )}
                              <a
                                href={downloadUrl(item.result.video)}
                                download
                                className="btn-action-download"
                                title="Tải video này về máy"
                              >
                                <Download size={13} style={{ marginRight: 4 }} /> Tải về
                              </a>
                            </>
                          )}
                          {isDraft && (
                            <span style={{ fontSize: 12, color: "#94a3b8" }}>Chờ bấm xử lý</span>
                          )}
                          {isRunning && (
                            <span style={{ fontSize: 12, color: "#64748b" }}>Đang xử lý...</span>
                          )}
                          {isFailed && (
                            <span style={{ fontSize: 12, color: "#ef4444" }} title={item.error}>
                              Thất bại
                            </span>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Banner thông báo video đang chọn để hậu kỳ */}
      {activeBatchItem && (
        <div className="active-video-banner">
          <div className="active-video-info">
            <Film size={16} color="#166534" />
            <span>
              Đang hậu kỳ video: <strong>{activeBatchItem.name || activeBatchItem.url}</strong> - Hậu kỳ phụ đề & bộ lọc
            </span>
            <span className="badge-active-tag">Hậu kỳ phụ đề & bộ lọc</span>
          </div>
          <div className="active-video-actions">
            <button
              type="button"
              className="btn btn-primary btn-sm"
              style={{ background: "#059669", borderColor: "#059669", fontSize: 13, padding: "6px 14px", display: "inline-flex", alignItems: "center" }}
              onClick={() => handleReRenderActiveVideo()}
              disabled={isReRendering || isProcessing}
            >
              {isReRendering ? (
                <Loader2 size={14} className="spin-icon" style={{ marginRight: 6 }} />
              ) : (
                <RefreshCw size={14} style={{ marginRight: 6 }} />
              )}
              {isReRendering ? "Đang xuất lại..." : "Áp dụng & Xuất lại video này"}
            </button>
          </div>
        </div>
      )}

      <div className={`editor-grid ${aspectRatio === "16 / 9" ? "editor-grid-landscape" : ""}`}>
        {/* Left column - Preview */}
        <PreviewArea
          videoUrl={videoUrl}
          sourceVideoUrl={sourceVideoUrl}
          videoRef={videoRef}
          aspectRatio={aspectRatio}
          videoSpeed={videoSpeed}
          zoomCrop={zoomCrop}
          scaleMode={scaleMode}
          onMetadata={() => { }}
          onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
          subtitleConfig={subtitleConfig}
          setSubtitleConfig={setSubtitleConfig}
          subtitles={subtitles}
          setSubtitles={setSubtitles}
          selectedSubIndex={selectedSubIndex}
          setSelectedSubIndex={setSelectedSubIndex}
          logoMeta={logoMeta}
          setLogoMeta={setLogoMeta}
          onPickVideo={handlePickVideo}
          jobStatus={job?.status}
          jobProgress={job?.progress}
          finalUrl={finalUrl}
          textBoxes={textBoxes}
          setTextBoxes={setTextBoxes}
          blurRegion={blurRegion}
          setBlurRegion={setBlurRegion}
          blurFocusSignal={blurFocusSignal}
        />

        {/* Right column - Controls */}
        <div>
          <VideoAdjustPanel
            logoFile={logoFile}
            setLogoFile={handleLogoFileChange}
            musicFile={musicFile}
            setMusicFile={setMusicFile}
            musicVolume={musicVolume}
            setMusicVolume={setMusicVolume}
            aspectRatio={aspectRatio}
            setAspectRatio={setAspectRatio}
            keepOriginalAudio={keepOriginalAudio}
            setKeepOriginalAudio={setKeepOriginalAudio}
            audioMode={audioMode}
            setAudioMode={setAudioMode}
            originalVolume={originalVolume}
            setOriginalVolume={setOriginalVolume}
            removeWatermark={removeWatermark}
            setRemoveWatermark={setRemoveWatermark}
            zoomCrop={zoomCrop}
            setZoomCrop={setZoomCrop}
            scaleMode={scaleMode}
            setScaleMode={setScaleMode}
            videoSpeed={videoSpeed}
            setVideoSpeed={setVideoSpeed}
            autoGenerateTitle={autoGenerateTitle}
            setAutoGenerateTitle={setAutoGenerateTitle}
            burnSubtitles={burnSubtitles}
            setBurnSubtitles={setBurnSubtitles}
          />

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

          <ExportPanel
            language={language}
            setLanguage={setLanguage}
            voice={voice}
            setVoice={setVoice}
            voiceOptions={voiceOptions}
            onPreviewVoice={handlePreviewVoice}
            previewing={previewing}
            onExport={handleExport}
            isProcessing={isProcessing}
            batchCount={urlCount + videoFiles.length}
            hasSubtitles={subtitles.length > 0 || (!!videoFilename && blurRegion.enabled)}
            onBurnSubtitles={handleBurnSubtitles}
            isBurning={isBurning}
            subtitleEnabled={subtitleConfig.enabled}
            finalUrl={finalUrl}
            onSaveTemplate={handleSaveTemplate}
            onApplyTemplate={handleApplyTemplate}
            onReset={handleReset}
            activeBatchItem={activeBatchItem}
            onReRenderActive={() => handleReRenderActiveVideo()}
            isReRendering={isReRendering}
          />
        </div>
      </div>
    </div>
  );
}
