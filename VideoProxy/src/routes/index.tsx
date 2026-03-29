import { createFileRoute } from "@tanstack/react-router";
import {
  Ellipsis,
  Pause,
  Play,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
} from "lucide-react";
import {
  type CSSProperties,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { SOURCE_WEB_CONFIGS } from "../sources/web-config";

export const Route = createFileRoute("/")({
  component: HomePage,
});

function HomePage() {
  const [sourceId, setSourceId] = useState(
    SOURCE_WEB_CONFIGS[0]?.id ?? "anime1",
  );
  const [inputValues, setInputValues] = useState<Record<string, string>>({
    curl: "",
  });
  const [activeSourceId, setActiveSourceId] = useState("");
  const [activeProxyUrl, setActiveProxyUrl] = useState("");
  const [vidstackReady, setVidstackReady] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [isChecking, setIsChecking] = useState(false);
  const [isReady, setIsReady] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [duration, setDuration] = useState(0);
  const [currentTime, setCurrentTime] = useState(0);
  const [previewProgress, setPreviewProgress] = useState<number | null>(null);
  const [isSeeking, setIsSeeking] = useState(false);
  const [playerKey, setPlayerKey] = useState(0);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const previewProgressRef = useRef<number | null>(null);

  const sourceConfig = useMemo(
    () =>
      SOURCE_WEB_CONFIGS.find((source) => source.id === sourceId) ??
      SOURCE_WEB_CONFIGS[0],
    [sourceId],
  );

  const createInputStateBySourceId = (nextSourceId: string) => {
    const config =
      SOURCE_WEB_CONFIGS.find((source) => source.id === nextSourceId) ??
      SOURCE_WEB_CONFIGS[0];
    if (!config) {
      return { curl: "" };
    }
    return Object.fromEntries(config.fields.map((field) => [field.name, ""]));
  };

  const proxyUrl = activeProxyUrl || null;
  const isVidstackMode = activeSourceId === "moovie";

  useEffect(() => {
    previewProgressRef.current = previewProgress;
  }, [previewProgress]);

  useEffect(() => {
    if (!isVidstackMode || !activeProxyUrl) {
      setVidstackReady(false);
      return;
    }

    let cancelled = false;

    const loadVidstack = async () => {
      await Promise.all([
        import("vidstack/styles/base.css"),
        import("vidstack/styles/community-skin/video.css"),
        import("vidstack/styles/defaults.css"),
        import("vidstack/define/media-player"),
        import("vidstack/define/media-community-skin"),
      ]);
      if (!cancelled) {
        setVidstackReady(true);
      }
    };

    void loadVidstack();

    return () => {
      cancelled = true;
    };
  }, [activeProxyUrl, isVidstackMode]);

  useEffect(() => {
    if (isVidstackMode) {
      return;
    }

    const video = videoRef.current;
    if (!video) {
      return;
    }

    const handleLoadedData = () => {
      setIsReady(true);
      setDuration(Number.isFinite(video.duration) ? video.duration : 0);
    };

    const handleDurationChange = () => {
      setDuration(Number.isFinite(video.duration) ? video.duration : 0);
    };

    const handleTimeUpdate = () => {
      if (previewProgressRef.current !== null) {
        return;
      }
      setCurrentTime(video.currentTime);
    };

    const handlePlay = () => setIsPlaying(true);
    const handlePause = () => setIsPlaying(false);
    const handleVolumeChange = () =>
      setIsMuted(video.muted || video.volume === 0);
    const handleSeeking = () => setIsSeeking(true);
    const handleSeeked = () => {
      setIsSeeking(false);
      setPreviewProgress(null);
      setCurrentTime(video.currentTime);
    };

    video.addEventListener("loadeddata", handleLoadedData);
    video.addEventListener("durationchange", handleDurationChange);
    video.addEventListener("timeupdate", handleTimeUpdate);
    video.addEventListener("play", handlePlay);
    video.addEventListener("pause", handlePause);
    video.addEventListener("volumechange", handleVolumeChange);
    video.addEventListener("seeking", handleSeeking);
    video.addEventListener("seeked", handleSeeked);

    return () => {
      video.removeEventListener("loadeddata", handleLoadedData);
      video.removeEventListener("durationchange", handleDurationChange);
      video.removeEventListener("timeupdate", handleTimeUpdate);
      video.removeEventListener("play", handlePlay);
      video.removeEventListener("pause", handlePause);
      video.removeEventListener("volumechange", handleVolumeChange);
      video.removeEventListener("seeking", handleSeeking);
      video.removeEventListener("seeked", handleSeeked);
    };
  }, [activeProxyUrl, isVidstackMode, playerKey]);

  const progress = duration > 0 ? (currentTime / duration) * 100 : 0;
  const displayProgress = previewProgress ?? progress;

  const togglePlayback = async () => {
    const video = videoRef.current;
    if (!video) {
      return;
    }
    if (video.paused) {
      await video.play();
      return;
    }
    video.pause();
  };

  const seekBy = (seconds: number) => {
    const video = videoRef.current;
    if (!video) {
      return;
    }
    video.currentTime = Math.min(
      Math.max(video.currentTime + seconds, 0),
      duration || video.currentTime + seconds,
    );
  };

  const toggleMute = () => {
    const video = videoRef.current;
    if (!video) {
      return;
    }
    video.muted = !video.muted;
  };

  const onSeek = (value: string) => {
    const video = videoRef.current;
    if (!video) {
      return;
    }
    const nextProgress = Number(value);
    if (Number.isNaN(nextProgress) || duration <= 0) {
      return;
    }
    const nextTime = (nextProgress / 100) * duration;
    setPreviewProgress(nextProgress);
    setCurrentTime(nextTime);
    video.currentTime = nextTime;
  };

  const finishSeekPreview = () => {
    if (!isSeeking) {
      setPreviewProgress(null);
    }
  };

  const formatTime = (timeInSeconds: number) => {
    if (!Number.isFinite(timeInSeconds)) {
      return "0:00";
    }
    const totalSeconds = Math.max(0, Math.floor(timeInSeconds));
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    return `${minutes}:${seconds.toString().padStart(2, "0")}`;
  };

  const resetPlayerState = () => {
    setIsReady(false);
    setIsPlaying(false);
    setDuration(0);
    setCurrentTime(0);
    setPreviewProgress(null);
    setIsSeeking(false);
    setVidstackReady(false);
  };

  const resetOnSourceChange = (nextSourceId: string) => {
    setSourceId(nextSourceId);
    setInputValues(createInputStateBySourceId(nextSourceId));
    setSubmitError("");
    setIsChecking(false);
    resetPlayerState();
    setActiveSourceId("");
    setActiveProxyUrl("");
    setPlayerKey((value) => value + 1);
  };

  return (
    <main className="page">
      <section className="panel">
        <h1>MyCineMax</h1>
        <p>Proxy Video Player UI · Lucide Controls</p>

        <form
          className="controls"
          onSubmit={async (event) => {
            event.preventDefault();
            setSubmitError("");
            const payload = Object.fromEntries(
              sourceConfig.fields.map((field) => [
                field.name,
                inputValues[field.name] ?? "",
              ]),
            );

            setIsChecking(true);

            try {
              const response = await fetch(`/api/proxy/${sourceId}`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ payload }),
              });

              if (!response.ok) {
                const headerErrorRaw = response.headers.get("x-proxy-error");
                let headerError = headerErrorRaw;
                if (headerErrorRaw) {
                  try {
                    headerError = decodeURIComponent(headerErrorRaw);
                  } catch {
                    headerError = headerErrorRaw;
                  }
                }
                const body = (await response.json().catch(() => null)) as {
                  error?: string;
                } | null;
                setSubmitError(
                  headerError ??
                    body?.error ??
                    "播放地址校验失败，请检查参数后重试。",
                );
                return;
              }

              const body = (await response.json().catch(() => null)) as {
                proxyUrl?: string;
              } | null;
              const nextProxyUrl = body?.proxyUrl?.trim();
              if (!nextProxyUrl) {
                setSubmitError("解析成功但未返回可播放代理地址。");
                return;
              }

              resetPlayerState();
              setActiveSourceId(sourceId);
              setActiveProxyUrl(nextProxyUrl);
              setPlayerKey((value) => value + 1);
            } catch (error) {
              setSubmitError(
                error instanceof Error
                  ? error.message
                  : "网络错误，无法校验播放地址。",
              );
            } finally {
              setIsChecking(false);
            }
          }}
        >
          <label className="source-label" htmlFor="source-selector">
            视频源站
          </label>
          <select
            id="source-selector"
            className="source-select"
            value={sourceId}
            onChange={(event) => {
              resetOnSourceChange(event.target.value);
            }}
          >
            {SOURCE_WEB_CONFIGS.map((source) => (
              <option key={source.id} value={source.id}>
                {source.name}
              </option>
            ))}
          </select>
          <p className="source-desc">{sourceConfig.description}</p>
          {sourceConfig.fields.map((field) => (
            <label key={field.name} className="field-block">
              <span className="field-label">{field.label}</span>
              {field.type === "textarea" ? (
                <textarea
                  value={inputValues[field.name] ?? ""}
                  onChange={(event) =>
                    setInputValues((prev) => ({
                      ...prev,
                      [field.name]: event.target.value,
                    }))
                  }
                  className="curl-input"
                  placeholder={field.placeholder}
                  required={field.required}
                  rows={field.rows}
                />
              ) : (
                <input
                  type="text"
                  value={inputValues[field.name] ?? ""}
                  onChange={(event) =>
                    setInputValues((prev) => ({
                      ...prev,
                      [field.name]: event.target.value,
                    }))
                  }
                  placeholder={field.placeholder}
                  required={field.required}
                />
              )}
            </label>
          ))}
          <button type="submit" disabled={isChecking}>
            {isChecking ? "校验中..." : "加载视频"}
          </button>
        </form>

        {submitError ? <p className="error">{submitError}</p> : null}
        <p className="hint">当前代理地址: {proxyUrl ?? "未加载"}</p>
      </section>

      <section className={`player-wrap ${isVidstackMode ? "is-vidstack" : ""}`}>
        <div className="player-frame">
          {isVidstackMode ? (
            vidstackReady && proxyUrl ? (
              <media-player
                key={playerKey}
                className="player-video"
                title="MyCineMax Player"
                src={proxyUrl}
                crossorigin="anonymous"
                playsinline
                load="visible"
              >
                <media-outlet />
                <media-community-skin />
              </media-player>
            ) : null
          ) : (
            <video
              key={playerKey}
              ref={videoRef}
              className="player-video"
              src={proxyUrl ?? undefined}
              crossOrigin="anonymous"
              playsInline
              preload="metadata"
              onClick={() => void togglePlayback()}
            />
          )}
          <div className="player-glow" aria-hidden="true" />
          {!activeProxyUrl ? (
            <div
              className="player-skeleton is-empty"
              aria-label="等待输入播放信息"
            >
              粘贴 curl 后点击“加载视频”
            </div>
          ) : isVidstackMode && !vidstackReady ? (
            <div className="player-skeleton" aria-label="Vidstack 播放器加载中">
              正在加载 Vidstack 播放器...
            </div>
          ) : !isVidstackMode && !isReady ? (
            <div className="player-skeleton" aria-label="播放器加载中">
              正在加载播放器...
            </div>
          ) : null}
        </div>

        {!isVidstackMode ? (
          <div className="player-controls" aria-label="播放器控制条">
            <div className="control-group">
              <button
                type="button"
                className="control-icon"
                aria-label="后退 10 秒"
                onClick={() => seekBy(-10)}
              >
                <SkipBack size={18} />
              </button>
              <button
                type="button"
                className="control-icon"
                aria-label={isPlaying ? "暂停" : "播放"}
                onClick={() => void togglePlayback()}
              >
                {isPlaying ? <Pause size={18} /> : <Play size={18} />}
              </button>
              <button
                type="button"
                className="control-icon"
                aria-label="前进 10 秒"
                onClick={() => seekBy(10)}
              >
                <SkipForward size={18} />
              </button>
            </div>

            <input
              className="timeline"
              type="range"
              min={0}
              max={100}
              step={0.1}
              value={displayProgress}
              onInput={(event) =>
                onSeek((event.target as HTMLInputElement).value)
              }
              onMouseUp={finishSeekPreview}
              onTouchEnd={finishSeekPreview}
              onKeyUp={finishSeekPreview}
              aria-label="播放进度"
              style={{ "--progress": `${displayProgress}%` } as CSSProperties}
            />

            <div className="control-group control-right">
              <span className="timecode">
                {formatTime(currentTime)} / {formatTime(duration)}
              </span>
              <button
                type="button"
                className="control-icon"
                aria-label={isMuted ? "取消静音" : "静音"}
                onClick={toggleMute}
              >
                {isMuted ? <VolumeX size={18} /> : <Volume2 size={18} />}
              </button>
              <button
                type="button"
                className="control-icon"
                aria-label="更多选项"
              >
                <Ellipsis size={18} />
              </button>
            </div>
          </div>
        ) : null}
      </section>
    </main>
  );
}

//
