"use client";

import { useRef, useState } from "react";
import { FileUp, Loader2, UploadCloud } from "lucide-react";

import { Button } from "@/components/ui/button";
import { UploadProgress } from "@/components/upload-progress";
import { uploadDeckAsync, uploadDocumentAsync } from "@/lib/api";

const DOCUMENT_EXTENSIONS = [".xlsx", ".xls", ".pdf", ".docx", ".txt"];

function isDocumentFile(filename: string): boolean {
  const lower = filename.toLowerCase();
  return DOCUMENT_EXTENSIONS.some((ext) => lower.endsWith(ext));
}

type UploadState = "idle" | "ready" | "uploading" | "processing" | "complete" | "error";

export function UploadPanel({ onUploaded }: { onUploaded?: () => void }) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [state, setState] = useState<UploadState>("idle");
  const [message, setMessage] = useState("Drop a proposal deck or choose a file");
  const [taskId, setTaskId] = useState<string | null>(null);

  const isDocument = file ? isDocumentFile(file.name) : false;

  async function upload() {
    if (!file) return;
    setState("uploading");
    setMessage("Uploading file...");
    try {
      const uploadFn = isDocumentFile(file.name) ? uploadDocumentAsync : uploadDeckAsync;
      const { task_id } = await uploadFn(file);
      setTaskId(task_id);
      setState("processing");
    } catch (error) {
      setState("error");
      setMessage(error instanceof Error ? error.message : "Upload failed");
    }
  }

  function handleComplete() {
    setState("complete");
    setMessage(isDocument ? "Document cataloged successfully" : "Deck cataloged successfully");
    setTaskId(null);
    onUploaded?.();
    setTimeout(() => {
      setState("idle");
      setFile(null);
      setMessage("Drop a proposal deck or choose a file");
    }, 2000);
  }

  if (state === "processing" && taskId) {
    const progressEndpoint = isDocument
      ? `/api/knowledge-assets/progress/${taskId}`
      : `/api/upload/progress/${taskId}`;
    return (
      <div className="w-full border border-border bg-surface">
        <UploadProgress
          taskId={taskId}
          fileName={file?.name ?? ""}
          progressEndpoint={progressEndpoint}
          onComplete={handleComplete}
        />
      </div>
    );
  }

  return (
    <div>
      <input
        ref={inputRef}
        type="file"
        className="hidden"
        accept=".pptx,.pdf,.docx,.xlsx"
        onChange={(event) => {
          const selectedFile = event.target.files?.[0] ?? null;
          setFile(selectedFile);
          setState(selectedFile ? "ready" : "idle");
          setMessage(selectedFile ? selectedFile.name : "Drop a proposal deck or choose a file");
        }}
      />
      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        onDragOver={(event) => event.preventDefault()}
        onDrop={(event) => {
          event.preventDefault();
          const droppedFile = event.dataTransfer.files[0] ?? null;
          setFile(droppedFile);
          setState(droppedFile ? "ready" : "idle");
          setMessage(droppedFile ? droppedFile.name : "Drop a proposal deck or choose a file");
        }}
        className="flex min-h-64 w-full flex-col items-center justify-center border border-dashed border-border bg-surface px-6 text-center transition hover:border-foreground/30 hover:bg-muted"
      >
        <div className="flex h-11 w-11 items-center justify-center rounded-full border border-border bg-surface text-muted-foreground shadow-control">
          <FileUp className="h-5 w-5" />
        </div>
        <div className="mt-4 text-base font-semibold text-foreground">{message}</div>
        <div className="mt-2 max-w-xl text-sm leading-6 text-muted-foreground">
          PPTX files are parsed into slide-level records. Excel, PDF, and DOCX files are extracted
          as searchable knowledge assets.
        </div>
      </button>
      <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="text-sm text-muted-foreground">
          {file ? `${file.name} / ${(file.size / 1024 / 1024).toFixed(2)} MB` : "Supported: PPTX, PDF, DOCX, XLSX"}
        </div>
        <Button onClick={upload} variant="primary" disabled={!file || state === "uploading"}>
          {state === "uploading" ? <Loader2 className="h-4 w-4 animate-spin" /> : <UploadCloud className="h-4 w-4" />}
          {isDocument ? "Catalog document" : "Catalog deck"}
        </Button>
      </div>
    </div>
  );
}
