import { Download, RotateCcw, ArrowLeft, CheckCircle, Film, Clock, Monitor, HardDrive } from "lucide-react";
import { getScriptVideoFileUrl, getRenderDownloadUrl } from "../../api";

export default function FinalVideoResult({
  videoUrl,
  jobId,
  duration,
  resolution,
  fileSize,
  title,
  onBackToStoryboard,
  onReRender,
}) {
  const fullVideoUrl = getScriptVideoFileUrl(videoUrl);
  const downloadLink = jobId ? getRenderDownloadUrl(jobId) : fullVideoUrl;

  const formatDuration = (secs) => {
    const s = Math.floor(secs || 0);
    const m = Math.floor(s / 60);
    const remS = s % 60;
    return `${m} phút ${remS} giây`;
  };

  return (
    <div className="final-video-container" style={{ maxWidth: 960, margin: "0 auto", padding: "10px 0 40px" }}>
      {/* Header */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 20 }}>
        <div>
          <button
            type="button"
            className="btn btn-ghost"
            onClick={onBackToStoryboard}
            style={{ display: "inline-flex", alignItems: "center", gap: 6, marginBottom: 8, padding: "4px 8px" }}
          >
            <ArrowLeft size={16} />
            Quay lại Storyboard
          </button>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <span
              style={{
                width: 28,
                height: 28,
                borderRadius: "50%",
                background: "#dcfce7",
                color: "#16a34a",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <CheckCircle size={18} />
            </span>
            <h1 className="page-title" style={{ margin: 0, fontSize: 22 }}>
              Video hoàn tất
            </h1>
          </div>
          <p className="panel-subtitle" style={{ margin: "4px 0 0", fontSize: 13.5 }}>
            {title || "Video kể chuyện hoàn chỉnh từ kịch bản"}
          </p>
        </div>

        {/* Action Buttons */}
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <button
            type="button"
            className="btn btn-outline"
            onClick={onReRender}
            style={{ display: "inline-flex", alignItems: "center", gap: 8 }}
          >
            <RotateCcw size={15} />
            Tạo lại video
          </button>
          <a
            href={downloadLink}
            download={`story_video_${jobId || "final"}.mp4`}
            className="btn btn-primary"
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 8,
              textDecoration: "none",
              padding: "10px 20px",
              fontWeight: 600,
            }}
          >
            <Download size={16} />
            Tải video
          </a>
        </div>
      </div>

      {/* Main Video Player Card */}
      <div className="panel" style={{ padding: 18, marginBottom: 20 }}>
        <div
          style={{
            position: "relative",
            width: "100%",
            borderRadius: 10,
            overflow: "hidden",
            background: "#000",
            boxShadow: "0 10px 30px rgba(0,0,0,0.15)",
          }}
        >
          <video
            src={fullVideoUrl}
            controls
            autoPlay
            style={{
              width: "100%",
              maxHeight: "65vh",
              display: "block",
              margin: "0 auto",
            }}
          />
        </div>

        {/* Video Stats Metadata */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(3, 1fr)",
            gap: 14,
            marginTop: 18,
            paddingTop: 16,
            borderTop: "1px solid var(--border)",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 12,
              padding: "10px 14px",
              background: "#fafbff",
              borderRadius: 8,
              border: "1px solid var(--border)",
            }}
          >
            <Clock size={20} color="var(--primary)" />
            <div>
              <div style={{ fontSize: 11.5, color: "var(--muted)", textTransform: "uppercase" }}>Thời lượng</div>
              <div style={{ fontSize: 14, fontWeight: 700 }}>{formatDuration(duration)}</div>
            </div>
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 12,
              padding: "10px 14px",
              background: "#fafbff",
              borderRadius: 8,
              border: "1px solid var(--border)",
            }}
          >
            <Monitor size={20} color="var(--primary)" />
            <div>
              <div style={{ fontSize: 11.5, color: "var(--muted)", textTransform: "uppercase" }}>Độ phân giải</div>
              <div style={{ fontSize: 14, fontWeight: 700 }}>{resolution || "1920x1080 (16:9)"}</div>
            </div>
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 12,
              padding: "10px 14px",
              background: "#fafbff",
              borderRadius: 8,
              border: "1px solid var(--border)",
            }}
          >
            <HardDrive size={20} color="var(--primary)" />
            <div>
              <div style={{ fontSize: 11.5, color: "var(--muted)", textTransform: "uppercase" }}>Dung lượng</div>
              <div style={{ fontSize: 14, fontWeight: 700 }}>{fileSize || "Đang tính..."}</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
