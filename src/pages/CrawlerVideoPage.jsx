import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  Search,
  Flame,
  Clock,
  Filter,
  ArrowUpDown,
  Hash,
  Play,
  Copy,
  Check,
  Download,
  ArrowRight,
  ExternalLink,
  Layers,
  X,
  Loader2,
  CheckSquare,
  Square,
  Sparkles,
  Eye,
  Heart,
  MessageCircle,
  Share2,
  Tv,
  Volume2,
  Mic,
  Video,
  UserCheck,
  Users,
  Film,
  Bookmark,
  BookmarkCheck,
  Trash2,
  Edit3,
  Tag,
  Save,
} from "lucide-react";
import {
  crawlVideosApi,
  getCrawlerHotApi,
  searchUsersApi,
  getUserVideosApi,
  getSavedChannelsApi,
  getSavedChannelIdsApi,
  saveChannelApi,
  removeSavedChannelApi,
  updateSavedChannelMetaApi,
} from "../api";

const POPULAR_TAGS = [
  { label: "Cơ khí / Tự chế", query: "cơ khí" },
  { label: "Thợ hàn / Điện hàn", query: "thợ hàn" },
  { label: "Phát minh tự chế", query: "phát minh" },
  { label: "Mẹo vặt công cụ", query: "mẹo vặt công cụ" },
  { label: "Hài hước", query: "hài hước" },
  { label: "Ẩm thực", query: "ẩm thực đường phố" },
  { label: "Review phim", query: "review phim ngắn" },
  { label: "Mẹo vặt", query: "mẹo vặt cuộc sống" },
  { label: "Công nghệ", query: "công nghệ thông minh" },
  { label: "Trend biến hình", query: "trend biến hình" },
  { label: "Thú cưng", query: "thú cưng đáng yêu" },
  { label: "Bóng đá / Thể thao", query: "bóng đá highlight" },
];

function formatNumber(num) {
  if (!num || isNaN(num)) return "0";
  const n = Number(num);
  if (n >= 1_000_000) return (n / 1_000_000).toFixed(1) + "M";
  if (n >= 1_000) return (n / 1_000).toFixed(1) + "K";
  return n.toLocaleString();
}

function formatDate(timestamp) {
  if (!timestamp) return "";
  try {
    const d = new Date(timestamp * 1000);
    return d.toLocaleDateString("vi-VN", {
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    });
  } catch {
    return "";
  }
}

export default function CrawlerVideoPage() {
  const navigate = useNavigate();

  // Search Mode: "video" (mặc định) hoặc "creator" (tìm kênh/tác giả)
  const [searchMode, setSearchMode] = useState("video");

  // Filters State for Videos
  const [keyword, setKeyword] = useState("");
  const [platform, setPlatform] = useState("douyin");
  const [timeRange, setTimeRange] = useState("1_month");
  const [sortType, setSortType] = useState("views");
  const [durationFilter, setDurationFilter] = useState("all");
  const [audioType, setAudioType] = useState("all");
  const [limit, setLimit] = useState(20);

  // Filters State for Creators / Channels
  const [userSortType, setUserSortType] = useState("fans"); // "fans", "likes", "default"
  const [userLimit, setUserLimit] = useState(20);
  const [creatorCategoryFilter, setCreatorCategoryFilter] = useState("all");

  // Results State
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState([]);
  const [userResults, setUserResults] = useState([]);
  const [loadingCreatorId, setLoadingCreatorId] = useState(null);
  const [activeChannelBanner, setActiveChannelBanner] = useState(null);
  const [keywordZh, setKeywordZh] = useState("");
  const [selectedIds, setSelectedIds] = useState(new Set());
  const [copiedId, setCopiedId] = useState(null);
  const [errorMsg, setErrorMsg] = useState("");

  // Preview Modal
  const [previewVideo, setPreviewVideo] = useState(null);

  // Trending Topics list
  const [trendingTopics, setTrendingTopics] = useState([]);
  const [loadingHot, setLoadingHot] = useState(false);

  // Saved Channels State (MongoDB)
  const [savedChannels, setSavedChannels] = useState([]);
  const [savedSecUids, setSavedSecUids] = useState(new Set());
  const [loadingSaved, setLoadingSaved] = useState(false);
  const [savingChannelId, setSavingChannelId] = useState(null);
  const [savedSearchKeyword, setSavedSearchKeyword] = useState("");
  const [savedTagFilter, setSavedTagFilter] = useState("all");
  const [editingChannel, setEditingChannel] = useState(null);
  const [editNote, setEditNote] = useState("");
  const [editTags, setEditTags] = useState("");
  const [savingMeta, setSavingMeta] = useState(false);

  // Load saved channels from MongoDB
  async function loadSavedData() {
    setLoadingSaved(true);
    try {
      const res = await getSavedChannelsApi();
      if (res?.success && Array.isArray(res.data)) {
        setSavedChannels(res.data);
        setSavedSecUids(new Set(res.data.map((c) => c.sec_uid)));
      }
    } catch (err) {
      console.warn("Could not load saved channels:", err);
    } finally {
      setLoadingSaved(false);
    }
  }

  // Load hot topics and saved channels on initial mount
  useEffect(() => {
    async function loadHot() {
      setLoadingHot(true);
      try {
        const res = await getCrawlerHotApi(10);
        if (res?.topics) {
          setTrendingTopics(res.topics);
        }
      } catch (err) {
        console.warn("Could not load hot topics:", err);
      } finally {
        setLoadingHot(false);
      }
    }
    loadHot();
    loadSavedData();
  }, []);

  // Toggle Lưu / Bỏ lưu kênh
  async function handleToggleSaveChannel(creator) {
    if (!creator || !creator.sec_uid) return;
    const isSaved = savedSecUids.has(creator.sec_uid);
    setSavingChannelId(creator.sec_uid);

    try {
      if (isSaved) {
        await removeSavedChannelApi(creator.sec_uid);
        setSavedSecUids((prev) => {
          const next = new Set(prev);
          next.delete(creator.sec_uid);
          return next;
        });
        setSavedChannels((prev) => prev.filter((c) => c.sec_uid !== creator.sec_uid));
      } else {
        const res = await saveChannelApi({
          sec_uid: creator.sec_uid,
          uid: creator.uid || creator.douyin_id || "",
          douyin_id: creator.douyin_id || "",
          nickname: creator.nickname,
          avatar: creator.avatar,
          signature: creator.signature,
          signature_vi: creator.signature_vi,
          followers: creator.followers,
          total_likes: creator.total_likes,
          video_count: creator.video_count,
          category: creator.category || "diy",
          category_label: creator.category_label || "Chế tạo DIY",
          custom_tags: creator.custom_tags || (creator.category_label ? [creator.category_label] : ["Cơ khí"]),
          note: creator.note || "",
          url: creator.url,
          platform: "douyin",
        });
        if (res?.success && res.data) {
          setSavedSecUids((prev) => new Set(prev).add(creator.sec_uid));
          setSavedChannels((prev) => {
            const exists = prev.some((c) => c.sec_uid === creator.sec_uid);
            if (exists) return prev.map((c) => (c.sec_uid === creator.sec_uid ? res.data : c));
            return [res.data, ...prev];
          });
        }
      }
    } catch (err) {
      console.error("Save channel error:", err);
      alert(err.message || "Không thể lưu kênh vào MongoDB.");
    } finally {
      setSavingChannelId(null);
    }
  }

  // Xóa kênh đã lưu
  async function handleDeleteSavedChannel(secUid, nickname) {
    if (!window.confirm(`Bạn có chắc chắn muốn bỏ lưu kênh "${nickname || 'này'}" khỏi MongoDB?`)) {
      return;
    }
    setSavingChannelId(secUid);
    try {
      await removeSavedChannelApi(secUid);
      setSavedSecUids((prev) => {
        const next = new Set(prev);
        next.delete(secUid);
        return next;
      });
      setSavedChannels((prev) => prev.filter((c) => c.sec_uid !== secUid));
    } catch (err) {
      console.error("Delete saved channel error:", err);
      alert(err.message || "Xóa kênh thất bại.");
    } finally {
      setSavingChannelId(null);
    }
  }

  // Mở modal sửa note / tags
  function handleOpenEditMeta(channel) {
    setEditingChannel(channel);
    setEditNote(channel.note || "");
    setEditTags(Array.isArray(channel.custom_tags) ? channel.custom_tags.join(", ") : "");
  }

  // Lưu note / tags
  async function handleSaveMeta() {
    if (!editingChannel) return;
    setSavingMeta(true);
    try {
      const tagsArray = editTags
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean);
      const res = await updateSavedChannelMetaApi(editingChannel.sec_uid, {
        note: editNote,
        custom_tags: tagsArray,
      });
      if (res?.success && res.data) {
        setSavedChannels((prev) =>
          prev.map((c) => (c.sec_uid === editingChannel.sec_uid ? res.data : c))
        );
        setEditingChannel(null);
      }
    } catch (err) {
      console.error("Update channel meta error:", err);
      alert(err.message || "Cập nhật ghi chú thất bại.");
    } finally {
      setSavingMeta(false);
    }
  }

  async function handleCrawl(targetKeyword, overrideDuration, overrideAudio) {
    const rawKw = typeof targetKeyword === "string" ? targetKeyword : keyword;
    const kw = (rawKw || "").trim();
    if (!kw) {
      setErrorMsg("Vui lòng nhập từ khóa tìm kiếm.");
      return;
    }

    const dur = overrideDuration !== undefined ? overrideDuration : durationFilter;
    const aud = overrideAudio !== undefined ? overrideAudio : audioType;

    setLoading(true);
    setErrorMsg("");
    setSelectedIds(new Set());

    try {
      const resp = await crawlVideosApi({
        keyword: kw,
        platform,
        time_range: timeRange,
        sort_type: sortType,
        duration_filter: dur,
        audio_type: aud,
        limit: Number(limit) || 20,
      });

      if (resp?.success && Array.isArray(resp.data)) {
        setResults(resp.data);
        setKeywordZh(resp.keyword_zh || "");
      } else {
        setResults([]);
        setErrorMsg("Không tìm thấy video phù hợp. Vui lòng thử từ khóa khác.");
      }
    } catch (err) {
      console.error("Crawl error:", err);
      setErrorMsg(err.message || "Có lỗi xảy ra trong quá trình thu thập video.");
    } finally {
      setLoading(false);
    }
  }

  async function handleSearchCreators(targetKeyword, overrideSort, overrideLimit) {
    const rawKw = typeof targetKeyword === "string" ? targetKeyword : keyword;
    const kw = (rawKw || "").trim();
    if (!kw) {
      setErrorMsg("Vui lòng nhập chủ đề hoặc tên kênh cần tìm.");
      return;
    }

    const sort = overrideSort !== undefined ? overrideSort : userSortType;
    const lim = overrideLimit !== undefined ? overrideLimit : userLimit;

    setLoading(true);
    setErrorMsg("");

    try {
      const resp = await searchUsersApi({
        keyword: kw,
        platform: "douyin",
        sort_type: sort,
        limit: Number(lim) || 20,
      });

      if (resp?.success && Array.isArray(resp.data)) {
        setUserResults(resp.data);
        setCreatorCategoryFilter("all");
        setKeywordZh(resp.keyword_zh || "");
      } else {
        setUserResults([]);
        setErrorMsg("Không tìm thấy kênh/tác giả phù hợp. Vui lòng thử từ khóa khác.");
      }
    } catch (err) {
      console.error("Search creators error:", err);
      setErrorMsg(err.message || "Có lỗi xảy ra khi tìm kiếm kênh Douyin.");
    } finally {
      setLoading(false);
    }
  }

  function handleTriggerSearch(targetKeyword) {
    if (searchMode === "creator") {
      handleSearchCreators(targetKeyword);
    } else {
      handleCrawl(targetKeyword);
    }
  }

  async function handleCrawlCreatorVideos(creator) {
    if (!creator) return;
    setLoadingCreatorId(creator.sec_uid);
    setErrorMsg("");

    try {
      const resp = await getUserVideosApi({
        sec_uid: creator.sec_uid,
        nickname: creator.nickname,
        douyin_id: creator.douyin_id,
        limit: 20,
        sort_type: "views",
      });

      if (resp?.success && Array.isArray(resp.data) && resp.data.length > 0) {
        setResults(resp.data);
        setActiveChannelBanner({
          nickname: creator.nickname,
          avatar: creator.avatar,
          followers: creator.followers,
          douyin_id: creator.douyin_id,
          sec_uid: creator.sec_uid,
        });
        setSearchMode("video");
        setSelectedIds(new Set());
      } else {
        alert(`Không tìm thấy video khả dụng từ kênh "${creator.nickname}". Vui lòng thử xem trực tiếp trên Douyin.`);
      }
    } catch (err) {
      console.error("Crawl creator videos error:", err);
      alert(`Lỗi khi cào video từ kênh "${creator.nickname}": ${err.message || err}`);
    } finally {
      setLoadingCreatorId(null);
    }
  }

  async function handleCopyProfileLink(creator) {
    const link = creator.url || `https://www.douyin.com/user/${creator.sec_uid}`;
    try {
      await navigator.clipboard.writeText(link);
      setCopiedId(creator.sec_uid);
      setTimeout(() => setCopiedId(null), 2500);
    } catch {
      alert(`Link kênh: ${link}`);
    }
  }

  // Toggle selection
  function toggleSelect(id) {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function handleSelectAll() {
    if (selectedIds.size === results.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(results.map((r) => r.id)));
    }
  }

  // Copy link
  async function handleCopyLink(item) {
    const link = item.video_url || item.share_url;
    if (!link) return;
    try {
      await navigator.clipboard.writeText(link);
      setCopiedId(item.id);
      setTimeout(() => setCopiedId(null), 2500);
    } catch {
      // Fallback
      alert(`Link: ${link}`);
    }
  }

  // Navigate to Translate single video
  function handleTranslateSingle(item) {
    const link = item.video_url || item.share_url;
    if (!link) return;
    navigate("/translate-video", {
      state: { addUrls: [link] },
    });
  }

  // Navigate to Translate all selected videos
  function handleTranslateSelected() {
    const selectedVideos = results.filter((r) => selectedIds.has(r.id));
    const urls = selectedVideos
      .map((r) => r.video_url || r.share_url)
      .filter(Boolean);

    if (urls.length === 0) {
      alert("Vui lòng chọn ít nhất một video để dịch.");
      return;
    }

    sessionStorage.setItem("pending_translate_urls", JSON.stringify(urls));
    navigate("/translate-video", {
      state: { addUrls: urls },
    });
  }

  // Unique tags from saved channels
  const allSavedTags = Array.from(
    new Set(
      savedChannels.flatMap((c) =>
        Array.isArray(c.custom_tags) ? c.custom_tags : []
      )
    )
  ).filter(Boolean);

  // Filtered saved channels based on search keyword and tag
  const displayedSavedChannels = savedChannels.filter((c) => {
    if (savedTagFilter !== "all") {
      if (!Array.isArray(c.custom_tags) || !c.custom_tags.includes(savedTagFilter)) {
        return false;
      }
    }
    if (savedSearchKeyword.trim()) {
      const q = savedSearchKeyword.trim().toLowerCase();
      const matchNick = (c.nickname || "").toLowerCase().includes(q);
      const matchId = (c.douyin_id || "").toLowerCase().includes(q);
      const matchSig = ((c.signature_vi || "") + " " + (c.signature || "")).toLowerCase().includes(q);
      const matchNote = (c.note || "").toLowerCase().includes(q);
      const matchTags = Array.isArray(c.custom_tags) && c.custom_tags.some((t) => t.toLowerCase().includes(q));
      if (!matchNick && !matchId && !matchSig && !matchNote && !matchTags) {
        return false;
      }
    }
    return true;
  });

  return (
    <div className="crawler-page">
      {/* Header */}
      <header className="crawler-header">
        <div className="crawler-header-left">
          <div className="crawler-title-row">
            <span className="crawler-icon-badge">
              <Flame size={22} className="text-orange" />
            </span>
            <h1 className="crawler-title">Tìm kiếm & Crawl Video Trending Trung Quốc</h1>
          </div>
          <p className="crawler-subtitle">
            Cào video thịnh hành từ <strong>Douyin</strong> (TikTok Trung Quốc), <strong>Bilibili</strong>, <strong>Kuaishou</strong>.
            Tự động dịch từ khóa sang tiếng Trung, dịch tiêu đề sang tiếng Việt, và chuyển thẳng sang Dịch hàng loạt một chạm.
          </p>
        </div>
      </header>

      {/* Main Filter Section */}
      <div className="crawler-filter-card">
        {/* Mode Switcher Tabs */}
        <div className="crawler-search-mode-tabs">
          <button
            type="button"
            className={`mode-tab-btn ${searchMode === "video" ? "active" : ""}`}
            onClick={() => {
              setSearchMode("video");
              if (errorMsg) setErrorMsg("");
            }}
          >
            <Video size={16} />
            <span>Tìm Video</span>
          </button>
          <button
            type="button"
            className={`mode-tab-btn ${searchMode === "creator" ? "active" : ""}`}
            onClick={() => {
              setSearchMode("creator");
              if (errorMsg) setErrorMsg("");
            }}
          >
            <UserCheck size={16} />
            <span>Tìm Kênh / Tác giả</span>
          </button>
          <button
            type="button"
            className={`mode-tab-btn ${searchMode === "saved" ? "active" : ""}`}
            onClick={() => {
              setSearchMode("saved");
              if (errorMsg) setErrorMsg("");
              loadSavedData();
            }}
          >
            <Bookmark size={16} />
            <span>Kênh Đã Lưu</span>
            {savedChannels.length > 0 && (
              <span className="mode-tab-badge">{savedChannels.length}</span>
            )}
          </button>
        </div>

        {/* Search input bar */}
        <div className="crawler-search-bar">
          <div className="crawler-input-wrapper">
            <Search size={18} className="crawler-input-icon" />
            <input
              type="text"
              className="crawler-text-input"
              placeholder={
                searchMode === "saved"
                  ? "Tìm kiếm trong kênh đã lưu theo tên, ID, ghi chú, nhãn..."
                  : searchMode === "creator"
                  ? "Nhập từ khóa chủ đề hoặc tên kênh cần tìm... Ví dụ: cơ khí, thợ hàn, sáng chế, mẹo vặt"
                  : "Nhập từ khóa (Tiếng Việt hoặc Tiếng Trung)... Ví dụ: cơ khí, thợ hàn, phát minh, mẹo vặt"
              }
              value={searchMode === "saved" ? savedSearchKeyword : keyword}
              onChange={(e) => {
                if (searchMode === "saved") {
                  setSavedSearchKeyword(e.target.value);
                } else {
                  setKeyword(e.target.value);
                }
                if (errorMsg) setErrorMsg("");
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  if (searchMode !== "saved") {
                    handleTriggerSearch();
                  }
                }
              }}
            />
            {(searchMode === "saved" ? savedSearchKeyword : keyword) && (
              <button
                type="button"
                className="crawler-clear-btn"
                onClick={() => {
                  if (searchMode === "saved") {
                    setSavedSearchKeyword("");
                  } else {
                    setKeyword("");
                  }
                  if (errorMsg) setErrorMsg("");
                }}
                title="Xóa từ khóa"
              >
                <X size={16} />
              </button>
            )}
          </div>

          {searchMode === "saved" ? (
            <button
              type="button"
              className="crawler-submit-btn btn-refresh-saved"
              onClick={loadSavedData}
              disabled={loadingSaved}
              title="Tải lại danh sách kênh từ MongoDB"
            >
              {loadingSaved ? (
                <>
                  <Loader2 size={18} className="spin-icon" />
                  <span>Đang tải...</span>
                </>
              ) : (
                <>
                  <Bookmark size={18} />
                  <span>Làm mới ({savedChannels.length})</span>
                </>
              )}
            </button>
          ) : (
            <button
              type="button"
              className="crawler-submit-btn"
              onClick={() => handleTriggerSearch()}
              disabled={loading}
            >
              {loading ? (
                <>
                  <Loader2 size={18} className="spin-icon" />
                  <span>{searchMode === "creator" ? "Đang tìm kiếm kênh..." : "Đang cào dữ liệu..."}</span>
                </>
              ) : (
                <>
                  <Sparkles size={18} />
                  <span>{searchMode === "creator" ? "Tìm kiếm Kênh Douyin" : "Bắt đầu Crawl video"}</span>
                </>
              )}
            </button>
          )}
        </div>

        {/* Quick Tag Pills */}
        {searchMode === "saved" ? (
          allSavedTags.length > 0 && (
            <div className="crawler-quick-tags">
              <span className="quick-tags-label">Nhãn đã lưu:</span>
              <button
                type="button"
                className={`quick-tag-chip ${savedTagFilter === "all" ? "active" : ""}`}
                onClick={() => setSavedTagFilter("all")}
              >
                #Tất cả ({savedChannels.length})
              </button>
              {allSavedTags.map((tag) => (
                <button
                  key={tag}
                  type="button"
                  className={`quick-tag-chip ${savedTagFilter === tag ? "active" : ""}`}
                  onClick={() => setSavedTagFilter(savedTagFilter === tag ? "all" : tag)}
                >
                  #{tag} ({savedChannels.filter((c) => Array.isArray(c.custom_tags) && c.custom_tags.includes(tag)).length})
                </button>
              ))}
            </div>
          )
        ) : (
          <div className="crawler-quick-tags">
            <span className="quick-tags-label">Gợi ý chủ đề:</span>
          {POPULAR_TAGS.map((tag) => (
            <button
              key={tag.query}
              type="button"
              className={`quick-tag-chip ${keyword === tag.query ? "active" : ""}`}
              onClick={() => {
                setKeyword(tag.query);
                handleTriggerSearch(tag.query);
              }}
            >
              #{tag.label}
            </button>
          ))}
          {trendingTopics.length > 0 &&
            trendingTopics.slice(0, 4).map((t, idx) => (
              <button
                key={idx}
                type="button"
                className="quick-tag-chip trend-chip"
                title={`Hot Douyin: ${t.word}`}
                onClick={() => {
                  setKeyword(t.word);
                  handleTriggerSearch(t.word);
                }}
              >
                🔥 {t.word_vi || t.word}
              </button>
            ))}
          </div>
        )}

        {/* Filter Controls Row */}
        {searchMode === "video" && (
          <div className="crawler-controls-grid">
            {/* Platform */}
            <div className="crawler-control-group">
              <label className="crawler-label">
                <Tv size={14} /> Nền tảng
              </label>
              <div className="crawler-radio-group">
                <button
                  type="button"
                  className={`platform-btn ${platform === "douyin" ? "active" : ""}`}
                  onClick={() => setPlatform("douyin")}
                >
                  <span className="platform-dot douyin-dot"></span>
                  Douyin (Mặc định)
                </button>
                <button
                  type="button"
                  className={`platform-btn ${platform === "bilibili" ? "active" : ""}`}
                  onClick={() => setPlatform("bilibili")}
                >
                  <span className="platform-dot bilibili-dot"></span>
                  Bilibili
                </button>
                <button
                  type="button"
                  className={`platform-btn ${platform === "kuaishou" ? "active" : ""}`}
                  onClick={() => setPlatform("kuaishou")}
                >
                  <span className="platform-dot kuaishou-dot"></span>
                  Kuaishou
                </button>
              </div>
            </div>

            {/* Duration Filter */}
            <div className="crawler-control-group">
              <label className="crawler-label">
                <Clock size={14} /> Thời lượng video
              </label>
              <select
                className="crawler-select"
                value={durationFilter}
                onChange={(e) => setDurationFilter(e.target.value)}
              >
                <option value="all">Tất cả thời lượng</option>
                <option value="15_30">Video ngắn: 15s - 30s (Ưu tiên)</option>
                <option value="under_60">Dưới 60s</option>
                <option value="1_3m">1 - 3 phút</option>
                <option value="over_3m">Trên 3 phút</option>
              </select>
            </div>

            {/* Audio Content Filter */}
            <div className="crawler-control-group">
              <label className="crawler-label">
                <Volume2 size={14} /> Loại âm thanh
              </label>
              <div className="crawler-radio-group">
                <button
                  type="button"
                  className={`platform-btn ${audioType === "all" ? "active" : ""}`}
                  onClick={() => setAudioType("all")}
                >
                  Tất cả
                </button>
                <button
                  type="button"
                  className={`platform-btn ${audioType === "voice" ? "active" : ""}`}
                  onClick={() => setAudioType("voice")}
                >
                  <Mic size={13} /> Có lời
                </button>
                <button
                  type="button"
                  className={`platform-btn ${audioType === "no_voice" ? "active" : ""}`}
                  onClick={() => setAudioType("no_voice")}
                >
                  🤫 ASMR
                </button>
              </div>
            </div>

            {/* Time Range */}
            <div className="crawler-control-group">
              <label className="crawler-label">
                <Clock size={14} /> Thời gian
              </label>
              <select
                className="crawler-select"
                value={timeRange}
                onChange={(e) => setTimeRange(e.target.value)}
              >
                <option value="1_month">1 tháng gần nhất (Mặc định)</option>
                <option value="1_week">1 tuần gần nhất</option>
                <option value="3_months">3 tháng gần nhất</option>
                <option value="all">Tất cả thời gian</option>
              </select>
            </div>

            {/* Sort By */}
            <div className="crawler-control-group">
              <label className="crawler-label">
                <ArrowUpDown size={14} /> Sắp xếp theo
              </label>
              <select
                className="crawler-select"
                value={sortType}
                onChange={(e) => setSortType(e.target.value)}
              >
                <option value="views">Lượt xem nhiều nhất (Most Views)</option>
                <option value="likes">Lượt thích nhiều nhất (Most Likes)</option>
                <option value="engagement">Tương tác cao nhất (Engagement)</option>
                <option value="latest">Mới nhất (Latest)</option>
              </select>
            </div>

            {/* Limit */}
            <div className="crawler-control-group">
              <label className="crawler-label">
                <Hash size={14} /> Số lượng video
              </label>
              <select
                className="crawler-select"
                value={limit}
                onChange={(e) => setLimit(Number(e.target.value))}
              >
                <option value={10}>10 video</option>
                <option value={20}>20 video</option>
                <option value={50}>50 video</option>
              </select>
            </div>
          </div>
        )}

        {/* Creator Filters Row */}
        {searchMode === "creator" && (
          <div className="crawler-controls-grid creator-controls-grid">
            {/* Platform */}
            <div className="crawler-control-group">
              <label className="crawler-label">
                <Tv size={14} /> Nền tảng
              </label>
              <div className="crawler-radio-group">
                <button type="button" className="platform-btn active">
                  <span className="platform-dot douyin-dot"></span>
                  Douyin (Mặc định)
                </button>
              </div>
            </div>

            {/* Creator Sort By */}
            <div className="crawler-control-group">
              <label className="crawler-label">
                <ArrowUpDown size={14} /> Sắp xếp kênh theo
              </label>
              <select
                className="crawler-select"
                value={userSortType}
                onChange={(e) => setUserSortType(e.target.value)}
              >
                <option value="fans">Nhiều người theo dõi nhất (Fans / Followers)</option>
                <option value="likes">Tổng tương tác cao nhất (Total Likes)</option>
                <option value="default">Mặc định (Độ liên quan / Relevance)</option>
              </select>
            </div>

            {/* Creator Limit */}
            <div className="crawler-control-group">
              <label className="crawler-label">
                <Hash size={14} /> Số lượng kênh
              </label>
              <select
                className="crawler-select"
                value={userLimit}
                onChange={(e) => setUserLimit(Number(e.target.value))}
              >
                <option value={10}>10 kênh</option>
                <option value={20}>20 kênh</option>
                <option value={50}>50 kênh</option>
              </select>
            </div>
          </div>
        )}
      </div>

      {/* Error message */}
      {errorMsg && (
        <div className="crawler-alert-error">
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Results Section */}
      <div className="crawler-results-container">
        {/* ================= CHẾ ĐỘ TÌM KÊNH / TÁC GIẢ ================= */}
        {searchMode === "creator" && (
          <>
            {userResults.length > 0 && (
              <>
                <div className="crawler-results-header">
                  <div className="crawler-results-summary">
                    <h2 className="results-count-title">
                      Danh sách kênh tìm được ({userResults.length} kênh)
                    </h2>
                    {keywordZh && (
                      <span className="results-zh-badge">
                        Từ khóa tiếng Trung: <strong>{keywordZh}</strong>
                      </span>
                    )}
                  </div>
                </div>

                {/* Phân loại kênh nhanh */}
                <div className="creator-filter-container">
                  <div className="creator-category-filter-chips">
                    <button
                      type="button"
                      className={`creator-filter-chip ${creatorCategoryFilter === "all" ? "active" : ""}`}
                      onClick={() => setCreatorCategoryFilter("all")}
                    >
                      Tất cả kênh ({userResults.length})
                    </button>
                    {userResults.some((u) => u.category === "diy") && (
                      <button
                        type="button"
                        className={`creator-filter-chip ${creatorCategoryFilter === "diy" ? "active" : ""}`}
                        onClick={() => setCreatorCategoryFilter("diy")}
                      >
                        🛠️ Kênh Tự chế DIY ({userResults.filter((u) => u.category === "diy").length})
                      </button>
                    )}
                    {userResults.some((u) => u.category === "welding_mechanic") && (
                      <button
                        type="button"
                        className={`creator-filter-chip ${creatorCategoryFilter === "welding_mechanic" ? "active" : ""}`}
                        onClick={() => setCreatorCategoryFilter("welding_mechanic")}
                      >
                        ⚡ Kênh Hàn & Cơ khí ({userResults.filter((u) => u.category === "welding_mechanic").length})
                      </button>
                    )}
                    {userResults.some((u) => u.category === "tools") && (
                      <button
                        type="button"
                        className={`creator-filter-chip ${creatorCategoryFilter === "tools" ? "active" : ""}`}
                        onClick={() => setCreatorCategoryFilter("tools")}
                      >
                        🔧 Kênh Mẹo công cụ ({userResults.filter((u) => u.category === "tools").length})
                      </button>
                    )}
                    {userResults.some((u) => u.category === "craftsman") && (
                      <button
                        type="button"
                        className={`creator-filter-chip ${creatorCategoryFilter === "craftsman" ? "active" : ""}`}
                        onClick={() => setCreatorCategoryFilter("craftsman")}
                      >
                        🎨 Thủ công ({userResults.filter((u) => u.category === "craftsman").length})
                      </button>
                    )}
                  </div>
                </div>
              </>
            )}

            {/* Loading */}
            {loading && (
              <div className="crawler-loading-placeholder">
                <Loader2 size={36} className="spin-icon" />
                <p>Đang tìm kiếm kênh Douyin và dịch tiểu sử tác giả sang tiếng Việt...</p>
              </div>
            )}

            {/* Empty state */}
            {!loading && userResults.length === 0 && !errorMsg && (
              <div className="crawler-empty-state">
                <Users size={48} className="empty-icon" />
                <h3>Chưa có kênh nào được tìm kiếm</h3>
                <p>Nhập từ khóa chủ đề (ví dụ: &quot;cơ khí&quot;, &quot;thợ hàn&quot;, &quot;phát minh&quot;) và bấm &quot;Tìm kiếm Kênh Douyin&quot;.</p>
              </div>
            )}

            {/* Creator Cards Grid */}
            {!loading && userResults.length > 0 && (
              <div className="crawler-creators-grid">
                {(creatorCategoryFilter === "all"
                  ? userResults
                  : userResults.filter((u) => u.category === creatorCategoryFilter)
                ).map((creator) => (
                  <div key={creator.sec_uid} className="crawler-creator-card">
                    {/* Header: Avatar, Nickname & Platform */}
                    <div className="creator-card-header">
                      <div className="creator-avatar-wrapper">
                        {creator.avatar ? (
                          <img
                            src={creator.avatar}
                            alt={creator.nickname}
                            className="creator-avatar-img"
                            referrerPolicy="no-referrer"
                            onError={(e) => {
                              e.target.style.display = "none";
                            }}
                          />
                        ) : (
                          <div className="creator-avatar-fallback">
                            <Users size={32} />
                          </div>
                        )}
                        <span className="creator-platform-tag">Douyin</span>
                      </div>

                      <div className="creator-card-info">
                        <div className="creator-name-row">
                          <h3 className="creator-card-name" title={creator.nickname}>
                            {creator.nickname}
                          </h3>
                          {creator.category_label && (
                            <span
                              className={`creator-cat-badge ${creator.category || "diy"}`}
                              title={creator.category_label}
                            >
                              {creator.category === "diy" && "🛠️ "}
                              {creator.category === "welding_mechanic" && "⚡ "}
                              {creator.category === "tools" && "🔧 "}
                              {creator.category === "craftsman" && "🎨 "}
                              {creator.category_label}
                            </span>
                          )}
                        </div>
                        <span className="creator-id-badge" title={`Douyin ID: ${creator.douyin_id}`}>
                          ID: {creator.douyin_id || "Chưa đặt"}
                        </span>
                      </div>
                    </div>

                    {/* Bio / Signature */}
                    <div className="creator-bio-box">
                      <p
                        className="creator-bio-text"
                        title={creator.signature ? `Gốc tiếng Trung: ${creator.signature}` : ""}
                      >
                        {creator.signature_vi || creator.signature || "Chưa có tiểu sử giới thiệu."}
                      </p>
                    </div>

                    {/* Stats Box */}
                    <div className="creator-stats-grid">
                      <div className="creator-stat-item">
                        <span className="stat-label">
                          <Users size={12} /> Người theo dõi
                        </span>
                        <strong className="stat-value">{formatNumber(creator.followers)}</strong>
                      </div>
                      <div className="creator-stat-item">
                        <span className="stat-label">
                          <Heart size={12} /> Lượt thích
                        </span>
                        <strong className="stat-value">{formatNumber(creator.total_likes)}</strong>
                      </div>
                      <div className="creator-stat-item">
                        <span className="stat-label">
                          <Film size={12} /> Video đã đăng
                        </span>
                        <strong className="stat-value">{formatNumber(creator.video_count)}</strong>
                      </div>
                    </div>

                    {/* Action Buttons */}
                    <div className="creator-actions-row">
                      <a
                        href={creator.url}
                        target="_blank"
                        rel="noreferrer"
                        className="creator-btn btn-open-profile"
                        title="Xem trang cá nhân trực tiếp trên Douyin"
                      >
                        <ExternalLink size={13} />
                        <span>Xem kênh</span>
                      </a>

                      <button
                        type="button"
                        className="creator-btn btn-crawl-channel"
                        onClick={() => handleCrawlCreatorVideos(creator)}
                        disabled={loadingCreatorId === creator.sec_uid}
                        title="Lấy danh sách video của kênh này để dịch"
                      >
                        {loadingCreatorId === creator.sec_uid ? (
                          <>
                            <Loader2 size={13} className="spin-icon" />
                            <span>Đang cào...</span>
                          </>
                        ) : (
                          <>
                            <Download size={13} />
                            <span>Cào video từ kênh</span>
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        className={`creator-btn btn-save-channel ${savedSecUids.has(creator.sec_uid) ? "saved" : ""}`}
                        onClick={() => handleToggleSaveChannel(creator)}
                        disabled={savingChannelId === creator.sec_uid}
                        title={savedSecUids.has(creator.sec_uid) ? "Bỏ lưu khỏi danh sách yêu thích" : "Lưu kênh vào MongoDB"}
                      >
                        {savingChannelId === creator.sec_uid ? (
                          <Loader2 size={13} className="spin-icon" />
                        ) : savedSecUids.has(creator.sec_uid) ? (
                          <>
                            <BookmarkCheck size={13} className="text-amber" />
                            <span>Đã lưu</span>
                          </>
                        ) : (
                          <>
                            <Bookmark size={13} />
                            <span>Lưu kênh</span>
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        className="creator-btn btn-copy-profile"
                        onClick={() => handleCopyProfileLink(creator)}
                        title="Sao chép liên kết kênh"
                      >
                        {copiedId === creator.sec_uid ? (
                          <>
                            <Check size={13} className="text-green" />
                            <span>Đã chép</span>
                          </>
                        ) : (
                          <>
                            <Copy size={13} />
                            <span>Sao chép</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </>
        )}

        {/* ================= CHẾ ĐỘ KÊNH ĐÃ LƯU (MONGODB) ================= */}
        {searchMode === "saved" && (
          <>
            <div className="crawler-results-header">
              <div className="crawler-results-summary">
                <h2 className="results-count-title">
                  Kênh yêu thích đã lưu ({displayedSavedChannels.length} / {savedChannels.length} kênh)
                </h2>
                <span className="results-zh-badge saved-db-badge">
                  <Bookmark size={13} className="text-amber" /> Đã lưu vĩnh viễn trong MongoDB
                </span>
              </div>
            </div>

            {/* Loading */}
            {loadingSaved && (
              <div className="crawler-loading-placeholder">
                <Loader2 size={36} className="spin-icon" />
                <p>Đang tải danh sách kênh đã lưu từ cơ sở dữ liệu MongoDB...</p>
              </div>
            )}

            {/* Empty state: Không có kênh nào được lưu */}
            {!loadingSaved && savedChannels.length === 0 && (
              <div className="crawler-empty-state">
                <Bookmark size={48} className="empty-icon text-amber" />
                <h3>Chưa có kênh nào được lưu vào danh sách yêu thích</h3>
                <p>
                  Hãy chuyển sang tab <strong>&quot;Tìm Kênh / Tác giả&quot;</strong>, tìm kiếm kênh ưng ý và nhấn nút <strong>&quot;Lưu kênh&quot;</strong> để lưu lại tại đây!
                </p>
              </div>
            )}

            {/* Empty state: Có kênh lưu nhưng lọc không ra kết quả */}
            {!loadingSaved && savedChannels.length > 0 && displayedSavedChannels.length === 0 && (
              <div className="crawler-empty-state">
                <Search size={48} className="empty-icon" />
                <h3>Không tìm thấy kênh phù hợp</h3>
                <p>Không có kênh nào khớp với từ khóa hoặc nhãn đang chọn. Vui lòng thử từ khóa khác.</p>
              </div>
            )}

            {/* Saved Creators Grid */}
            {!loadingSaved && displayedSavedChannels.length > 0 && (
              <div className="crawler-creators-grid">
                {displayedSavedChannels.map((creator) => (
                  <div key={creator.sec_uid} className="crawler-creator-card saved-card">
                    {/* Header: Avatar, Nickname & Platform */}
                    <div className="creator-card-header">
                      <div className="creator-avatar-wrapper">
                        {creator.avatar ? (
                          <img
                            src={creator.avatar}
                            alt={creator.nickname}
                            className="creator-avatar-img"
                            referrerPolicy="no-referrer"
                            onError={(e) => {
                              e.target.style.display = "none";
                            }}
                          />
                        ) : (
                          <div className="creator-avatar-fallback">
                            <Users size={32} />
                          </div>
                        )}
                        <span className="creator-platform-tag">Douyin</span>
                      </div>

                      <div className="creator-card-info">
                        <div className="creator-name-row">
                          <h3 className="creator-card-name" title={creator.nickname}>
                            {creator.nickname}
                          </h3>
                          {creator.category_label && (
                            <span
                              className={`creator-cat-badge ${creator.category || "diy"}`}
                              title={creator.category_label}
                            >
                              {creator.category === "diy" && "🛠️ "}
                              {creator.category === "welding_mechanic" && "⚡ "}
                              {creator.category === "tools" && "🔧 "}
                              {creator.category === "craftsman" && "🎨 "}
                              {creator.category_label}
                            </span>
                          )}
                        </div>
                        <span className="creator-id-badge" title={`Douyin ID: ${creator.douyin_id || creator.uid}`}>
                          ID: {creator.douyin_id || creator.uid || "Chưa đặt"}
                        </span>
                      </div>
                    </div>

                    {/* Bio / Signature */}
                    <div className="creator-bio-box">
                      <p
                        className="creator-bio-text"
                        title={creator.signature ? `Gốc tiếng Trung: ${creator.signature}` : ""}
                      >
                        {creator.signature_vi || creator.signature || "Chưa có tiểu sử giới thiệu."}
                      </p>
                    </div>

                    {/* Stats Box */}
                    <div className="creator-stats-grid">
                      <div className="creator-stat-item">
                        <span className="stat-label">
                          <Users size={12} /> Người theo dõi
                        </span>
                        <strong className="stat-value">{formatNumber(creator.followers)}</strong>
                      </div>
                      <div className="creator-stat-item">
                        <span className="stat-label">
                          <Heart size={12} /> Lượt thích
                        </span>
                        <strong className="stat-value">{formatNumber(creator.total_likes)}</strong>
                      </div>
                      <div className="creator-stat-item">
                        <span className="stat-label">
                          <Film size={12} /> Video đã đăng
                        </span>
                        <strong className="stat-value">{formatNumber(creator.video_count)}</strong>
                      </div>
                    </div>

                    {/* Note & Custom Tags Section */}
                    <div className="saved-channel-meta-box">
                      <div className="saved-channel-note-row">
                        <div className="saved-channel-note-content">
                          <span className="saved-note-label">📝 Ghi chú:</span>
                          <span className="saved-note-text">
                            {creator.note || "Chưa có ghi chú (Bấm icon sửa bên phải để thêm...)"}
                          </span>
                        </div>
                        <button
                          type="button"
                          className="saved-edit-btn"
                          onClick={() => handleOpenEditMeta(creator)}
                          title="Chỉnh sửa ghi chú và nhãn"
                        >
                          <Edit3 size={13} />
                        </button>
                      </div>
                      {Array.isArray(creator.custom_tags) && creator.custom_tags.length > 0 && (
                        <div className="saved-tags-row">
                          {creator.custom_tags.map((t, idx) => (
                            <span key={idx} className="saved-tag-pill">
                              #{t}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Action Buttons */}
                    <div className="creator-actions-row">
                      <a
                        href={creator.url}
                        target="_blank"
                        rel="noreferrer"
                        className="creator-btn btn-open-profile"
                        title="Xem trang cá nhân trực tiếp trên Douyin"
                      >
                        <ExternalLink size={13} />
                        <span>Xem kênh</span>
                      </a>

                      <button
                        type="button"
                        className="creator-btn btn-crawl-channel"
                        onClick={() => handleCrawlCreatorVideos(creator)}
                        disabled={loadingCreatorId === creator.sec_uid}
                        title="Lấy danh sách video của kênh này để dịch"
                      >
                        {loadingCreatorId === creator.sec_uid ? (
                          <>
                            <Loader2 size={13} className="spin-icon" />
                            <span>Đang cào...</span>
                          </>
                        ) : (
                          <>
                            <Download size={13} />
                            <span>Cào video</span>
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        className="creator-btn btn-edit-meta"
                        onClick={() => handleOpenEditMeta(creator)}
                        title="Sửa ghi chú & nhãn"
                      >
                        <Edit3 size={13} />
                        <span>Ghi chú</span>
                      </button>

                      <button
                        type="button"
                        className="creator-btn btn-delete-saved"
                        onClick={() => handleDeleteSavedChannel(creator.sec_uid, creator.nickname)}
                        disabled={savingChannelId === creator.sec_uid}
                        title="Bỏ lưu khỏi MongoDB"
                      >
                        {savingChannelId === creator.sec_uid ? (
                          <Loader2 size={13} className="spin-icon" />
                        ) : (
                          <Trash2 size={13} />
                        )}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </>
        )}

        {/* ================= CHẾ ĐỘ TÌM VIDEO ================= */}
        {searchMode === "video" && (
          <>
            {/* Banner hiển thị khi đang lọc video theo kênh */}
            {activeChannelBanner && (
              <div className="active-channel-banner">
                <div className="channel-banner-info">
                  {activeChannelBanner.avatar && (
                    <img
                      src={activeChannelBanner.avatar}
                      alt={activeChannelBanner.nickname}
                      className="channel-banner-avatar"
                      referrerPolicy="no-referrer"
                    />
                  )}
                  <div>
                    <h4 className="channel-banner-title">
                      Đang hiển thị video từ kênh: <strong>{activeChannelBanner.nickname}</strong>
                    </h4>
                    <p className="channel-banner-sub">
                      Douyin ID: {activeChannelBanner.douyin_id || "N/A"} • {formatNumber(activeChannelBanner.followers)} người theo dõi
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  className="channel-banner-clear-btn"
                  onClick={() => setActiveChannelBanner(null)}
                  title="Thoát khỏi chế độ lọc theo kênh này"
                >
                  <X size={15} /> Đóng bộ lọc kênh
                </button>
              </div>
            )}

            {/* Bulk Action Bar - Chỉ hiển thị khi có kết quả */}
            {results.length > 0 && (
              <div className="crawler-results-header">
                <div className="crawler-results-summary">
                  <h2 className="results-count-title">
                    Kết quả tìm kiếm ({results.length} video)
                  </h2>
                  {keywordZh && (
                    <span className="results-zh-badge">
                      Từ khóa tiếng Trung: <strong>{keywordZh}</strong>
                    </span>
                  )}
                </div>

                <div className="crawler-bulk-actions">
                  <button
                    type="button"
                    className="bulk-select-all-btn"
                    onClick={handleSelectAll}
                    disabled={results.length === 0}
                  >
                    {selectedIds.size === results.length && results.length > 0 ? (
                      <>
                        <CheckSquare size={16} /> Bỏ chọn tất cả
                      </>
                    ) : (
                      <>
                        <Square size={16} /> Chọn tất cả ({results.length})
                      </>
                    )}
                  </button>

                  {selectedIds.size > 0 && (
                    <button
                      type="button"
                      className="bulk-translate-btn"
                      onClick={handleTranslateSelected}
                    >
                      <Layers size={16} />
                      <span>Đẩy {selectedIds.size} video sang Dịch hàng loạt</span>
                      <ArrowRight size={16} />
                    </button>
                  )}
                </div>
              </div>
            )}

            {/* Loading skeleton or empty state */}
            {loading && (
              <div className="crawler-loading-placeholder">
                <Loader2 size={36} className="spin-icon" />
                <p>Đang tìm kiếm và dịch tiêu đề video từ các nền tảng Trung Quốc...</p>
              </div>
            )}

            {!loading && results.length === 0 && !errorMsg && (
              <div className="crawler-empty-state">
                <Search size={48} className="empty-icon" />
                <h3>Chưa có kết quả video nào</h3>
                <p>Nhập từ khóa hoặc chọn chủ đề gợi ý, sau đó bấm &quot;Bắt đầu Crawl video&quot; để tìm kiếm.</p>
              </div>
            )}

            {/* Video Cards Grid */}
            {!loading && results.length > 0 && (
              <div className="crawler-cards-grid">
                {results.map((item) => {
                  const isSelected = selectedIds.has(item.id);
                  return (
                    <div
                      key={item.id}
                      className={`crawler-video-card ${isSelected ? "selected" : ""}`}
                    >
                      {/* Thumbnail container */}
                      <div className="card-thumb-wrapper">
                        {item.cover_url ? (
                          <img
                            src={item.cover_url}
                            alt={item.title_vi || item.title}
                            className="card-thumb-img"
                            loading="lazy"
                            onError={(e) => {
                              e.target.style.display = "none";
                            }}
                          />
                        ) : (
                          <div className="card-thumb-fallback">
                            <Tv size={32} />
                          </div>
                        )}

                        {/* Platform Badge */}
                        <span className={`card-platform-badge ${item.platform}`}>
                          {item.platform === "douyin" && "Douyin"}
                          {item.platform === "bilibili" && "Bilibili"}
                          {item.platform === "kuaishou" && "Kuaishou"}
                        </span>

                        {/* Duration Badge */}
                        {item.duration && (
                          <span className="card-duration-badge">{item.duration}</span>
                        )}

                        {/* Audio Badge */}
                        {item.audio_type && (
                          <span className={`card-audio-badge ${item.audio_type}`}>
                            {item.audio_type === "voice" ? "🎙️ Có lời" : "🤫 ASMR"}
                          </span>
                        )}

                        {/* Checkbox overlay */}
                        <label
                          className="card-checkbox-label"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() => toggleSelect(item.id)}
                            className="card-checkbox"
                          />
                        </label>

                        {/* Quick Play button on hover */}
                        <button
                          type="button"
                          className="card-play-overlay-btn"
                          onClick={() => setPreviewVideo(item)}
                          title="Xem thử video"
                        >
                          <Play size={24} fill="#fff" />
                        </button>
                      </div>

                      {/* Card Content */}
                      <div className="card-content">
                        {/* Vietnamese Title */}
                        <h3 className="card-title-vi" title={item.title_vi}>
                          {item.title_vi || item.title}
                        </h3>

                        {/* Original Title */}
                        <p className="card-title-orig" title={item.title}>
                          {item.title}
                        </p>

                        {/* Author & Date */}
                        <div className="card-meta-row">
                          <span className="card-author" title={item.author}>
                            {item.author}
                          </span>
                          {item.create_time > 0 && (
                            <span className="card-date">
                              {formatDate(item.create_time)}
                            </span>
                          )}
                        </div>

                        {/* Interaction Stats */}
                        <div className="card-stats-row">
                          <span className="stat-item" title="Lượt xem">
                            <Eye size={13} /> {formatNumber(item.views)}
                          </span>
                          <span className="stat-item" title="Lượt thích">
                            <Heart size={13} /> {formatNumber(item.likes)}
                          </span>
                          <span className="stat-item" title="Bình luận">
                            <MessageCircle size={13} /> {formatNumber(item.comments)}
                          </span>
                          <span className="stat-item" title="Chia sẻ / Lưu">
                            <Share2 size={13} /> {formatNumber(item.shares)}
                          </span>
                        </div>

                        {/* Action Buttons Row */}
                        <div className="card-actions-row">
                          <button
                            type="button"
                            className="card-btn btn-preview"
                            onClick={() => setPreviewVideo(item)}
                            title="Xem thử video"
                          >
                            <Play size={14} /> Xem thử
                          </button>

                          <button
                            type="button"
                            className="card-btn btn-copy"
                            onClick={() => handleCopyLink(item)}
                            title="Sao chép link video"
                          >
                            {copiedId === item.id ? (
                              <>
                                <Check size={14} className="text-green" /> Đã chép
                              </>
                            ) : (
                              <>
                                <Copy size={14} /> Sao chép
                              </>
                            )}
                          </button>

                          <a
                            href={item.video_url || item.share_url}
                            target="_blank"
                            rel="noreferrer"
                            className="card-btn btn-source"
                            title="Mở link nguồn trên trình duyệt"
                          >
                            <ExternalLink size={14} />
                          </a>

                          <button
                            type="button"
                            className="card-btn btn-translate-now"
                            onClick={() => handleTranslateSingle(item)}
                            title="Chuyển sang Dịch ngay"
                          >
                            <Layers size={14} /> Dịch ngay
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </>
        )}
      </div>

      {/* Video Preview Modal */}
      {previewVideo && (
        <div
          className="crawler-preview-modal-overlay"
          onClick={() => setPreviewVideo(null)}
        >
          <div
            className="crawler-preview-modal-dialog"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-header">
              <div className="modal-header-titles">
                <span className={`modal-platform-badge ${previewVideo.platform}`}>
                  {previewVideo.platform?.toUpperCase()}
                </span>
                <h3 className="modal-title">
                  {previewVideo.title_vi || previewVideo.title}
                </h3>
              </div>
              <button
                type="button"
                className="modal-close-btn"
                onClick={() => setPreviewVideo(null)}
              >
                <X size={20} />
              </button>
            </div>

            <div className="modal-body">
              {/* Video Player or Embed */}
              <div className="modal-player-container">
                {previewVideo.platform === "bilibili" ? (
                  <iframe
                    src={`//player.bilibili.com/player.html?bvid=${previewVideo.id}&page=1&high_quality=1&danmaku=0`}
                    scrolling="no"
                    frameBorder="0"
                    allowFullScreen={true}
                    className="modal-iframe"
                    title={previewVideo.title}
                  ></iframe>
                ) : previewVideo.stream_url ? (
                  <div className="modal-video-box">
                    <video
                      controls
                      autoPlay
                      playsInline
                      src={previewVideo.stream_url}
                      poster={previewVideo.cover_url}
                      referrerPolicy="no-referrer"
                      className="modal-video-player"
                    >
                      Trình duyệt không hỗ trợ phát thẻ video HTML5.
                    </video>
                  </div>
                ) : (
                  <div className="modal-video-box">
                    {previewVideo.cover_url && (
                      <img
                        src={previewVideo.cover_url}
                        alt={previewVideo.title}
                        className="modal-poster"
                      />
                    )}
                    <div className="modal-open-direct">
                      <p>Video ngắn từ nền tảng {previewVideo.platform?.toUpperCase()}</p>
                      <a
                        href={previewVideo.video_url || previewVideo.share_url}
                        target="_blank"
                        rel="noreferrer"
                        className="modal-direct-link"
                      >
                        <ExternalLink size={16} /> Mở xem trực tiếp trên {previewVideo.platform}
                      </a>
                    </div>
                  </div>
                )}
              </div>

              {/* Video Details in modal */}
              <div className="modal-details-bar">
                <div className="modal-stats">
                  <span>
                    <Eye size={14} /> {formatNumber(previewVideo.views)} lượt xem
                  </span>
                  <span>
                    <Heart size={14} /> {formatNumber(previewVideo.likes)} thích
                  </span>
                  <span>
                    <MessageCircle size={14} /> {formatNumber(previewVideo.comments)} bình luận
                  </span>
                </div>

                <div className="modal-actions">
                  <a
                    href={previewVideo.video_url || previewVideo.share_url}
                    target="_blank"
                    rel="noreferrer"
                    className="modal-action-btn btn-source"
                    title="Mở link nguồn trên trình duyệt"
                  >
                    <ExternalLink size={15} /> Mở trên {previewVideo.platform === "douyin" ? "Douyin" : previewVideo.platform}
                  </a>

                  <button
                    type="button"
                    className="modal-action-btn btn-copy"
                    onClick={() => handleCopyLink(previewVideo)}
                  >
                    {copiedId === previewVideo.id ? (
                      <>
                        <Check size={16} className="text-green" /> Đã sao chép
                      </>
                    ) : (
                      <>
                        <Copy size={16} /> Sao chép link
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    className="modal-action-btn btn-translate-primary"
                    onClick={() => {
                      const item = previewVideo;
                      setPreviewVideo(null);
                      handleTranslateSingle(item);
                    }}
                  >
                    <Layers size={16} /> Chuyển sang Dịch ngay
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal chỉnh sửa Ghi chú & Nhãn kênh (MongoDB) */}
      {editingChannel && (
        <div className="saved-modal-overlay" onClick={() => setEditingChannel(null)}>
          <div className="saved-modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="saved-modal-header">
              <h3 className="saved-modal-title">
                Chỉnh sửa Ghi chú: <strong>{editingChannel.nickname}</strong>
              </h3>
              <button
                type="button"
                className="saved-modal-close"
                onClick={() => setEditingChannel(null)}
              >
                <X size={18} />
              </button>
            </div>

            <div className="saved-modal-body">
              <div className="saved-modal-field">
                <label className="saved-modal-label">Ghi chú về kênh:</label>
                <textarea
                  className="saved-modal-textarea"
                  rows={3}
                  placeholder="Ví dụ: Kênh thợ hàn làm máy khoan mini cực hay, video ngắn 20s không lời thoại..."
                  value={editNote}
                  onChange={(e) => setEditNote(e.target.value)}
                />
              </div>

              <div className="saved-modal-field">
                <label className="saved-modal-label">Nhãn tùy chỉnh (phân cách bởi dấu phẩy):</label>
                <input
                  type="text"
                  className="saved-modal-input"
                  placeholder="Ví dụ: Cơ khí, Thợ hàn, DIY, Máy chế"
                  value={editTags}
                  onChange={(e) => setEditTags(e.target.value)}
                />
              </div>
            </div>

            <div className="saved-modal-footer">
              <button
                type="button"
                className="saved-modal-btn btn-cancel"
                onClick={() => setEditingChannel(null)}
              >
                Hủy
              </button>
              <button
                type="button"
                className="saved-modal-btn btn-save"
                onClick={handleSaveMeta}
                disabled={savingMeta}
              >
                {savingMeta ? (
                  <>
                    <Loader2 size={14} className="spin-icon" /> Đang lưu...
                  </>
                ) : (
                  <>
                    <Save size={14} /> Lưu thay đổi
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
