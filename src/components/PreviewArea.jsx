import { useRef, useEffect, useState, useCallback } from "react";
import { Upload, Download } from "lucide-react";

export default function PreviewArea({
    videoUrl,
    sourceVideoUrl,
    videoRef,
    aspectRatio,
    onMetadata,
    onTimeUpdate,
    subtitleConfig,
    setSubtitleConfig,
    subtitles = [],
    setSubtitles,
    selectedSubIndex,
    setSelectedSubIndex,
    logoMeta,
    setLogoMeta,
    onPickVideo,
    jobStatus,
    jobProgress,
    finalUrl,
    textBoxes = [],
    setTextBoxes,
    setAllSubtitlesPosition,
    videoSpeed = 1.0,
    zoomCrop = 1.0,
    scaleMode = "blur",
    bgCanvasMode = "original",
    flipHorizontal = false,
    colorGrading = false,
    blurRegion = null,
    setBlurRegion,
    blurFocusSignal = 0,
}) {
    const fileRef = useRef(null);
    const wrapperRef = useRef(null);
    const [currentTime, setCurrentTime] = useState(0);
    const [contentRect, setContentRect] = useState(null);
    const [videoReady, setVideoReady] = useState(false);

    // Chế độ xem: "edit" (layer DOM tương tác đè lên video gốc) hoặc "rendered" (video xuất MP4 hoàn thiện)
    const [viewMode, setViewMode] = useState("edit");
    const isEditingMode = viewMode === "edit" || !finalUrl;
    const activeVideoSrc = (!isEditingMode && finalUrl) ? finalUrl : (videoUrl || finalUrl);
    const displayUrl = activeVideoSrc;
    const hasRemoteSourceUrl = !displayUrl && sourceVideoUrl;

    // Drag state: { mode, target?, ...startData }
    const [dragging, setDragging] = useState(null);

    // Text box editing
    const [editingTextBoxId, setEditingTextBoxId] = useState(null);
    const [selectedTextBoxId, setSelectedTextBoxId] = useState(null);
    const editInputRef = useRef(null);

    // Blur text region selection state (can be deselected without disabling blur)
    const [isBlurSelected, setIsBlurSelected] = useState(true);
    const prevBlurEnabledRef = useRef(!!blurRegion?.enabled);

    useEffect(() => {
        const nowEnabled = !!blurRegion?.enabled;
        if (nowEnabled && !prevBlurEnabledRef.current) {
            setIsBlurSelected(true);
            setViewMode("edit");
        }
        prevBlurEnabledRef.current = nowEnabled;
    }, [blurRegion?.enabled]);

    useEffect(() => {
        if (blurFocusSignal > 0) {
            setIsBlurSelected(true);
            setViewMode("edit");
        }
    }, [blurFocusSignal]);

    useEffect(() => {
        const onKeyDown = (e) => {
            if (e.key === "Escape") {
                setIsBlurSelected(false);
                setSelectedTextBoxId(null);
            }
        };
        window.addEventListener("keydown", onKeyDown);
        return () => window.removeEventListener("keydown", onKeyDown);
    }, []);

    const cfg = subtitleConfig;
    const blurCfg = blurRegion
        ? {
            enabled: false,
            x: 0.1,
            y: 0.8,
            width: 0.8,
            height: 0.1,
            intensity: 60,
            ...blurRegion,
        }
        : null;

    // Đồng bộ tốc độ phát video (video playback rate)
    useEffect(() => {
        if (videoRef?.current) {
            videoRef.current.playbackRate = Number(videoSpeed) || 1.0;
        }
    }, [videoSpeed, videoRef, activeVideoSrc]);

    const isLandscape = aspectRatio === "16:9" || aspectRatio === "16 / 9";
    const effectiveAspectRatio = isLandscape ? "16 / 9" : "9 / 16";

    // ===== Tính content rect (vùng video thật bên trong wrapper, đã trừ letterbox) =====
    const calcContentRect = useCallback(() => {
        const wrapper = wrapperRef.current;
        const video = videoRef.current;
        if (!wrapper) return null;

        const wRect = wrapper.getBoundingClientRect();
        if (!video || !video.videoWidth || !video.videoHeight) {
            const defaultH = isLandscape ? ((wRect.width || 360) * 9 / 16) : 640;
            return { left: 0, top: 0, width: wRect.width || 360, height: wRect.height || defaultH };
        }

        const vRatio = video.videoWidth / video.videoHeight;
        const wRatio = wRect.width / (wRect.height || 1);

        let cw;
        let ch;
        let ox = 0;
        let oy = 0;
        if (wRatio > vRatio) {
            ch = wRect.height;
            cw = ch * vRatio;
            ox = (wRect.width - cw) / 2;
        } else {
            cw = wRect.width;
            ch = cw / vRatio;
            oy = (wRect.height - ch) / 2;
        }

        // Với chế độ Nền mờ chuyển động (blur_canvas), video chính thu nhỏ 85% đặt chính giữa
        if (bgCanvasMode === "blur_canvas") {
            const scale85 = 0.85;
            const fgW = cw * scale85;
            const fgH = ch * scale85;
            const fgOx = ox + (cw - fgW) / 2;
            const fgOy = oy + (ch - fgH) / 2;
            return { left: fgOx, top: fgOy, width: fgW, height: fgH };
        }

        return { left: ox, top: oy, width: cw, height: ch };
    }, [videoRef, isLandscape, bgCanvasMode]);

    useEffect(() => {
        const id = requestAnimationFrame(() => {
            setContentRect(calcContentRect());
        });
        return () => cancelAnimationFrame(id);
    }, [videoReady, calcContentRect]);

    useEffect(() => {
        if (!contentRect) return;
        setSubtitleConfig?.((prev) => {
            const pw = Math.round(contentRect.width);
            const ph = Math.round(contentRect.height);
            if (prev?.preview_width === pw && prev?.preview_height === ph) {
                return prev;
            }
            return {
                ...prev,
                preview_width: pw,
                preview_height: ph,
            };
        });
    }, [contentRect, setSubtitleConfig]);

    useEffect(() => {
        const id = requestAnimationFrame(() => {
            setContentRect(calcContentRect());
        });
        return () => cancelAnimationFrame(id);
    }, [activeVideoSrc, aspectRatio, calcContentRect]);

    useEffect(() => {
        let t;
        const onResize = () => {
            clearTimeout(t);
            t = setTimeout(() => {
                setContentRect(calcContentRect());
            }, 60);
        };
        window.addEventListener("resize", onResize);
        let ro;
        if (typeof ResizeObserver !== "undefined" && wrapperRef.current) {
            ro = new ResizeObserver(onResize);
            ro.observe(wrapperRef.current);
        }
        return () => {
            window.removeEventListener("resize", onResize);
            ro?.disconnect();
        };
    }, [calcContentRect, displayUrl]);

    // ===== Subtitle drag/resize =====
    const handleSubMouseDown = (e, index, mode) => {
        e.stopPropagation();
        e.preventDefault();
        const effectiveRect = contentRect || (wrapperRef.current ? {
            left: 0,
            top: 0,
            width: wrapperRef.current.clientWidth || 360,
            height: wrapperRef.current.clientHeight || 640,
        } : null);
        if (!effectiveRect) return;

        if (subtitles && subtitles.length > 0 && typeof index === "number") {
            setSelectedSubIndex?.(index);
        }

        const sub = (subtitles && subtitles.length > 0 && typeof index === "number") ? subtitles[index] : null;
        const subX = sub ? (sub.x ?? sub.pos_x ?? cfg?.pos_x ?? cfg?.x ?? 0.5) : (cfg?.pos_x ?? cfg?.x ?? 0.5);
        const subY = sub ? (sub.y ?? sub.pos_y ?? cfg?.pos_y ?? cfg?.y ?? 0.85) : (cfg?.pos_y ?? cfg?.y ?? 0.85);

        const wRect = wrapperRef.current ? wrapperRef.current.getBoundingClientRect() : { left: 0, top: 0 };
        const subLeft = effectiveRect.left + subX * effectiveRect.width;
        const subTop = effectiveRect.top + subY * effectiveRect.height;

        setDragging({
            target: "sub",
            index: index ?? 0,
            mode,
            startMouseX: e.clientX - wRect.left,
            startMouseY: e.clientY - wRect.top,
            startSubLeft: subLeft,
            startSubTop: subTop,
            startBoxW: cfg?.boxWidth ?? cfg?.box_width ?? 300,
            startBoxH: cfg?.boxHeight ?? cfg?.box_height ?? 50,
            startFontSize: cfg?.fontSize ?? cfg?.font_size ?? 21,
        });
    };

    // ===== Text Box drag/resize =====
    const handleTextBoxMouseDown = (e, id, mode) => {
        e.stopPropagation();
        e.preventDefault();
        if (!contentRect) return;
        if (editingTextBoxId === id) return; // don't drag while editing

        setSelectedTextBoxId(id);
        const tb = textBoxes.find((t) => t.id === id);
        if (!tb) return;

        const wRect = wrapperRef.current.getBoundingClientRect();
        const tbLeft = contentRect.left + tb.x * contentRect.width;
        const tbTop = contentRect.top + tb.y * contentRect.height;

        setDragging({
            target: "textbox",
            id,
            mode,
            startMouseX: e.clientX - wRect.left,
            startMouseY: e.clientY - wRect.top,
            startLeft: tbLeft,
            startTop: tbTop,
            startW: tb.width ?? 0.25,
            startH: tb.height ?? 0.08,
        });
    };

    const handleTextBoxDoubleClick = (e, id) => {
        e.stopPropagation();
        setEditingTextBoxId(id);
        setSelectedTextBoxId(id);
        setTimeout(() => editInputRef.current?.focus(), 30);
    };

    const commitTextEdit = () => setEditingTextBoxId(null);

    // ===== Blur Region drag/resize =====
    const handleBlurMouseDown = (e, mode) => {
        e.stopPropagation();
        e.preventDefault();
        const effRect = contentRect || (wrapperRef.current ? {
            left: 0,
            top: 0,
            width: wrapperRef.current.clientWidth || 360,
            height: wrapperRef.current.clientHeight || 640,
        } : null);
        if (!effRect || !blurCfg) return;

        setIsBlurSelected(true);
        setSelectedTextBoxId(null);

        const wRect = wrapperRef.current.getBoundingClientRect();
        const curW = Math.max(0.05, Math.min(1.0, blurCfg.width ?? 0.8));
        const curH = Math.max(0.02, Math.min(1.0, blurCfg.height ?? 0.1));
        const curX = Math.max(0, Math.min(1 - curW, blurCfg.x ?? 0.1));
        const curY = Math.max(0, Math.min(1 - curH, blurCfg.y ?? 0.8));

        setDragging({
            target: "blur",
            mode,
            startMouseX: e.clientX - wRect.left,
            startMouseY: e.clientY - wRect.top,
            startX: curX,
            startY: curY,
            startW: curW,
            startH: curH,
        });
    };

    // ===== Logo drag/resize =====
    const handleLogoMouseDown = (e, mode) => {
        e.stopPropagation();
        e.preventDefault();
        if (!contentRect || !logoMeta) return;

        const wRect = wrapperRef.current.getBoundingClientRect();
        const logoLeft = contentRect.left + logoMeta.x * contentRect.width;
        const logoTop = contentRect.top + logoMeta.y * contentRect.height;

        setDragging({
            target: "logo",
            mode,
            startMouseX: e.clientX - wRect.left,
            startMouseY: e.clientY - wRect.top,
            startLogoLeft: logoLeft,
            startLogoTop: logoTop,
            startLogoW: logoMeta.width,
            startLogoH: logoMeta.height,
        });
    };

    // Listen on window for smoother drag
    useEffect(() => {
        const effectiveRect = contentRect || (wrapperRef.current ? {
            left: 0,
            top: 0,
            width: wrapperRef.current.clientWidth || 360,
            height: wrapperRef.current.clientHeight || 640,
        } : null);
        if (!dragging || !effectiveRect) return;

        const handleMove = (e) => {
            const wRect = wrapperRef.current?.getBoundingClientRect();
            if (!wRect) return;

            const mx = e.clientX - wRect.left;
            const my = e.clientY - wRect.top;
            const dx = mx - dragging.startMouseX;
            const dy = my - dragging.startMouseY;

            // ─── Subtitle ───────────────────────────────
            if (dragging.target === "sub") {
                if (dragging.mode === "move") {
                    const newLeft = dragging.startSubLeft + dx;
                    const newTop = dragging.startSubTop + dy;
                    const newX = Math.max(
                        0.02,
                        Math.min(0.98, (newLeft - effectiveRect.left) / effectiveRect.width),
                    );
                    const newY = Math.max(
                        0.02,
                        Math.min(0.98, (newTop - effectiveRect.top) / effectiveRect.height),
                    );
                    const clampedX = Number(newX.toFixed(4));
                    const clampedY = Number(newY.toFixed(4));

                    setSubtitleConfig?.((prev) => ({
                        ...prev,
                        pos_x: clampedX,
                        pos_y: clampedY,
                        x: clampedX,
                        y: clampedY,
                    }));

                    if (subtitles && subtitles.length > 0) {
                        setSubtitles?.((prev) =>
                            prev.map((sub, i) =>
                                i >= dragging.index ? { ...sub, x: clampedX, y: clampedY, pos_x: clampedX, pos_y: clampedY } : sub,
                            ),
                        );
                    }
                    return;
                }
                if (dragging.mode === "resize-se") {
                    const newW = Math.max(
                        80,
                        Math.min(2000, Math.round(dragging.startBoxW + dx * 2)),
                    );
                    const newH = Math.max(
                        20,
                        Math.min(400, Math.round(dragging.startBoxH + dy * 2)),
                    );
                    setSubtitleConfig?.((p) => ({
                        ...p,
                        boxWidth: newW,
                        box_width: newW,
                        boxHeight: newH,
                        box_height: newH,
                    }));
                    return;
                }
                if (dragging.mode === "resize-font") {
                    const ratio = 1 + dx / 200;
                    const newSize = Math.max(
                        10,
                        Math.min(120, Math.round(dragging.startFontSize * ratio)),
                    );
                    setSubtitleConfig?.((p) => ({
                        ...p,
                        fontSize: newSize,
                        font_size: newSize,
                    }));
                    return;
                }
                return;
            }

            // ─── Text Box ───────────────────────────────
            if (dragging.target === "textbox") {
                if (dragging.mode === "move") {
                    const newLeft = dragging.startLeft + dx;
                    const newTop = dragging.startTop + dy;
                    const newX = Math.max(0, Math.min(1, (newLeft - effectiveRect.left) / effectiveRect.width));
                    const newY = Math.max(0, Math.min(1, (newTop - effectiveRect.top) / effectiveRect.height));
                    setTextBoxes?.((prev) =>
                        prev.map((tb) => tb.id === dragging.id ? { ...tb, x: newX, y: newY } : tb)
                    );
                    return;
                }
                if (dragging.mode === "resize") {
                    const newW = Math.max(0.05, Math.min(0.95, dragging.startW + dx / effectiveRect.width));
                    const newH = Math.max(0.03, Math.min(0.5, dragging.startH + dy / effectiveRect.height));
                    setTextBoxes?.((prev) =>
                        prev.map((tb) => tb.id === dragging.id ? { ...tb, width: newW, height: newH } : tb)
                    );
                    return;
                }
            }

            // ─── Logo ───────────────────────────────────
            // Blur Text Region
            if (dragging.target === "blur") {
                const dxNorm = dx / effectiveRect.width;
                const dyNorm = dy / effectiveRect.height;

                if (dragging.mode === "move") {
                    const newX = Math.max(0, Math.min(1 - dragging.startW, dragging.startX + dxNorm));
                    const newY = Math.max(0, Math.min(1 - dragging.startH, dragging.startY + dyNorm));
                    setBlurRegion?.((prev) => ({
                        enabled: true,
                        intensity: 60,
                        ...(prev || {}),
                        x: Number(newX.toFixed(4)),
                        y: Number(newY.toFixed(4)),
                        width: Number(dragging.startW.toFixed(4)),
                        height: Number(dragging.startH.toFixed(4)),
                    }));
                    return;
                }

                if (dragging.mode.startsWith("resize-")) {
                    const dir = dragging.mode.replace("resize-", "");
                    const MIN_W = 0.05;
                    const MIN_H = 0.02;

                    let left = dragging.startX;
                    let top = dragging.startY;
                    let right = dragging.startX + dragging.startW;
                    let bottom = dragging.startY + dragging.startH;

                    if (dir.includes("w")) {
                        left = Math.max(0, Math.min(right - MIN_W, dragging.startX + dxNorm));
                    }
                    if (dir.includes("e")) {
                        right = Math.min(1, Math.max(left + MIN_W, right + dxNorm));
                    }
                    if (dir.includes("n")) {
                        top = Math.max(0, Math.min(bottom - MIN_H, dragging.startY + dyNorm));
                    }
                    if (dir.includes("s")) {
                        bottom = Math.min(1, Math.max(top + MIN_H, bottom + dyNorm));
                    }

                    setBlurRegion?.((prev) => ({
                        enabled: true,
                        intensity: 60,
                        ...(prev || {}),
                        x: Number(left.toFixed(4)),
                        y: Number(top.toFixed(4)),
                        width: Number((right - left).toFixed(4)),
                        height: Number((bottom - top).toFixed(4)),
                    }));
                    return;
                }
                return;
            }

            if (dragging.target === "logo") {
                if (dragging.mode === "move") {
                    const newLeft = dragging.startLogoLeft + dx;
                    const newTop = dragging.startLogoTop + dy;
                    setLogoMeta?.((prev) =>
                        prev
                            ? {
                                ...prev,
                                x: Math.max(
                                    0,
                                    Math.min(
                                        1,
                                        (newLeft - effectiveRect.left) / effectiveRect.width,
                                    ),
                                ),
                                y: Math.max(
                                    0,
                                    Math.min(
                                        1,
                                        (newTop - effectiveRect.top) / effectiveRect.height,
                                    ),
                                ),
                            }
                            : prev,
                    );
                    return;
                }
                if (dragging.mode === "resize") {
                    // resize bottom-right: tăng w/h theo delta chuột (đối xứng nhẹ)
                    const newW = Math.max(
                        0.04,
                        Math.min(0.6, dragging.startLogoW + dx / effectiveRect.width),
                    );
                    const newH = Math.max(
                        0.04,
                        Math.min(0.6, dragging.startLogoH + dy / effectiveRect.height),
                    );
                    setLogoMeta?.((prev) =>
                        prev ? { ...prev, width: newW, height: newH } : prev,
                    );
                    return;
                }
            }
        };

        const handleUp = () => setDragging(null);

        window.addEventListener("mousemove", handleMove);
        window.addEventListener("mouseup", handleUp);
        return () => {
            window.removeEventListener("mousemove", handleMove);
            window.removeEventListener("mouseup", handleUp);
        };
    }, [dragging, contentRect, setSubtitles, setSubtitleConfig, setLogoMeta, setTextBoxes, setBlurRegion]);

    // Subtitle hiện tại theo currentTime
    const activeIndex = subtitles.findIndex(
        (s) => currentTime >= s.start && currentTime <= s.end,
    );
    const showIndex = activeIndex !== -1 ? activeIndex : selectedSubIndex ?? 0;
    const activeSub = subtitles[showIndex];

    const currentSubX = activeSub
        ? (activeSub.x ?? activeSub.pos_x ?? cfg?.pos_x ?? cfg?.x ?? 0.5)
        : (cfg?.pos_x ?? cfg?.x ?? 0.5);
    const currentSubY = activeSub
        ? (activeSub.y ?? activeSub.pos_y ?? cfg?.pos_y ?? cfg?.y ?? 0.85)
        : (cfg?.pos_y ?? cfg?.y ?? 0.85);

    // ===== Style cho subtitle box =====
    const bgRgba = (() => {
        if (!cfg?.showBg && !cfg?.is_show_bg) return "transparent";
        const hex = (cfg?.bgColor || cfg?.bg_color || "#000000").replace("#", "");
        const r = parseInt(hex.substring(0, 2), 16) || 0;
        const g = parseInt(hex.substring(2, 4), 16) || 0;
        const b = parseInt(hex.substring(4, 6), 16) || 0;
        const op = cfg?.bgOpacity ?? cfg?.bg_opacity ?? 1;
        return `rgba(${r}, ${g}, ${b}, ${op})`;
    })();

    const effectiveRect = contentRect || (wrapperRef.current ? {
        left: 0,
        top: 0,
        width: wrapperRef.current.clientWidth || 360,
        height: wrapperRef.current.clientHeight || 640,
    } : null);

    const subtitleBoxStyle =
        effectiveRect && cfg
            ? {
                position: "absolute",
                left: effectiveRect.left + currentSubX * effectiveRect.width,
                top: effectiveRect.top + currentSubY * effectiveRect.height,
                transform: "translate(-50%, -50%)",
                background: bgRgba,
                color: cfg.textColor || cfg.font_color || "#ffffff",
                fontFamily: cfg.fontFamily || cfg.font_family || "Arial",
                fontSize: `${cfg.fontSize ?? cfg.font_size ?? 21}px`,
                padding: "8px 14px",
                borderRadius: `${cfg.borderRadius ?? cfg.border_radius ?? 4}px`,
                border:
                    dragging?.target === "sub"
                        ? "2px solid #3b6cf6"
                        : "2px dashed rgba(59, 108, 246, 0.75)",
                cursor:
                    dragging?.target === "sub" && dragging?.mode === "move"
                        ? "grabbing"
                        : "grab",
                width: `${cfg.boxWidth ?? cfg.box_width ?? 300}px`,
                minHeight: `${cfg.boxHeight ?? cfg.box_height ?? 50}px`,
                maxWidth: `${cfg.boxWidth ?? cfg.box_width ?? 300}px`,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                textAlign: "center",
                wordBreak: "break-word",
                whiteSpace: "normal",
                overflow: "hidden",
                zIndex: 10,
                fontWeight: 600,
                lineHeight: 1.2,
                boxSizing: "border-box",
                userSelect: "none",
            }
            : null;

    return (
        <div className="preview-card">
            <input
                ref={fileRef}
                type="file"
                accept="video/*"
                className="file-hidden"
                onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) onPickVideo?.(f);
                }}
            />

            {/* Chuyển đổi giữa chế độ Chỉnh sửa phụ đề (Live layer) và Xem video đã xuất (MP4) */}
            {finalUrl && videoUrl && (
                <div style={{ display: "flex", gap: 6, marginBottom: 8, background: "var(--surface, #f1f5f9)", padding: 4, borderRadius: 8 }}>
                    <button
                        type="button"
                        className="btn"
                        style={{
                            flex: 1,
                            fontSize: 12,
                            fontWeight: 600,
                            background: isEditingMode ? "var(--primary, #3b6cf6)" : "transparent",
                            color: isEditingMode ? "#fff" : "var(--text, #333)",
                            border: "none",
                            borderRadius: 6,
                            padding: "6px 10px",
                            cursor: "pointer",
                        }}
                        onClick={() => setViewMode("edit")}
                    >
                        ✏️ Chế độ chỉnh sửa (Live Layer)
                    </button>
                    <button
                        type="button"
                        className="btn"
                        style={{
                            flex: 1,
                            fontSize: 12,
                            fontWeight: 600,
                            background: !isEditingMode ? "var(--primary, #3b6cf6)" : "transparent",
                            color: !isEditingMode ? "#fff" : "var(--text, #333)",
                            border: "none",
                            borderRadius: 6,
                            padding: "6px 10px",
                            cursor: "pointer",
                        }}
                        onClick={() => setViewMode("rendered")}
                    >
                        🎬 Xem video đã xuất (MP4)
                    </button>
                </div>
            )}

            {displayUrl ? (
                <div
                    ref={wrapperRef}
                    className="video-preview-wrapper"
                    onMouseDown={() => {
                        setIsBlurSelected(false);
                        setSelectedTextBoxId(null);
                    }}
                    style={{
                        aspectRatio: effectiveAspectRatio,
                        position: "relative",
                        userSelect: "none",
                        width: "100%",
                        height: "auto",
                        minHeight: isLandscape ? "unset" : 320,
                        maxHeight: isLandscape ? "none" : 640,
                        overflow: "hidden",
                        backgroundColor: "#000",
                    }}
                >
                    {/* Background mờ chuyển động (Anti-Copyright) hoặc khi thu nhỏ video (< 1.0) */}
                    {(bgCanvasMode === "blur_canvas" || (Number(zoomCrop) < 0.99 && scaleMode !== "pad" && scaleMode !== "black")) && displayUrl && (
                        <video
                            key={`blur_${displayUrl}`}
                            src={displayUrl}
                            aria-hidden="true"
                            muted
                            style={{
                                position: "absolute",
                                top: 0,
                                left: 0,
                                width: "100%",
                                height: "100%",
                                objectFit: "cover",
                                filter: "blur(25px) brightness(0.65)",
                                transform: "scale(1.2)",
                                pointerEvents: "none",
                                zIndex: 1,
                            }}
                        />
                    )}

                    {/* Khung viền điện ảnh (Cinematic letterbox 2.35:1) */}
                    {bgCanvasMode === "cinematic" && (
                        <>
                            <div style={{ position: "absolute", top: 0, left: 0, right: 0, height: "10%", background: "#000", zIndex: 4, pointerEvents: "none" }} />
                            <div style={{ position: "absolute", bottom: 0, left: 0, right: 0, height: "10%", background: "#000", zIndex: 4, pointerEvents: "none" }} />
                        </>
                    )}

                    <video
                        key={displayUrl}
                        ref={videoRef}
                        src={displayUrl}
                        controls
                        className="video-preview"
                        style={{
                            transform: [
                                `scale(${bgCanvasMode === "blur_canvas" ? (0.85 * (Number(zoomCrop) || 1.0)) : (Number(zoomCrop) || 1.0)})`,
                                flipHorizontal ? "scaleX(-1)" : "",
                            ].filter(Boolean).join(" "),
                            transformOrigin: "center center",
                            transition: "transform 0.15s ease, filter 0.15s ease",
                            filter: colorGrading ? "contrast(1.05) saturate(1.1) brightness(1.02)" : "none",
                            width: "100%",
                            height: "100%",
                            objectFit: "contain",
                            display: "block",
                            position: "relative",
                            zIndex: 2,
                            pointerEvents: dragging ? "none" : "auto",
                            boxShadow: bgCanvasMode === "blur_canvas" ? "0 8px 30px rgba(0,0,0,0.6)" : "none",
                            borderRadius: bgCanvasMode === "blur_canvas" ? 6 : 0,
                        }}
                        onLoadedMetadata={(e) => {
                            setVideoReady(true);
                            if (videoRef?.current) {
                                videoRef.current.playbackRate = Number(videoSpeed) || 1.0;
                            }
                            onMetadata?.(e);
                        }}
                        onPlay={() => {
                            if (videoRef?.current) {
                                videoRef.current.playbackRate = Number(videoSpeed) || 1.0;
                            }
                        }}
                        onTimeUpdate={(e) => {
                            setCurrentTime(e.currentTarget.currentTime);
                            onTimeUpdate?.(e);
                        }}
                    />

                    {/* ===== Blur Text Region overlay (real-time blur + drag/resize) ===== */}
                    {isEditingMode && blurCfg?.enabled && effectiveRect && (() => {
                        const bw = Math.max(0.05, Math.min(1.0, blurCfg.width ?? 0.8));
                        const bh = Math.max(0.02, Math.min(1.0, blurCfg.height ?? 0.1));
                        const bx = Math.max(0, Math.min(1 - bw, blurCfg.x ?? 0.1));
                        const by = Math.max(0, Math.min(1 - bh, blurCfg.y ?? 0.8));
                        const bIntensity = Math.max(0, Math.min(100, blurCfg.intensity ?? 60));
                        const blurPx = bIntensity <= 0
                            ? 0
                            : Math.max(1, (bIntensity / 100) * Math.max(12, effectiveRect.width * 0.045));

                        const boxLeft = effectiveRect.left + bx * effectiveRect.width;
                        const boxTop = effectiveRect.top + by * effectiveRect.height;
                        const boxW = bw * effectiveRect.width;
                        const boxH = bh * effectiveRect.height;
                        const labelOutsideTop = (by * effectiveRect.height) > 24;

                        const cornerStyle = (pos) => ({
                            position: "absolute",
                            width: 11,
                            height: 11,
                            background: "#fff",
                            border: "2px solid #06b6d4",
                            borderRadius: "50%",
                            zIndex: 10,
                            ...pos,
                        });

                        const edgeStyle = (pos) => ({
                            position: "absolute",
                            background: "#06b6d4",
                            border: "1.5px solid #fff",
                            borderRadius: 4,
                            zIndex: 9,
                            ...pos,
                        });

                        return (
                            <div
                                data-testid="blur-region-overlay"
                                onMouseDown={(e) => handleBlurMouseDown(e, "move")}
                                title={
                                    isBlurSelected
                                        ? "K\u00e9o \u0111\u1ec3 di chuy\u1ec3n v\u00f9ng l\u00e0m m\u1edd \u00b7 K\u00e9o vi\u1ec1n/g\u00f3c \u0111\u1ec3 \u0111\u1ed5i k\u00edch th\u01b0\u1edbc \u00b7 Click ra ngo\u00e0i \u0111\u1ec3 b\u1ecf ch\u1ecdn"
                                        : "Click \u0111\u1ec3 ch\u1ecdn & ch\u1ec9nh v\u00f9ng l\u00e0m m\u1edd"
                                }
                                style={{
                                    position: "absolute",
                                    left: boxLeft,
                                    top: boxTop,
                                    width: boxW,
                                    height: boxH,
                                    backdropFilter: blurPx > 0 ? `blur(${blurPx.toFixed(1)}px)` : "none",
                                    WebkitBackdropFilter: blurPx > 0 ? `blur(${blurPx.toFixed(1)}px)` : "none",
                                    background: bIntensity > 0 ? "rgba(255, 255, 255, 0.03)" : "transparent",
                                    border: isBlurSelected ? "2px solid #06b6d4" : "none",
                                    boxShadow: isBlurSelected
                                        ? "0 0 0 1px rgba(0, 0, 0, 0.35)"
                                        : "none",
                                    borderRadius: 4,
                                    zIndex: 8,
                                    cursor:
                                        dragging?.target === "blur" && dragging?.mode === "move"
                                            ? "grabbing"
                                            : "grab",
                                    boxSizing: "border-box",
                                    userSelect: "none",
                                }}
                            >
                                {isBlurSelected && (
                                    <>
                                        {/* Top tag with quick deselect */}
                                        <div
                                            style={{
                                                position: "absolute",
                                                left: 0,
                                                top: labelOutsideTop ? -22 : 4,
                                                display: "inline-flex",
                                                alignItems: "center",
                                                gap: 6,
                                                background: "rgba(8, 145, 178, 0.92)",
                                                color: "#fff",
                                                fontSize: 10.5,
                                                fontWeight: 600,
                                                padding: "2px 7px",
                                                borderRadius: 4,
                                                whiteSpace: "nowrap",
                                                pointerEvents: "auto",
                                                boxShadow: "0 1px 4px rgba(0,0,0,0.3)",
                                            }}
                                        >
                                            <span>{"V\u00f9ng m\u1edd"} ({Math.round(bIntensity)}%)</span>
                                            <span
                                                onMouseDown={(e) => {
                                                    e.stopPropagation();
                                                    e.preventDefault();
                                                    setIsBlurSelected(false);
                                                }}
                                                title={"B\u1ecf ch\u1ecdn khung (v\u1eabn gi\u1eef hi\u1ec7u \u1ee9ng l\u00e0m m\u1edd)"}
                                                style={{
                                                    cursor: "pointer",
                                                    opacity: 0.9,
                                                    textDecoration: "underline",
                                                    fontWeight: 500,
                                                }}
                                            >
                                                {"B\u1ecf ch\u1ecdn"}
                                            </span>
                                        </div>

                                        {/* 4 Corner handles */}
                                        <div
                                            onMouseDown={(e) => handleBlurMouseDown(e, "resize-nw")}
                                            style={cornerStyle({ left: -6, top: -6, cursor: "nwse-resize" })}
                                        />
                                        <div
                                            onMouseDown={(e) => handleBlurMouseDown(e, "resize-ne")}
                                            style={cornerStyle({ right: -6, top: -6, cursor: "nesw-resize" })}
                                        />
                                        <div
                                            onMouseDown={(e) => handleBlurMouseDown(e, "resize-sw")}
                                            style={cornerStyle({ left: -6, bottom: -6, cursor: "nesw-resize" })}
                                        />
                                        <div
                                            onMouseDown={(e) => handleBlurMouseDown(e, "resize-se")}
                                            style={cornerStyle({ right: -6, bottom: -6, cursor: "nwse-resize" })}
                                        />

                                        {/* 4 Edge handles */}
                                        <div
                                            onMouseDown={(e) => handleBlurMouseDown(e, "resize-n")}
                                            style={edgeStyle({ left: "50%", top: -4, transform: "translateX(-50%)", width: 22, height: 7, cursor: "ns-resize" })}
                                        />
                                        <div
                                            onMouseDown={(e) => handleBlurMouseDown(e, "resize-s")}
                                            style={edgeStyle({ left: "50%", bottom: -4, transform: "translateX(-50%)", width: 22, height: 7, cursor: "ns-resize" })}
                                        />
                                        <div
                                            onMouseDown={(e) => handleBlurMouseDown(e, "resize-w")}
                                            style={edgeStyle({ top: "50%", left: -4, transform: "translateY(-50%)", width: 7, height: 22, cursor: "ew-resize" })}
                                        />
                                        <div
                                            onMouseDown={(e) => handleBlurMouseDown(e, "resize-e")}
                                            style={edgeStyle({ top: "50%", right: -4, transform: "translateY(-50%)", width: 7, height: 22, cursor: "ew-resize" })}
                                        />
                                    </>
                                )}
                            </div>
                        );
                    })()}

                    {/* ===== Logo overlay (drag/resize) ===== */}
                    {isEditingMode && logoMeta && effectiveRect && (
                        <div
                            onMouseDown={(e) => handleLogoMouseDown(e, "move")}
                            style={{
                                position: "absolute",
                                left: effectiveRect.left + logoMeta.x * effectiveRect.width,
                                top: effectiveRect.top + logoMeta.y * effectiveRect.height,
                                transform: "translate(-50%, -50%)",
                                width: `${logoMeta.width * effectiveRect.width}px`,
                                height: `${logoMeta.height * effectiveRect.height}px`,
                                cursor:
                                    dragging?.target === "logo" && dragging?.mode === "move"
                                        ? "grabbing"
                                        : "grab",
                                border: "2px dashed rgba(59, 108, 246, 0.7)",
                                zIndex: 11,
                                boxSizing: "border-box",
                            }}
                            title="Kéo để di chuyển logo"
                        >
                            <img
                                src={logoMeta.url}
                                alt="logo"
                                draggable={false}
                                style={{
                                    width: "100%",
                                    height: "100%",
                                    objectFit: "contain",
                                    pointerEvents: "none",
                                    userSelect: "none",
                                }}
                            />
                            {/* Resize handle góc phải-dưới */}
                            <div
                                onMouseDown={(e) => handleLogoMouseDown(e, "resize")}
                                title="Kéo để chỉnh kích thước logo"
                                style={{
                                    position: "absolute",
                                    right: -7,
                                    bottom: -7,
                                    width: 14,
                                    height: 14,
                                    background: "#fff",
                                    border: "2px solid #3b6cf6",
                                    borderRadius: "50%",
                                    cursor: "nwse-resize",
                                }}
                            />
                        </div>
                    )}

                    {/* ===== Subtitle live / sample preview ===== */}
                    {isEditingMode && cfg?.enabled && subtitleBoxStyle && (
                        <div
                            onMouseDown={(e) => handleSubMouseDown(e, subtitles.length > 0 ? showIndex : 0, "move")}
                            style={subtitleBoxStyle}
                            title="Kéo thả để di chuyển vị trí phụ đề · Kéo góc để thay đổi kích thước"
                        >
                            <span style={{ pointerEvents: "none", userSelect: "none" }}>
                                {subtitles.length > 0
                                    ? (activeSub?.text || "...")
                                    : "Sample subtitle text"}
                            </span>

                            {/* Resize handle bottom-right (box width + height) */}
                            <div
                                onMouseDown={(e) =>
                                    handleSubMouseDown(e, subtitles.length > 0 ? showIndex : 0, "resize-se")
                                }
                                title="Kéo để chỉnh kích thước nền"
                                style={{
                                    position: "absolute",
                                    right: -7,
                                    bottom: -7,
                                    width: 14,
                                    height: 14,
                                    background: "#fff",
                                    border: "2px solid #3b6cf6",
                                    borderRadius: "50%",
                                    cursor: "nwse-resize",
                                    zIndex: 11,
                                }}
                            />
                            {/* Resize handle right edge (font size only) */}
                            <div
                                onMouseDown={(e) =>
                                    handleSubMouseDown(e, subtitles.length > 0 ? showIndex : 0, "resize-font")
                                }
                                title="Kéo để chỉnh cỡ chữ"
                                style={{
                                    position: "absolute",
                                    right: -6,
                                    top: "50%",
                                    transform: "translateY(-50%)",
                                    width: 12,
                                    height: 12,
                                    background: "#3b6cf6",
                                    border: "2px solid #fff",
                                    borderRadius: 3,
                                    cursor: "ew-resize",
                                    zIndex: 11,
                                }}
                            />
                        </div>
                    )}

                    {/* ===== Text Boxes (tự do) ===== */}
                    {isEditingMode && effectiveRect && textBoxes.map((tb) => {
                        const tbLeft = effectiveRect.left + tb.x * effectiveRect.width;
                        const tbTop = effectiveRect.top + tb.y * effectiveRect.height;
                        const tbW = (tb.width ?? 0.25) * effectiveRect.width;
                        const tbH = (tb.height ?? 0.08) * effectiveRect.height;
                        const isSelected = selectedTextBoxId === tb.id;
                        const isEditing = editingTextBoxId === tb.id;

                        return (
                            <div
                                key={tb.id}
                                onMouseDown={(e) => handleTextBoxMouseDown(e, tb.id, "move")}
                                onDoubleClick={(e) => handleTextBoxDoubleClick(e, tb.id)}
                                title="Kéo để di chuyển · Double-click để sửa chữ"
                                style={{
                                    position: "absolute",
                                    left: tbLeft,
                                    top: tbTop,
                                    width: tbW,
                                    height: tbH,
                                    transform: "translate(-50%, -50%)",
                                    cursor: dragging?.id === tb.id && dragging?.mode === "move" ? "grabbing" : "grab",
                                    border: isSelected ? "2px dashed #f59e0b" : "2px dashed rgba(245,158,11,0.5)",
                                    borderRadius: 4,
                                    background: (() => {
                                        if (tb.showBg === false) return "transparent";
                                        const hex = tb.bgColor || "#000000";
                                        const op = tb.bgOpacity ?? 0.7;
                                        const r = parseInt(hex.slice(1, 3), 16);
                                        const g = parseInt(hex.slice(3, 5), 16);
                                        const b = parseInt(hex.slice(5, 7), 16);
                                        return `rgba(${r},${g},${b},${op})`;
                                    })(),
                                    zIndex: 12,
                                    boxSizing: "border-box",
                                    display: "flex",
                                    alignItems: "center",
                                    justifyContent: "center",
                                    overflow: "hidden",
                                }}
                            >
                                {isEditing ? (
                                    <textarea
                                        ref={editInputRef}
                                        value={tb.text}
                                        onChange={(e) =>
                                            setTextBoxes?.((prev) =>
                                                prev.map((t) => t.id === tb.id ? { ...t, text: e.target.value } : t)
                                            )
                                        }
                                        onBlur={commitTextEdit}
                                        onKeyDown={(e) => {
                                            if (e.key === "Escape") commitTextEdit();
                                            e.stopPropagation();
                                        }}
                                        style={{
                                            width: "100%",
                                            height: "100%",
                                            background: "transparent",
                                            border: "none",
                                            outline: "none",
                                            color: tb.color || "#ffffff",
                                            fontSize: `${tb.fontSize || 18}px`,
                                            fontFamily: tb.fontFamily || "Arial",
                                            fontWeight: 700,
                                            textAlign: "center",
                                            resize: "none",
                                            cursor: "text",
                                            padding: "4px 6px",
                                            boxSizing: "border-box",
                                        }}
                                        onClick={(e) => e.stopPropagation()}
                                        onMouseDown={(e) => e.stopPropagation()}
                                    />
                                ) : (
                                    <span
                                        style={{
                                            color: tb.color || "#ffffff",
                                            fontSize: `${tb.fontSize || 18}px`,
                                            fontFamily: tb.fontFamily || "Arial",
                                            fontWeight: 700,
                                            textShadow: "0 1px 4px rgba(0,0,0,0.8)",
                                            pointerEvents: "none",
                                            userSelect: "none",
                                            padding: "4px 6px",
                                            wordBreak: "break-word",
                                            textAlign: "center",
                                            lineHeight: 1.3,
                                        }}
                                    >
                                        {tb.text || "Text box"}
                                    </span>
                                )}

                                {/* Resize handle - bottom right */}
                                {isSelected && !isEditing && (
                                    <div
                                        onMouseDown={(e) => handleTextBoxMouseDown(e, tb.id, "resize")}
                                        title="Kéo để thay đổi kích thước"
                                        style={{
                                            position: "absolute",
                                            right: -7,
                                            bottom: -7,
                                            width: 14,
                                            height: 14,
                                            background: "#f59e0b",
                                            border: "2px solid #fff",
                                            borderRadius: "50%",
                                            cursor: "nwse-resize",
                                            zIndex: 13,
                                        }}
                                    />
                                )}

                                {/* Delete button */}
                                {isSelected && !isEditing && (
                                    <div
                                        onMouseDown={(e) => {
                                            e.stopPropagation();
                                            setTextBoxes?.((prev) => prev.filter((t) => t.id !== tb.id));
                                            setSelectedTextBoxId(null);
                                        }}
                                        title="Xóa text box"
                                        style={{
                                            position: "absolute",
                                            right: -7,
                                            top: -7,
                                            width: 16,
                                            height: 16,
                                            background: "#ef4444",
                                            border: "2px solid #fff",
                                            borderRadius: "50%",
                                            cursor: "pointer",
                                            zIndex: 13,
                                            display: "flex",
                                            alignItems: "center",
                                            justifyContent: "center",
                                            fontSize: 10,
                                            color: "#fff",
                                            fontWeight: 700,
                                            lineHeight: 1,
                                        }}
                                    >
                                        ×
                                    </div>
                                )}
                            </div>
                        );
                    })}
                </div>
            ) : (
                <div
                    className={`preview-empty ${isLandscape ? "preview-empty-16-9" : ""}`}
                    style={{ aspectRatio: effectiveAspectRatio, position: "relative" }}
                    onClick={() => fileRef.current?.click()}
                >
                    <div style={{ textAlign: "center", cursor: "pointer" }}>
                        <Upload size={28} style={{ marginBottom: 10 }} />
                        {hasRemoteSourceUrl ? (
                            <>
                                <div style={{ fontWeight: 600, color: "#facc15" }}>
                                    Link nguồn đã nhập, nhưng trình duyệt không phát preview gốc.
                                </div>
                                <div style={{ marginTop: 8, color: "#cbd5e1", fontSize: 13, maxWidth: 260, marginLeft: "auto", marginRight: "auto" }}>
                                    Backend sẽ tải video từ URL này khi bạn nhấn "Lưu & Xuất video".
                                </div>
                                <a
                                    href={sourceVideoUrl}
                                    target="_blank"
                                    rel="noreferrer"
                                    style={{ marginTop: 12, display: "inline-block", color: "#60a5fa", textDecoration: "underline" }}
                                >
                                    Mở link gốc
                                </a>
                            </>
                        ) : (
                            <>
                                <div style={{ fontWeight: 600, color: "#dde2f0" }}>
                                    Click để upload video
                                </div>
                                <div style={{ marginTop: 6, fontSize: 12 }}>
                                    Định dạng: MP4 / MOV / WebM
                                </div>
                            </>
                        )}
                    </div>
                </div>
            )}

            {jobStatus && (
                <div className="job-status">
                    <div style={{ marginBottom: 4 }}>
                        {jobStatus} {jobProgress ? `(${jobProgress}%)` : ""}
                    </div>
                    <div
                        style={{
                            height: 6,
                            borderRadius: 999,
                            background: "#e5e7eb",
                            overflow: "hidden",
                        }}
                    >
                        <div
                            style={{
                                width: `${jobProgress || 0}%`,
                                height: "100%",
                                background: "var(--primary)",
                                transition: "width 0.3s",
                            }}
                        />
                    </div>
                </div>
            )}

            {finalUrl && (
                <div style={{ marginTop: 12, display: "flex", gap: 8 }}>
                    <a
                        href={finalUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="btn btn-primary"
                        style={{ flex: 1 }}
                        download
                    >
                        <Download size={14} /> Tải video đã xuất
                    </a>
                    <button
                        type="button"
                        className="btn btn-outline"
                        onClick={() => fileRef.current?.click()}
                    >
                        <Upload size={14} /> Video mới
                    </button>
                </div>
            )}
        </div>
    );
}