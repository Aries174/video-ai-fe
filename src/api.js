// Tập trung tất cả lời gọi backend ở 1 nơi để dễ chỉnh.

export const API_URL =

    import.meta.env.VITE_API_URL?.replace(/\/$/, "") || "http://127.0.0.1:8000";



export const downloadUrl = (filename) =>

    `${API_URL}/download/${encodeURIComponent(filename)}`;



export async function fetchVoices(language) {

    const qs = language ? `?language=${encodeURIComponent(language)}` : "";

    const res = await fetch(`${API_URL}/voices${qs}`);

    if (!res.ok) throw new Error("fetchVoices failed");

    return res.json();

}



export async function previewVoice({ voice, rate = "+0%", text } = {}) {

    const fd = new FormData();

    fd.append("voice", voice);

    fd.append("rate", rate);

    if (text) fd.append("text", text);



    const res = await fetch(`${API_URL}/preview-voice`, {

        method: "POST",

        body: fd,

    });

    if (!res.ok) {

        let msg = "preview-voice failed";

        try {

            const data = await res.json();

            if (data?.detail) msg = data.detail;

        } catch {

            /* ignore */

        }

        throw new Error(msg);

    }

    return res.blob();

}



export async function uploadVideo({

    file,

    videoUrl,

    voice,

    rate = "+0%",

    language,

    sourceLanguage = "auto",

    source_language,

    aspectRatio,

    keepOriginalAudio,

    audioMode,

    originalVolume,

    zoomCrop,

    scaleMode = "blur",

    scale_mode,

    videoSpeed = 1.0,

    video_speed,

    subtitleConfig,

    subtitle_settings,

    video_settings,

    textBoxes,

    logo,

    music,

    bg_music,

    musicVolume = 0.25,

    removeWatermark,

    removeChinese,

    autoGenerateTitle,

    ai_title_enabled,

    burnSubtitles,

    previewWidth,

    previewHeight,

    mode = "default",

    bgCanvasMode = "original",

    bg_canvas_mode,

    flipHorizontal = false,

    flip_horizontal,

    colorGrading = false,

    color_grading,

    muteOriginalAudio = false,

    mute_original_audio,

    translationStyle = "default",

    translation_style,

    blurRegion,

    blur_region,

} = {}) {

    const fd = new FormData();

    if (videoUrl) {

        fd.append("videoUrl", videoUrl);

    } else if (file) {

        fd.append("file", file);

    }

    const actualScaleMode = scale_mode || scaleMode || "blur";

    const actualSpeed = video_speed || videoSpeed || 1.0;

    const actualBgCanvas = bg_canvas_mode || bgCanvasMode || "original";

    const actualFlipH = !!(flip_horizontal ?? flipHorizontal);

    const actualColorGrading = !!(color_grading ?? colorGrading);

    const actualMuteAudio = !!(mute_original_audio ?? muteOriginalAudio);

    const actualTransStyle = translation_style || translationStyle || (mode === "movie_review" ? "movie_review" : "default");

    const actualSourceLang = source_language || sourceLanguage || "auto";



    const effectiveKeepAudio = actualMuteAudio ? false : !!keepOriginalAudio;

    const effectiveAudioMode = actualMuteAudio ? "mute" : (audioMode || "all");



    const subSettings = subtitle_settings || subtitleConfig || {};
    const resolvedBlurRegion = blur_region || blurRegion || video_settings?.blur_region || video_settings?.blurRegion || null;

    const vidSettings = video_settings || {

        zoom_crop: zoomCrop,

        scale_mode: actualScaleMode,

        video_speed: actualSpeed,

        remove_chinese_watermark: removeWatermark,

        keep_original_audio: effectiveKeepAudio,

        original_audio_mode: effectiveAudioMode,

        original_volume: originalVolume,

        aspect_ratio: aspectRatio,

        mode,

        bg_canvas_mode: actualBgCanvas,

        flip_horizontal: actualFlipH,

        color_grading: actualColorGrading,

        mute_original_audio: actualMuteAudio,

        translation_style: actualTransStyle,

        source_language: actualSourceLang,

    };



    fd.append("voice", voice);

    fd.append("rate", rate);

    fd.append("language", language);

    fd.append("source_language", actualSourceLang);

    fd.append("sourceLanguage", actualSourceLang);

    fd.append("aspectRatio", aspectRatio || "9 / 16");

    fd.append("aspect_ratio", aspectRatio || "9 / 16");

    fd.append("keepOriginalAudio", String(effectiveKeepAudio));

    fd.append("keep_original_audio", String(effectiveKeepAudio));

    fd.append("audioMode", effectiveAudioMode);

    fd.append("original_audio_mode", effectiveAudioMode);

    fd.append("originalVolume", String(originalVolume));

    fd.append("original_volume", String(originalVolume));

    fd.append("zoomCrop", String(zoomCrop));

    fd.append("zoom_crop", String(zoomCrop));

    fd.append("scaleMode", actualScaleMode);

    fd.append("scale_mode", actualScaleMode);

    fd.append("videoSpeed", String(actualSpeed));

    fd.append("video_speed", String(actualSpeed));

    fd.append("subtitleConfig", JSON.stringify(subSettings));

    fd.append("subtitle_settings", JSON.stringify(subSettings));

    fd.append("video_settings", JSON.stringify(vidSettings));

    fd.append("textBoxes", JSON.stringify(textBoxes ?? []));

    fd.append("removeWatermark", String(!!removeWatermark || !!removeChinese));

    fd.append("removeChinese", String(!!removeWatermark || !!removeChinese));

    fd.append("remove_chinese_watermark", String(!!removeWatermark || !!removeChinese));

    fd.append("autoGenerateTitle", String(autoGenerateTitle !== false && ai_title_enabled !== false));

    fd.append("ai_title_enabled", String(autoGenerateTitle !== false && ai_title_enabled !== false));

    fd.append("burnSubtitles", String(!!burnSubtitles));

    fd.append("musicVolume", String(musicVolume));

    fd.append("mode", mode);

    fd.append("bg_canvas_mode", actualBgCanvas);

    fd.append("bgCanvasMode", actualBgCanvas);

    fd.append("flip_horizontal", String(actualFlipH));

    fd.append("flipHorizontal", String(actualFlipH));

    fd.append("color_grading", String(actualColorGrading));

    fd.append("colorGrading", String(actualColorGrading));

    fd.append("mute_original_audio", String(actualMuteAudio));

    fd.append("muteOriginalAudio", String(actualMuteAudio));

    fd.append("translation_style", actualTransStyle);

    fd.append("translationStyle", actualTransStyle);

    if (resolvedBlurRegion) {
        const blurJson = JSON.stringify(resolvedBlurRegion);
        fd.append("blurRegion", blurJson);
        fd.append("blur_region", blurJson);
    }



    if (previewWidth) fd.append("previewWidth", String(previewWidth));

    if (previewHeight) fd.append("previewHeight", String(previewHeight));



    if (logo) fd.append("logo", logo);

    const musicToSend = bg_music || music;

    if (musicToSend) {

        fd.append("music", musicToSend);

        fd.append("bg_music", musicToSend);

    }



    const res = await fetch(`${API_URL}/upload-video`, {

        method: "POST",

        body: fd,

    });

    if (!res.ok) throw new Error("upload-video failed");

    return res.json();

}



export const batchDownloadUrl = (batchId) =>

    `${API_URL}/batch-download/${encodeURIComponent(batchId)}`;



export async function uploadBatch({

    files = [],

    videoUrls = "",

    voice,

    rate = "+0%",

    language,

    sourceLanguage = "auto",

    source_language,

    aspectRatio,

    keepOriginalAudio,

    audioMode,

    originalVolume,

    zoomCrop,

    scaleMode = "blur",

    scale_mode,

    videoSpeed = 1.0,

    video_speed,

    subtitleConfig,

    subtitle_settings,

    video_settings,

    textBoxes,

    logo,

    music,

    bg_music,

    musicVolume = 0.25,

    removeWatermark,

    removeChinese,

    autoGenerateTitle = true,

    ai_title_enabled,

    burnSubtitles = true,

    previewWidth,

    previewHeight,

    mode = "default",

    bgCanvasMode = "original",

    bg_canvas_mode,

    flipHorizontal = false,

    flip_horizontal,

    colorGrading = false,

    color_grading,

    muteOriginalAudio = false,

    mute_original_audio,

    translationStyle = "default",

    translation_style,

    blurRegion,

    blur_region,

} = {}) {

    const fd = new FormData();

    if (files && files.length > 0) {

        files.forEach((file) => {

            fd.append("files", file);

        });

    }

    if (videoUrls && videoUrls.trim()) {

        fd.append("videoUrls", videoUrls.trim());

    }



    const actualScaleMode = scale_mode || scaleMode || "blur";

    const actualSpeed = video_speed || videoSpeed || 1.0;

    const actualBgCanvas = bg_canvas_mode || bgCanvasMode || "original";

    const actualFlipH = !!(flip_horizontal ?? flipHorizontal);

    const actualColorGrading = !!(color_grading ?? colorGrading);

    const actualMuteAudio = !!(mute_original_audio ?? muteOriginalAudio);

    const actualTransStyle = translation_style || translationStyle || (mode === "movie_review" ? "movie_review" : "default");

    const actualSourceLang = source_language || sourceLanguage || "auto";



    const effectiveKeepAudio = actualMuteAudio ? false : !!keepOriginalAudio;

    const effectiveAudioMode = actualMuteAudio ? "mute" : (audioMode || "all");



    const subSettings = subtitle_settings || subtitleConfig || {};
    const resolvedBlurRegion = blur_region || blurRegion || video_settings?.blur_region || video_settings?.blurRegion || null;

    const vidSettings = video_settings || {

        zoom_crop: zoomCrop,

        scale_mode: actualScaleMode,

        video_speed: actualSpeed,

        remove_chinese_watermark: removeWatermark,

        keep_original_audio: effectiveKeepAudio,

        original_audio_mode: effectiveAudioMode,

        original_volume: originalVolume,

        aspect_ratio: aspectRatio,

        mode,

        bg_canvas_mode: actualBgCanvas,

        flip_horizontal: actualFlipH,

        color_grading: actualColorGrading,

        mute_original_audio: actualMuteAudio,

        translation_style: actualTransStyle,

        source_language: actualSourceLang,

    };



    fd.append("voice", voice);

    fd.append("rate", rate);

    fd.append("language", language);

    fd.append("source_language", actualSourceLang);

    fd.append("sourceLanguage", actualSourceLang);

    fd.append("aspectRatio", aspectRatio || "9 / 16");

    fd.append("aspect_ratio", aspectRatio || "9 / 16");

    fd.append("keepOriginalAudio", String(effectiveKeepAudio));

    fd.append("keep_original_audio", String(effectiveKeepAudio));

    fd.append("audioMode", effectiveAudioMode);

    fd.append("original_audio_mode", effectiveAudioMode);

    fd.append("originalVolume", String(originalVolume));

    fd.append("original_volume", String(originalVolume));

    fd.append("zoomCrop", String(zoomCrop));

    fd.append("zoom_crop", String(zoomCrop));

    fd.append("scaleMode", actualScaleMode);

    fd.append("scale_mode", actualScaleMode);

    fd.append("videoSpeed", String(actualSpeed));

    fd.append("video_speed", String(actualSpeed));

    fd.append("subtitleConfig", JSON.stringify(subSettings));

    fd.append("subtitle_settings", JSON.stringify(subSettings));

    fd.append("video_settings", JSON.stringify(vidSettings));

    fd.append("textBoxes", JSON.stringify(textBoxes ?? []));

    fd.append("removeWatermark", String(!!removeWatermark || !!removeChinese));

    fd.append("removeChinese", String(!!removeWatermark || !!removeChinese));

    fd.append("remove_chinese_watermark", String(!!removeWatermark || !!removeChinese));

    fd.append("autoGenerateTitle", String(autoGenerateTitle !== false && ai_title_enabled !== false));

    fd.append("ai_title_enabled", String(autoGenerateTitle !== false && ai_title_enabled !== false));

    fd.append("burnSubtitles", String(!!burnSubtitles));

    fd.append("musicVolume", String(musicVolume));

    fd.append("mode", mode);

    fd.append("bg_canvas_mode", actualBgCanvas);

    fd.append("bgCanvasMode", actualBgCanvas);

    fd.append("flip_horizontal", String(actualFlipH));

    fd.append("flipHorizontal", String(actualFlipH));

    fd.append("color_grading", String(actualColorGrading));

    fd.append("colorGrading", String(actualColorGrading));

    fd.append("mute_original_audio", String(actualMuteAudio));

    fd.append("muteOriginalAudio", String(actualMuteAudio));

    fd.append("translation_style", actualTransStyle);

    fd.append("translationStyle", actualTransStyle);

    if (resolvedBlurRegion) {
        const blurJson = JSON.stringify(resolvedBlurRegion);
        fd.append("blurRegion", blurJson);
        fd.append("blur_region", blurJson);
    }



    if (previewWidth) fd.append("previewWidth", String(previewWidth));

    if (previewHeight) fd.append("previewHeight", String(previewHeight));



    if (logo) fd.append("logo", logo);

    const musicToSend = bg_music || music;

    if (musicToSend) {

        fd.append("music", musicToSend);

        fd.append("bg_music", musicToSend);

    }



    const res = await fetch(`${API_URL}/upload-batch`, {

        method: "POST",

        body: fd,

    });

    if (!res.ok) {

        let msg = "upload-batch failed";

        try {

            const errData = await res.json();

            if (errData?.detail) msg = errData.detail;

        } catch {

            /* ignore */

        }

        throw new Error(msg);

    }

    return res.json();

}



export async function getBatchStatus(batchId) {

    const res = await fetch(`${API_URL}/batch-status/${encodeURIComponent(batchId)}`);

    if (!res.ok) throw new Error("batch-status failed");

    return res.json();

}



export async function getJobStatus(jobId) {

    const res = await fetch(`${API_URL}/job-status/${jobId}`);

    if (!res.ok) throw new Error("job-status failed");

    return res.json();

}



export async function deleteJob(jobId) {

    try {

        await fetch(`${API_URL}/job/${jobId}`, { method: "DELETE" });

    } catch {

        /* ignore cleanup errors */

    }

}



export async function renderFinal({

    jobId,

    video,

    subtitles,

    subtitleConfig,

    images = [],

    previewWidth,

    previewHeight,

    textBoxes = [],

    videoSettings = {},

    blurRegion = null,

    blur_region = null,

}) {

    const resolvedBlur = blur_region || blurRegion || videoSettings?.blur_region || videoSettings?.blurRegion || null;

    const res = await fetch(`${API_URL}/render-final`, {

        method: "POST",

        headers: { "Content-Type": "application/json" },

        body: JSON.stringify({

            job_id: jobId,

            video,

            subtitles,

            subtitleConfig,

            textBoxes,

            images,

            previewWidth,

            previewHeight,

            blurRegion: resolvedBlur,

            blur_region: resolvedBlur,

            video_settings: resolvedBlur ? { ...videoSettings, blur_region: resolvedBlur } : videoSettings,

        }),

    });

    if (!res.ok) {

        let msg = "render-final failed";

        try {

            const data = await res.json();

            if (data?.detail) msg = data.detail;

        } catch {

            /* ignore */

        }

        throw new Error(msg);

    }

    return res.json();

}



export async function reRenderVideo(params = {}) {

    const {

        jobId,

        video,

        subtitles,

        subtitleConfig,

        images = [],

        previewWidth,

        previewHeight,

        textBoxes = [],

        videoSettings = {},

        blurRegion = null,

        blur_region = null,

    } = params;

    const resolvedBlur = blur_region || blurRegion || videoSettings?.blur_region || videoSettings?.blurRegion || null;

    const res = await fetch(`${API_URL}/api/video/re-render`, {

        method: "POST",

        headers: { "Content-Type": "application/json" },

        body: JSON.stringify({

            job_id: jobId,

            video_id: video,

            video: video,

            subtitles: subtitles || [],

            subtitleConfig: subtitleConfig || {},

            subtitle_settings: subtitleConfig || {},

            textBoxes: textBoxes || [],

            text_boxes: textBoxes || [],

            images: images || [],

            previewWidth,

            previewHeight,

            blurRegion: resolvedBlur,

            blur_region: resolvedBlur,

            video_settings: resolvedBlur ? { ...videoSettings, blur_region: resolvedBlur } : videoSettings,

            ...videoSettings,

        }),

    });

    if (!res.ok) {

        let msg = "re-render failed";

        try {

            const data = await res.json();

            if (data?.detail) msg = data.detail;

        } catch {

            /* ignore */

        }

        throw new Error(msg);

    }

    return res.json();

}



export async function processMovieReview(params = {}) {

    return uploadVideo({

        ...params,

        mode: "movie_review",

        aspectRatio: "16 / 9",

        translationStyle: "movie_review",

        bgCanvasMode: params.bgCanvasMode || "blur_canvas",

        muteOriginalAudio: params.muteOriginalAudio !== false,

    });

}



export const apiBaseUrl = API_URL;



export async function uploadImage(file) {

    const fd = new FormData();

    fd.append("file", file);

    const res = await fetch(`${API_URL}/upload-image`, {

        method: "POST",

        body: fd,

    });

    if (!res.ok) throw new Error("upload-image failed");

    return res.json();

}



// ===== Script Video (Storytelling) APIs =====

export const getScriptVideoFileUrl = (filePath) => {

    if (!filePath) return "";

    if (filePath.startsWith("http://") || filePath.startsWith("https://") || filePath.startsWith("blob:") || filePath.startsWith("data:")) {

        return filePath;

    }

    let clean = filePath.replace(/^\/+/, "");

    // Strip redundant repeated prefixes if already present in filePath

    while (clean.startsWith("api/script-video/files/")) {

        clean = clean.slice("api/script-video/files/".length).replace(/^\/+/, "");

    }

    return `${API_URL}/api/script-video/files/${clean}`;

};



export const getRenderDownloadUrl = (jobId) =>

    `${API_URL}/api/script-video/render/${encodeURIComponent(jobId)}/download`;



export const getDownloadAllImagesUrl = (projectId) =>

    `${API_URL}/api/script-video/${encodeURIComponent(projectId)}/download-images`;



export async function fetchEnglishVoices() {

    const res = await fetch(`${API_URL}/api/script-video/voices`);

    if (!res.ok) throw new Error("fetchEnglishVoices failed");

    return res.json();

}



export async function previewScriptVoiceApi({ voiceId, speed = 1.0, text } = {}) {

    const res = await fetch(`${API_URL}/api/script-video/voice-preview`, {

        method: "POST",

        headers: { "Content-Type": "application/json" },

        body: JSON.stringify({ voiceId, speed, text }),

    });

    if (!res.ok) throw new Error("previewScriptVoice failed");

    return res.json();

}



export async function analyzeScript(payload) {

    console.log(`[Script Video] Sending analysis request to: ${API_URL}/api/script-video/analyze`, payload);

    const res = await fetch(`${API_URL}/api/script-video/analyze`, {

        method: "POST",

        headers: { "Content-Type": "application/json" },

        body: JSON.stringify(payload),

    });

    if (!res.ok) {

        let msg = "analyzeScript failed";

        try {

            const data = await res.json();

            if (data?.detail) msg = data.detail;

        } catch {}

        throw new Error(msg);

    }

    return res.json();

}



export async function getProjectApi(projectId) {

    const res = await fetch(`${API_URL}/api/script-video/projects/${projectId}`);

    if (!res.ok) throw new Error("getProject failed");

    return res.json();

}



export async function startAutoGenerateApi(projectId, { pipeline_mode = "stream", batch_size = 2 } = {}) {

    const res = await fetch(`${API_URL}/api/script-video/projects/${projectId}/auto-generate`, {

        method: "POST",

        headers: { "Content-Type": "application/json" },

        body: JSON.stringify({ pipeline_mode, batch_size }),

    });

    if (!res.ok) throw new Error("startAutoGenerate failed");

    return res.json();

}



export async function cancelAutoGenerateApi(projectId) {

    const res = await fetch(`${API_URL}/api/script-video/projects/${projectId}/cancel-auto`, {

        method: "POST",

    });

    if (!res.ok) throw new Error("cancelAutoGenerate failed");

    return res.json();

}



export async function updateSceneApi(projectId, sceneId, updates) {

    const res = await fetch(`${API_URL}/api/script-video/projects/${projectId}/scenes/${sceneId}`, {

        method: "PATCH",

        headers: { "Content-Type": "application/json" },

        body: JSON.stringify(updates),

    });

    if (!res.ok) throw new Error("updateScene failed");

    return res.json();

}



export async function updateCharacterApi(projectId, charId, updates) {

    const res = await fetch(`${API_URL}/api/script-video/projects/${projectId}/characters/${charId}`, {

        method: "PATCH",

        headers: { "Content-Type": "application/json" },

        body: JSON.stringify(updates),

    });

    if (!res.ok) throw new Error("updateCharacter failed");

    return res.json();

}



export async function generateSceneImageApi(sceneId, params) {

    const res = await fetch(`${API_URL}/api/script-video/scenes/${sceneId}/image`, {

        method: "POST",

        headers: { "Content-Type": "application/json" },

        body: JSON.stringify(params),

    });

    if (!res.ok) {

        let msg = "generateSceneImage failed";

        try {

            const data = await res.json();

            if (data?.detail) msg = data.detail;

        } catch {}

        throw new Error(msg);

    }

    return res.json();

}



export async function uploadSceneImageApi(sceneId, projectId, file) {

    const fd = new FormData();

    fd.append("projectId", projectId);

    fd.append("file", file);

    const res = await fetch(`${API_URL}/api/script-video/scenes/${sceneId}/upload-image`, {

        method: "POST",

        body: fd,

    });

    if (!res.ok) throw new Error("uploadSceneImage failed");

    return res.json();

}



export async function generateSceneVoiceApi(sceneId, params) {

    const res = await fetch(`${API_URL}/api/script-video/scenes/${sceneId}/voice`, {

        method: "POST",

        headers: { "Content-Type": "application/json" },

        body: JSON.stringify(params),

    });

    if (!res.ok) {

        let msg = "generateSceneVoice failed";

        try {

            const data = await res.json();

            if (data?.detail) msg = data.detail;

        } catch {}

        throw new Error(msg);

    }

    return res.json();

}



export async function renderVideoApi(params) {

    const res = await fetch(`${API_URL}/api/script-video/render`, {

        method: "POST",

        headers: { "Content-Type": "application/json" },

        body: JSON.stringify(params),

    });

    if (!res.ok) {

        let msg = "renderVideo failed";

        try {

            const data = await res.json();

            if (data?.detail) msg = data.detail;

        } catch {}

        throw new Error(msg);

    }

    return res.json();

}



export async function getRenderJobApi(jobId) {

    const res = await fetch(`${API_URL}/api/script-video/render/${jobId}`);

    if (!res.ok) throw new Error("getRenderJob failed");

    return res.json();

}



export async function crawlVideosApi(payload) {

    const res = await fetch(`${API_URL}/api/crawler/search`, {

        method: "POST",

        headers: { "Content-Type": "application/json" },

        body: JSON.stringify(payload),

    });

    if (!res.ok) {

        let msg = "Crawl video thất bại";

        try {

            const data = await res.json();

            if (data?.detail) msg = data.detail;

        } catch {}

        throw new Error(msg);

    }

    return res.json();

}



export async function getCrawlerHotApi(limit = 15) {

    const res = await fetch(`${API_URL}/api/crawler/hot?limit=${limit}`);

    if (!res.ok) throw new Error("Lấy danh sách chủ đề thịnh hành thất bại");

    return res.json();

}



export async function searchUsersApi(payload) {

    const res = await fetch(`${API_URL}/api/crawler/search-users`, {

        method: "POST",

        headers: { "Content-Type": "application/json" },

        body: JSON.stringify(payload),

    });

    if (!res.ok) {

        let msg = "Tìm kiếm kênh thất bại";

        try {

            const data = await res.json();

            if (data?.detail) msg = data.detail;

        } catch {}

        throw new Error(msg);

    }

    return res.json();

}



export async function getUserVideosApi(payload) {

    const res = await fetch(`${API_URL}/api/crawler/user-videos`, {

        method: "POST",

        headers: { "Content-Type": "application/json" },

        body: JSON.stringify(payload),

    });

    if (!res.ok) {

        let msg = "Lấy danh sách video từ kênh thất bại";

        try {

            const data = await res.json();

            if (data?.detail) msg = data.detail;

        } catch {}

        throw new Error(msg);

    }

    return res.json();

}



// ===== Saved Channels (MongoDB) APIs =====

export async function getSavedChannelsApi(params = {}) {

    const query = new URLSearchParams();

    if (params.tag) query.set("tag", params.tag);

    if (params.keyword) query.set("keyword", params.keyword);

    if (params.sort_by) query.set("sort_by", params.sort_by);

    if (params.limit) query.set("limit", String(params.limit));



    const qs = query.toString();

    const url = `${API_URL}/api/crawler/saved-channels${qs ? `?${qs}` : ""}`;

    const res = await fetch(url);

    if (!res.ok) throw new Error("Lấy danh sách kênh đã lưu thất bại");

    return res.json();

}



export async function getSavedChannelIdsApi() {

    const res = await fetch(`${API_URL}/api/crawler/saved-channels/ids`);

    if (!res.ok) return { success: true, ids: [] };

    return res.json();

}



export async function saveChannelApi(channelData) {

    const res = await fetch(`${API_URL}/api/crawler/saved-channels`, {

        method: "POST",

        headers: { "Content-Type": "application/json" },

        body: JSON.stringify(channelData),

    });

    if (!res.ok) {

        let msg = "Lưu kênh thất bại";

        try {

            const data = await res.json();

            if (data?.detail) msg = data.detail;

        } catch {}

        throw new Error(msg);

    }

    return res.json();

}



export async function removeSavedChannelApi(secUid) {

    const res = await fetch(`${API_URL}/api/crawler/saved-channels/${encodeURIComponent(secUid)}`, {

        method: "DELETE",

    });

    if (!res.ok) {

        let msg = "Xóa kênh đã lưu thất bại";

        try {

            const data = await res.json();

            if (data?.detail) msg = data.detail;

        } catch {}

        throw new Error(msg);

    }

    return res.json();

}



export async function updateSavedChannelMetaApi(secUid, data = {}) {

    const res = await fetch(`${API_URL}/api/crawler/saved-channels/${encodeURIComponent(secUid)}`, {

        method: "PUT",

        headers: { "Content-Type": "application/json" },

        body: JSON.stringify(data),

    });

    if (!res.ok) {

        let msg = "Cập nhật thông tin kênh thất bại";

        try {

            const data = await res.json();

            if (data?.detail) msg = data.detail;

        } catch {}

        throw new Error(msg);

    }

    return res.json();

}



// ---------------------------------------------------------------------------

// Text-to-Speech Studio APIs

// ---------------------------------------------------------------------------

export async function fetchTtsVoices({ language, provider, gender, search } = {}) {

    const params = new URLSearchParams();

    if (language && language !== "all") params.append("language", language);

    if (provider && provider !== "all") params.append("provider", provider);

    if (gender && gender !== "all") params.append("gender", gender);

    if (search && search.trim()) params.append("search", search.trim());



    const qs = params.toString() ? `?${params.toString()}` : "";

    const res = await fetch(`${API_URL}/api/tts/voices${qs}`);

    if (!res.ok) throw new Error("Không thể tải danh sách giọng đọc TTS");

    return res.json();

}



export async function synthesizeSpeechApi({ text, voice, rate = "+0%", pitch = "+0Hz", preset = "deep_emotional" }) {

    const res = await fetch(`${API_URL}/api/tts/synthesize`, {

        method: "POST",

        headers: { "Content-Type": "application/json" },

        body: JSON.stringify({ text, voice, rate, pitch, preset }),

    });

    if (!res.ok) {

        let msg = "Tạo giọng nói thất bại";

        try {

            const data = await res.json();

            if (data?.detail) msg = data.detail;

        } catch {}

        throw new Error(msg);

    }

    return res.json();

}



export async function previewVoiceTtsApi({ voice, text, rate = "+0%", preset = "deep_emotional" }) {

    const fd = new FormData();

    fd.append("voice", voice);

    fd.append("rate", rate);

    if (text) fd.append("text", text);
    if (preset) fd.append("preset", preset);



    const res = await fetch(`${API_URL}/api/tts/preview`, {

        method: "POST",

        body: fd,

    });

    if (!res.ok) {

        let msg = "Nghe thử giọng thất bại";

        try {

            const data = await res.json();

            if (data?.detail) msg = data.detail;

        } catch {}

        throw new Error(msg);

    }

    return res.blob();

}



export async function fetchTtsHistory(limit = 30) {

    const res = await fetch(`${API_URL}/api/tts/history?limit=${limit}`);

    if (!res.ok) throw new Error("Không thể tải lịch sử TTS");

    return res.json();

}



export const getTtsAudioUrl = (filename) => `${API_URL}/api/tts/audio/${encodeURIComponent(filename)}`;

export const getTtsDownloadUrl = (filename) => `${API_URL}/api/tts/download/${encodeURIComponent(filename)}`;



export async function uploadLocalVoiceProfile({ profile_id, name, language, confirmed_rights, file }) {

    const fd = new FormData();

    if (profile_id) fd.append("profile_id", profile_id);

    if (name) fd.append("name", name);

    if (language) fd.append("language", language);

    fd.append("confirmed_rights", confirmed_rights ? "true" : "false");

    fd.append("file", file);



    const res = await fetch(`${API_URL}/api/tts/local-profiles`, {

        method: "POST",

        body: fd,

    });

    if (!res.ok) {

        let msg = "Tải lên audio tham chiếu thất bại";

        try {

            const data = await res.json();

            if (data?.detail) msg = data.detail;

        } catch {}

        throw new Error(msg);

    }

    return res.json();

}

export async function fetchStorytellingPresets() {
    const res = await fetch(`${API_URL}/api/tts/storytelling/presets`);
    if (!res.ok) throw new Error("Không thể tải preset kể chuyện");
    return res.json();
}

export const getStorytellingDemoUrl = (presetId) => `${API_URL}/api/tts/storytelling/demo/${encodeURIComponent(presetId)}`;
