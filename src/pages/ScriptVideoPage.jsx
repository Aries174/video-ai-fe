import { useState, useRef, useEffect } from "react";
import ScriptInput from "../components/script-video/ScriptInput";
import Storyboard from "../components/script-video/Storyboard";
import ValidationModal from "../components/script-video/ValidationModal";
import RenderModal from "../components/script-video/RenderModal";
import FinalVideoResult from "../components/script-video/FinalVideoResult";
import {
  analyzeScript,
  getProjectApi,
  startAutoGenerateApi,
  cancelAutoGenerateApi,
  updateSceneApi,
  updateCharacterApi,
  generateSceneImageApi,
  uploadSceneImageApi,
  generateSceneVoiceApi,
  renderVideoApi,
  getRenderJobApi,
} from "../api";

export default function ScriptVideoPage() {
  // Page state: "script_input" | "storyboard" | "render_result"
  const [pageState, setPageState] = useState("script_input");

  // State 1: Script & Settings
  const [scriptText, setScriptText] = useState("");
  const [settings, setSettings] = useState({
    language: "en",
    voiceId: "en-US-Adam",
    voiceLocale: "en-US",
    voiceGender: "male",
    speechRate: 1.0,
    visualStyle: "Cinematic Realistic",
    aspectRatio: "16:9",
    durationTarget: "auto",
    sceneCountMode: "auto",
    customSceneCount: 6,
    characterConsistency: true,
    pipelineMode: "stream",
  });

  // Analysis state
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisStage, setAnalysisStage] = useState(1);

  // State 2: Storyboard state
  const [project, setProject] = useState(null);
  const [characters, setCharacters] = useState([]);
  const [scenes, setScenes] = useState([]);
  const [autoGen, setAutoGen] = useState(null);

  // Batch generation states
  const [isBatchGeneratingImages, setIsBatchGeneratingImages] = useState(false);
  const [batchImagesProgress, setBatchImagesProgress] = useState({ current: 0, total: 0 });

  const [isBatchGeneratingVoices, setIsBatchGeneratingVoices] = useState(false);
  const [batchVoicesProgress, setBatchVoicesProgress] = useState({ current: 0, total: 0 });

  // Validation modal state
  const [isValidationOpen, setIsValidationOpen] = useState(false);
  const [missingImagesList, setMissingImagesList] = useState([]);
  const [missingVoicesList, setMissingVoicesList] = useState([]);

  // State 3: Render & Result state
  const [isRendering, setIsRendering] = useState(false);
  const [renderProgress, setRenderProgress] = useState(0);
  const [renderStage, setRenderStage] = useState("Chuẩn bị dữ liệu");
  const [renderError, setRenderError] = useState(null);
  const [renderResult, setRenderResult] = useState(null);

  // Voice mapping helper
  const getVoiceId = () => {
    const isEn = (settings.language || "en") === "en";
    if (settings.voiceId) {
      const isVoiceEn = settings.voiceId.startsWith("en-");
      if ((isEn && isVoiceEn) || (!isEn && !isVoiceEn)) {
        return settings.voiceId;
      }
    }
    if (settings.voiceGender === "male") {
      return isEn ? "en-US-Adam" : "vi-VN-NamMinhNeural";
    }
    return isEn ? "en-US-JennyNeural" : "vi-VN-HoaiMyNeural";
  };

  const handleToggleCharacterConsistency = (val) => {
    setSettings((prev) => ({
      ...prev,
      characterConsistency: typeof val === "boolean" ? val : !prev.characterConsistency,
    }));
  };

  // ===== Handlers =====

  // 1. Analyze Script
  const handleAnalyze = async (forceFresh = false) => {
    if (!scriptText.trim() || isAnalyzing) return;

    // Only force fresh if explicitly passed as boolean true (guards against React onClick event objects)
    const isForceFresh = typeof forceFresh === "boolean" ? forceFresh : false;

    // Reset old project and scenes state completely before analyzing new script
    setProject(null);
    setCharacters([]);
    setScenes([]);
    setRenderResult(null);

    setIsAnalyzing(true);
    setAnalysisStage(1);

    // Progression timer for loading UI
    const timer1 = setTimeout(() => setAnalysisStage(2), 500);
    const timer2 = setTimeout(() => setAnalysisStage(3), 1200);
    const timer3 = setTimeout(() => setAnalysisStage(4), 2000);

    try {
      const activeVoice = settings.voiceId || getVoiceId();
      const payload = {
        script: scriptText,
        language: settings.language || "en",
        voice: activeVoice,
        voiceId: activeVoice,
        speechRate: settings.speechRate,
        visualStyle: settings.visualStyle,
        aspectRatio: settings.aspectRatio,
        durationTarget: settings.durationTarget,
        sceneCountMode: settings.sceneCountMode,
        customSceneCount: settings.sceneCountMode === "custom" ? settings.customSceneCount : null,
        characterConsistency: settings.characterConsistency,
        forceFresh: isForceFresh,
      };

      const data = await analyzeScript(payload);
      setAnalysisStage(5);

      setProject({ projectId: data.projectId, title: data.title, baseSeed: data.baseSeed });
      setCharacters(data.characters || []);

      // Guarantee each scene has a strictly unique sequential ID (prevents React duplicate key collisions)
      const seenIds = new Set();
      const sanitizedScenes = (data.scenes || []).map((s, idx) => {
        const uniqueId = s.id && !seenIds.has(s.id) ? s.id : `SCENE_${String(idx + 1).padStart(3, "0")}`;
        seenIds.add(uniqueId);
        return {
          ...s,
          id: uniqueId,
          order: idx + 1,
        };
      });
      setScenes(sanitizedScenes);

      if (data.autoGen) {
        setAutoGen(data.autoGen);
      }

      setTimeout(() => {
        setIsAnalyzing(false);
        setPageState("storyboard");
        startAutoGenerateApi(data.projectId, {
          pipeline_mode: settings.pipelineMode || "stream",
          batch_size: 2,
        }).catch((e) => console.warn("Auto-generate start error:", e));
      }, 350);
    } catch (err) {
      console.error(err);
      const errMsg = err.message || String(err);
      if (errMsg.includes("đang được xử lý")) {
        alert("Kịch bản này hiện đang được xử lý trong một tiến trình khác. Vui lòng chờ vài giây rồi kiểm tra lại.");
      } else {
        alert(`Phân tích kịch bản thất bại: ${errMsg}`);
      }
      setIsAnalyzing(false);
    } finally {
      clearTimeout(timer1);
      clearTimeout(timer2);
      clearTimeout(timer3);
    }
  };

  // Polling project autoGen status when in storyboard
  useEffect(() => {
    if (pageState !== "storyboard" || !project?.projectId) return;

    let isSubscribed = true;
    const pollInterval = setInterval(async () => {
      try {
        const projData = await getProjectApi(project.projectId);
        if (!isSubscribed || !projData) return;

        if (projData.autoGen) {
          setAutoGen(projData.autoGen);
        }

        if (projData.scenes && Array.isArray(projData.scenes)) {
          setScenes((prevScenes) => {
            const serverScenesMap = new Map(projData.scenes.map((s) => [s.id, s]));
            return prevScenes.map((clientScene) => {
              const serverScene = serverScenesMap.get(clientScene.id);
              if (!serverScene) return clientScene;
              const nextScene = { ...clientScene };
              if (serverScene.imageStatus && serverScene.imageStatus !== clientScene.imageStatus) {
                nextScene.imageStatus = serverScene.imageStatus;
              }
              if (serverScene.imageUrl && serverScene.imageUrl !== clientScene.imageUrl) {
                nextScene.imageUrl = serverScene.imageUrl;
              }
              if (serverScene.voiceStatus && serverScene.voiceStatus !== clientScene.voiceStatus) {
                nextScene.voiceStatus = serverScene.voiceStatus;
              }
              if (serverScene.voiceUrl && serverScene.voiceUrl !== clientScene.voiceUrl) {
                nextScene.voiceUrl = serverScene.voiceUrl;
              }
              if (serverScene.visual_prompt && !clientScene.promptGenerated) {
                nextScene.visual_prompt = serverScene.visual_prompt;
                nextScene.imagePrompt = serverScene.visual_prompt;
                nextScene.camera_shot = serverScene.camera_shot;
                nextScene.promptGenerated = serverScene.promptGenerated;
              }
              return nextScene;
            });
          });
        }

        if (projData.characters && Array.isArray(projData.characters) && projData.characters.length > 0) {
          setCharacters(projData.characters);
        }
      } catch (err) {
        console.warn("Poll project status error:", err);
      }
    }, 2000);

    return () => {
      isSubscribed = false;
      clearInterval(pollInterval);
    };
  }, [pageState, project?.projectId]);

  const handleStartAutoGenerate = async (mode = null) => {
    if (!project?.projectId) return;
    const effMode = mode || settings.pipelineMode || "stream";
    try {
      await startAutoGenerateApi(project.projectId, {
        pipeline_mode: effMode,
        batch_size: 2,
      });
      setAutoGen((prev) => ({
        ...(prev || {}),
        status: "running",
        currentStep: "Đang khởi động tiến trình tạo ảnh...",
      }));
    } catch (err) {
      console.error("Start auto generate failed:", err);
      alert("Không thể bắt đầu tạo tự động: " + err.message);
    }
  };

  const handleCancelAutoGenerate = async () => {
    if (!project?.projectId) return;
    try {
      await cancelAutoGenerateApi(project.projectId);
      setAutoGen((prev) => ({
        ...(prev || {}),
        status: "cancelled",
        currentStep: "Đã dừng tiến trình theo yêu cầu.",
      }));
    } catch (err) {
      console.error("Cancel auto generate failed:", err);
    }
  };

  // 2. Update Scene
  const handleUpdateScene = (sceneId, updates) => {
    setScenes((prev) =>
      prev.map((s) => {
        if (s.id !== sceneId) return s;
        const updated = { ...s, ...updates };
        // If narration changed, flag voice as needs regeneration
        if (updates.narration !== undefined && updates.narration !== s.narration) {
          updated.voiceStatus = "needs_regeneration";
        }
        return updated;
      })
    );

    if (project?.projectId) {
      updateSceneApi(project.projectId, sceneId, updates).catch(console.error);
    }
  };

  // 3. Update Character
  const handleUpdateCharacter = (charId, updates) => {
    setCharacters((prev) =>
      prev.map((c) => (c.id === charId ? { ...c, ...updates } : c))
    );
    if (project?.projectId) {
      updateCharacterApi(project.projectId, charId, updates).catch(console.error);
    }
  };

  // 4. Generate Single Image
  const handleGenerateImage = async (sceneId) => {
    const scene = scenes.find((s) => s.id === sceneId);
    if (!scene || !project?.projectId) return;

    setScenes((prev) =>
      prev.map((s) => (s.id === sceneId ? { ...s, imageStatus: "generating", imageError: null } : s))
    );

    try {
      const res = await generateSceneImageApi(sceneId, {
        projectId: project.projectId,
        prompt: scene.imagePrompt || scene.visual_prompt || scene.narration,
        negativePrompt: scene.negativePrompt || scene.negative_prompt,
        visualStyle: settings.visualStyle,
        aspectRatio: settings.aspectRatio,
        characterConsistency: settings.characterConsistency,
      });

      setScenes((prev) =>
        prev.map((s) =>
          s.id === sceneId
            ? { ...s, imageUrl: res.imageUrl, imageStatus: "ready", imageError: null, staleImage: false }
            : s
        )
      );
    } catch (err) {
      console.error(err);
      setScenes((prev) =>
        prev.map((s) =>
          s.id === sceneId ? { ...s, imageStatus: "error", imageError: err.message } : s
        )
      );
    }
  };

  // 5. Upload Custom Image
  const handleUploadImage = async (sceneId, file) => {
    if (!project?.projectId || !file) return;

    setScenes((prev) =>
      prev.map((s) => (s.id === sceneId ? { ...s, imageStatus: "generating", imageError: null } : s))
    );

    try {
      const res = await uploadSceneImageApi(sceneId, project.projectId, file);
      setScenes((prev) =>
        prev.map((s) =>
          s.id === sceneId
            ? { ...s, imageUrl: res.imageUrl, imageStatus: "ready", imageError: null }
            : s
        )
      );
    } catch (err) {
      console.error(err);
      setScenes((prev) =>
        prev.map((s) =>
          s.id === sceneId ? { ...s, imageStatus: "error", imageError: err.message } : s
        )
      );
    }
  };

  // 6. Generate Single Voice
  const handleGenerateVoice = async (sceneId) => {
    const scene = scenes.find((s) => s.id === sceneId);
    if (!scene || !project?.projectId) return;

    setScenes((prev) =>
      prev.map((s) => (s.id === sceneId ? { ...s, voiceStatus: "generating", voiceError: null } : s))
    );

    try {
      const voiceToUse = scene.voiceId || settings.voiceId || getVoiceId();
      const res = await generateSceneVoiceApi(sceneId, {
        projectId: project.projectId,
        narration: scene.narration,
        voice: voiceToUse,
        voiceId: voiceToUse,
        speechRate: settings.speechRate,
      });

      setScenes((prev) =>
        prev.map((s) =>
          s.id === sceneId
            ? {
                ...s,
                voiceUrl: res.voiceUrl,
                voiceStatus: "ready",
                duration: res.duration || s.duration,
                voiceError: null,
              }
            : s
        )
      );
    } catch (err) {
      console.error(err);
      setScenes((prev) =>
        prev.map((s) =>
          s.id === sceneId ? { ...s, voiceStatus: "error", voiceError: err.message } : s
        )
      );
    }
  };

  // 7. Generate All Images (Batch)
  const handleGenerateAllImages = async () => {
    if (!project?.projectId || isBatchGeneratingImages) return;
    setIsBatchGeneratingImages(true);
    setBatchImagesProgress({ current: 0, total: scenes.length });

    for (let i = 0; i < scenes.length; i++) {
      const s = scenes[i];
      // Skip if already ready and not marked stale
      if (s.imageStatus === "ready" && s.imageUrl && !s.staleImage) {
        setBatchImagesProgress({ current: i + 1, total: scenes.length });
        continue;
      }

      setScenes((prev) =>
        prev.map((item) => (item.id === s.id ? { ...item, imageStatus: "generating", imageError: null } : item))
      );

      let generatedOk = false;
      let lastErr = null;
      for (let attempt = 0; attempt < 2; attempt++) {
        try {
          const res = await generateSceneImageApi(s.id, {
            projectId: project.projectId,
            prompt: s.imagePrompt || s.visual_prompt || s.narration,
            negativePrompt: s.negativePrompt || s.negative_prompt,
            visualStyle: settings.visualStyle,
            aspectRatio: settings.aspectRatio,
            characterConsistency: settings.characterConsistency,
          });

          setScenes((prev) =>
            prev.map((item) =>
              item.id === s.id
                ? { ...item, imageUrl: res.imageUrl, imageStatus: "ready", imageError: null, staleImage: false }
                : item
            )
          );
          generatedOk = true;
          break;
        } catch (err) {
          lastErr = err;
          if (attempt === 0) {
            console.warn(`Generate image for scene ${s.id} attempt 1 failed, retrying in 2.5s...`, err);
            await new Promise((r) => setTimeout(r, 2500));
          }
        }
      }

      if (!generatedOk) {
        console.error(`Generate image for scene ${s.id} failed after retry:`, lastErr);
        setScenes((prev) =>
          prev.map((item) =>
            item.id === s.id ? { ...item, imageStatus: "error", imageError: lastErr?.message || "Lỗi mạng" } : item
          )
        );
      }

      setBatchImagesProgress({ current: i + 1, total: scenes.length });
      if (i < scenes.length - 1) {
        await new Promise((r) => setTimeout(r, 2500));
      }
    }

    setIsBatchGeneratingImages(false);
  };

  // 8. Generate All Voices (Batch)
  const handleGenerateAllVoices = async () => {
    if (!project?.projectId || isBatchGeneratingVoices) return;
    setIsBatchGeneratingVoices(true);
    setBatchVoicesProgress({ current: 0, total: scenes.length });

    for (let i = 0; i < scenes.length; i++) {
      const s = scenes[i];
      // Skip if ready and not needing regeneration
      if (s.voiceStatus === "ready" && s.voiceUrl) {
        setBatchVoicesProgress({ current: i + 1, total: scenes.length });
        continue;
      }

      setScenes((prev) =>
        prev.map((item) => (item.id === s.id ? { ...item, voiceStatus: "generating" } : item))
      );

      try {
        const voiceToUse = s.voiceId || settings.voiceId || getVoiceId();
        const res = await generateSceneVoiceApi(s.id, {
          projectId: project.projectId,
          narration: s.narration,
          voice: voiceToUse,
          voiceId: voiceToUse,
          speechRate: settings.speechRate,
        });

        setScenes((prev) =>
          prev.map((item) =>
            item.id === s.id
              ? {
                  ...item,
                  voiceUrl: res.voiceUrl,
                  voiceStatus: "ready",
                  duration: res.duration || item.duration,
                  voiceError: null,
                }
              : item
          )
        );
      } catch (err) {
        console.error(`Generate voice for scene ${s.id} failed:`, err);
        setScenes((prev) =>
          prev.map((item) =>
            item.id === s.id ? { ...item, voiceStatus: "error", voiceError: err.message } : item
          )
        );
      }

      setBatchVoicesProgress({ current: i + 1, total: scenes.length });
    }

    setIsBatchGeneratingVoices(false);
  };

  // Reorder & Duplicate & Delete
  const handleMoveUp = (index) => {
    if (index <= 0) return;
    setScenes((prev) => {
      const clone = [...prev];
      const temp = clone[index - 1];
      clone[index - 1] = clone[index];
      clone[index] = temp;
      return clone.map((s, idx) => ({ ...s, order: idx + 1 }));
    });
  };

  const handleMoveDown = (index) => {
    if (index >= scenes.length - 1) return;
    setScenes((prev) => {
      const clone = [...prev];
      const temp = clone[index + 1];
      clone[index + 1] = clone[index];
      clone[index] = temp;
      return clone.map((s, idx) => ({ ...s, order: idx + 1 }));
    });
  };

  const handleDuplicateScene = (sceneId) => {
    const idx = scenes.findIndex((s) => s.id === sceneId);
    if (idx === -1) return;
    const original = scenes[idx];
    const newScene = {
      ...original,
      id: `SCENE_${Date.now().toString().slice(-4)}`,
      order: idx + 2,
    };
    setScenes((prev) => {
      const clone = [...prev];
      clone.splice(idx + 1, 0, newScene);
      return clone.map((s, i) => ({ ...s, order: i + 1 }));
    });
  };

  const handleDeleteScene = (sceneId) => {
    if (scenes.length <= 1) {
      alert("Cần giữ lại ít nhất 1 phân cảnh trong storyboard.");
      return;
    }
    setScenes((prev) => {
      const filtered = prev.filter((s) => s.id !== sceneId);
      return filtered.map((s, i) => ({ ...s, order: i + 1 }));
    });
  };

  // 9. Validation & Create Video
  const handleCreateVideo = () => {
    const missingImgs = scenes.filter((s) => !s.imageUrl || s.imageStatus !== "ready");
    const missingVcs = scenes.filter((s) => !s.voiceUrl || s.voiceStatus !== "ready");

    if (missingImgs.length > 0 || missingVcs.length > 0) {
      setMissingImagesList(missingImgs);
      setMissingVoicesList(missingVcs);
      setIsValidationOpen(true);
      return;
    }

    executeRender();
  };

  const handleFixMissing = async () => {
    setIsValidationOpen(false);
    if (missingImagesList.length > 0) {
      handleGenerateAllImages();
    }
    if (missingVoicesList.length > 0) {
      handleGenerateAllVoices();
    }
  };

  // 10. Execute Video Rendering
  const executeRender = async () => {
    if (!project?.projectId) return;
    setIsRendering(true);
    setRenderProgress(5);
    setRenderStage("Chuẩn bị dữ liệu và thư mục");
    setRenderError(null);

    try {
      const renderRes = await renderVideoApi({
        projectId: project.projectId,
        title: project.title,
        aspectRatio: settings.aspectRatio,
        scenes,
      });

      const jobId = renderRes.jobId;

      // Poll render job progress
      const pollTimer = setInterval(async () => {
        try {
          const job = await getRenderJobApi(jobId);
          setRenderProgress(job.progress || 10);
          setRenderStage(job.stage || "Đang xử lý...");

          if (job.status === "completed") {
            clearInterval(pollTimer);
            setRenderResult(job);
            setIsRendering(false);
            setPageState("render_result");
          } else if (job.status === "failed") {
            clearInterval(pollTimer);
            setRenderError(job.error || "Quá trình ghép video thất bại.");
          }
        } catch (err) {
          console.error("Poll render job error:", err);
        }
      }, 1200);
    } catch (err) {
      console.error(err);
      setRenderError(err.message || "Không thể khởi tạo tiến trình tạo video.");
    }
  };

  return (
    <div className="script-video-page-wrapper">
      {/* STATE 1: Script Input */}
      {pageState === "script_input" && (
        <ScriptInput
          scriptText={scriptText}
          setScriptText={setScriptText}
          settings={settings}
          setSettings={setSettings}
          onAnalyze={handleAnalyze}
          isAnalyzing={isAnalyzing}
          analysisStage={analysisStage}
        />
      )}

      {/* STATE 2: Storyboard Editor */}
      {pageState === "storyboard" && (
        <Storyboard
          project={project}
          scenes={scenes}
          characters={characters}
          onBackToScript={() => setPageState("script_input")}
          onUpdateScene={handleUpdateScene}
          onUpdateCharacter={handleUpdateCharacter}
          onGenerateImage={handleGenerateImage}
          onUploadImage={handleUploadImage}
          onGenerateVoice={handleGenerateVoice}
          onGenerateAllImages={handleGenerateAllImages}
          onGenerateAllVoices={handleGenerateAllVoices}
          onMoveUp={handleMoveUp}
          onMoveDown={handleMoveDown}
          onDuplicateScene={handleDuplicateScene}
          onDeleteScene={handleDeleteScene}
          onCreateVideo={handleCreateVideo}
          isBatchGeneratingImages={isBatchGeneratingImages}
          batchImagesProgress={batchImagesProgress}
          isBatchGeneratingVoices={isBatchGeneratingVoices}
          batchVoicesProgress={batchVoicesProgress}
          characterConsistency={settings.characterConsistency}
          onToggleCharacterConsistency={handleToggleCharacterConsistency}
          autoGen={autoGen}
          onStartAutoGenerate={handleStartAutoGenerate}
          onCancelAutoGenerate={handleCancelAutoGenerate}
        />
      )}

      {/* STATE 3: Final Video Result */}
      {pageState === "render_result" && renderResult && (
        <FinalVideoResult
          videoUrl={renderResult.videoUrl}
          jobId={renderResult.jobId}
          duration={renderResult.duration}
          resolution={renderResult.resolution}
          fileSize={renderResult.fileSize}
          title={project?.title}
          onBackToStoryboard={() => setPageState("storyboard")}
          onReRender={handleCreateVideo}
        />
      )}

      {/* Validation Modal */}
      <ValidationModal
        isOpen={isValidationOpen}
        onClose={() => setIsValidationOpen(false)}
        missingImages={missingImagesList}
        missingVoices={missingVoicesList}
        onFixMissing={handleFixMissing}
      />

      {/* Render Modal */}
      <RenderModal
        isOpen={isRendering}
        progress={renderProgress}
        stage={renderStage}
        error={renderError}
        onCancel={() => setIsRendering(false)}
      />
    </div>
  );
}
