"use client";

import { useEffect, useRef, useState } from "react";
import { Check, FileStack, Layers, Sparkles, Upload } from "lucide-react";

import { apiUrl } from "@/lib/api";

interface ProgressEvent {
  stage: string;
  current: number;
  total: number;
  progress: number;
  message: string;
}

type Stage = "uploading" | "extracting" | "rendering" | "classifying" | "complete" | "error";

const STAGE_META: Record<Stage, { label: string; icon: typeof Upload }> = {
  uploading: { label: "Uploading", icon: Upload },
  extracting: { label: "Extracting slides", icon: FileStack },
  rendering: { label: "Rendering thumbnails", icon: Layers },
  classifying: { label: "Classifying content", icon: Sparkles },
  complete: { label: "Complete", icon: Check },
  error: { label: "Error", icon: Upload },
};

export function UploadProgress({
  taskId,
  fileName,
  progressEndpoint,
  onComplete,
}: {
  taskId: string;
  fileName: string;
  progressEndpoint?: string;
  onComplete?: () => void;
}) {
  const [stage, setStage] = useState<Stage>("uploading");
  const [progress, setProgress] = useState(0);
  const [current, setCurrent] = useState(0);
  const [total, setTotal] = useState(0);
  const [message, setMessage] = useState("Starting...");
  const [done, setDone] = useState(false);
  const completeCalledRef = useRef(false);

  useEffect(() => {
    const endpoint = progressEndpoint ?? `/api/upload/progress/${taskId}`;
    const source = new EventSource(apiUrl(endpoint));

    source.addEventListener("progress", (event) => {
      const data: ProgressEvent = JSON.parse(event.data);
      setStage(data.stage as Stage);
      setProgress(data.progress);
      setCurrent(data.current);
      setTotal(data.total);
      setMessage(data.message);

      if (data.stage === "complete" || data.stage === "error") {
        setDone(true);
        source.close();
        if (data.stage === "complete" && !completeCalledRef.current) {
          completeCalledRef.current = true;
          setTimeout(() => onComplete?.(), 1200);
        }
      }
    });

    source.onerror = () => {
      source.close();
    };

    return () => source.close();
  }, [taskId, progressEndpoint, onComplete]);

  const stageMeta = STAGE_META[stage] || STAGE_META.uploading;
  const Icon = stageMeta.icon;

  return (
    <div className="flex flex-col items-center gap-6 py-8">
      {/* Stacked slides animation */}
      <div className="relative h-32 w-40">
        <SlideStack current={current} total={total} stage={stage} />
      </div>

      {/* Progress ring + icon */}
      <div className="relative flex items-center justify-center">
        <svg className="h-16 w-16" viewBox="0 0 64 64">
          <circle
            cx="32"
            cy="32"
            r="28"
            fill="none"
            stroke="var(--color-chalk)"
            strokeWidth="3"
          />
          <circle
            cx="32"
            cy="32"
            r="28"
            fill="none"
            stroke="var(--color-obsidian)"
            strokeWidth="3"
            strokeLinecap="round"
            strokeDasharray={`${2 * Math.PI * 28}`}
            strokeDashoffset={`${2 * Math.PI * 28 * (1 - progress / 100)}`}
            className="transition-[stroke-dashoffset] duration-500 ease-out"
            transform="rotate(-90 32 32)"
          />
        </svg>
        <div className="absolute inset-0 flex items-center justify-center">
          <Icon className={`h-5 w-5 ${done ? "text-foreground" : "text-muted-foreground animate-pulse"}`} />
        </div>
      </div>

      {/* Stage label + counter */}
      <div className="flex flex-col items-center gap-1.5 text-center">
        <div className="text-sm font-medium text-foreground">{stageMeta.label}</div>
        {total > 0 && stage !== "complete" && (
          <div className="text-xs text-muted-foreground tabular-nums">
            {current} of {total}
          </div>
        )}
        <div className="text-xs text-muted-foreground">{message}</div>
        <div className="mt-1 truncate max-w-[240px] text-xs text-muted-foreground/60">{fileName}</div>
      </div>

      {/* Linear progress bar */}
      <div className="w-full max-w-xs">
        <div className="h-1 w-full overflow-hidden rounded-full bg-border">
          <div
            className="h-full rounded-full bg-foreground transition-[width] duration-500 ease-out"
            style={{ width: `${progress}%` }}
          />
        </div>
        <div className="mt-1.5 flex justify-between text-xs tabular-nums text-muted-foreground">
          <span>{progress}%</span>
          {total > 0 && <span>{total} items</span>}
        </div>
      </div>
    </div>
  );
}

function SlideStack({ current, total, stage }: { current: number; total: number; stage: Stage }) {
  const displayCount = Math.min(total || 5, 5);
  const processedRatio = total > 0 ? current / total : 0;

  return (
    <div className="relative h-full w-full flex items-end justify-center">
      {Array.from({ length: displayCount }).map((_, i) => {
        const isProcessed = i / displayCount < processedRatio;
        const offset = (displayCount - 1 - i) * 4;
        const scale = 1 - (displayCount - 1 - i) * 0.03;

        return (
          <div
            key={i}
            className="absolute rounded-lg border transition-all duration-500 ease-out"
            style={{
              width: "96px",
              height: "64px",
              bottom: `${offset}px`,
              left: "50%",
              transform: `translateX(-50%) scale(${scale})`,
              backgroundColor: isProcessed ? "var(--color-powder)" : "white",
              borderColor: isProcessed ? "var(--color-gravel)" : "var(--color-chalk)",
              boxShadow: isProcessed
                ? "var(--shadow-subtle-7)"
                : "var(--shadow-subtle)",
              opacity: stage === "complete" ? 1 : isProcessed ? 1 : 0.5,
            }}
          >
            {isProcessed && (
              <div className="absolute right-1.5 top-1.5">
                <div className="h-2.5 w-2.5 rounded-full bg-foreground flex items-center justify-center">
                  <Check className="h-1.5 w-1.5 text-white" strokeWidth={3} />
                </div>
              </div>
            )}
            {/* Slide content lines */}
            <div className="flex flex-col gap-1 p-2.5">
              <div
                className="h-1 rounded-full transition-colors duration-300"
                style={{
                  width: "60%",
                  backgroundColor: isProcessed ? "var(--color-gravel)" : "var(--color-chalk)",
                }}
              />
              <div
                className="h-1 rounded-full transition-colors duration-300"
                style={{
                  width: "80%",
                  backgroundColor: isProcessed ? "var(--color-slate)" : "var(--color-chalk)",
                }}
              />
              <div
                className="h-1 rounded-full transition-colors duration-300"
                style={{
                  width: "45%",
                  backgroundColor: isProcessed ? "var(--color-slate)" : "var(--color-chalk)",
                }}
              />
            </div>
          </div>
        );
      })}

      {/* Animated processing indicator */}
      {stage !== "complete" && stage !== "error" && (
        <div className="absolute -right-2 top-1/2 -translate-y-1/2">
          <div className="h-2 w-2 rounded-full bg-foreground animate-ping" />
        </div>
      )}
    </div>
  );
}
