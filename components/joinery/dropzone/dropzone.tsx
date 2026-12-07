"use client";

import { useEffect, useId, useRef, useState, type DragEvent } from "react";
import {
  AnimatePresence,
  MotionConfig,
  motion,
  useAnimate,
  useReducedMotion,
  useSpring,
  useTransform,
  type Transition,
} from "motion/react";
import { File, RefreshCw, Upload, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/joinery/button/button";

// Motion: dragging files over the area makes it breathe and lifts the stack of sheets (the side
// sheets fan out, the arrow bobs). Files arrive in the list on a spring, progress bars fill with a
// spring and their percent rolls, a finished bar completes before the row resolves and its check
// draws itself, a failed row shakes once and its retry pops in, removed rows collapse.
// Reduced motion keeps fades only.
const POP: Transition = { type: "spring", stiffness: 520, damping: 32, mass: 0.6 };
const SETTLE: Transition = { type: "spring", stiffness: 460, damping: 38 };
const LIFT: Transition = { type: "spring", stiffness: 380, damping: 22, mass: 0.7 };
const FILL = { stiffness: 110, damping: 22, mass: 1 };

export type DropzoneFileStatus = "done" | "uploading" | "failed";

export type DropzoneFile = {
  id: string;
  name: string;
  /** Size in bytes */
  size: number;
  status: DropzoneFileStatus;
  /** 0 to 100 while uploading */
  progress?: number;
  /** Reason shown when the upload failed */
  error?: string;
  /** The picked file, when it came from the browser */
  file?: File;
};

/** Your upload: report progress from 0 to 100, resolve when done, throw to fail the row. */
export type UploadFn = (file: DropzoneFile, onProgress: (percent: number) => void) => Promise<void>;

export type DropzoneProps = {
  /** Files in the list at first render */
  defaultFiles?: DropzoneFile[];
  /** Called whenever the list changes */
  onFilesChange?: (files: DropzoneFile[]) => void;
  /** Uploads one file. Without it, uploads are simulated so the preview moves. */
  upload?: UploadFn;
  /** Accepted types, as for <input accept> */
  accept?: string;
  /** Largest file in bytes; bigger files fail at once */
  maxSize?: number;
  /** Line under the title */
  hint?: string;
  /** Allow picking several files */
  multiple?: boolean;
  disabled?: boolean;
  className?: string;
};

export const defaultDropzoneFiles: DropzoneFile[] = [
  { id: "members", name: "members-import.csv", size: 1_300_000, status: "done" },
  { id: "q3", name: "q3-board-report.pdf", size: 4_800_000, status: "uploading", progress: 62 },
  { id: "budget", name: "budget-2027.xlsx", size: 2_100_000, status: "failed" },
];

export function formatBytes(bytes: number) {
  if (bytes < 1000) return `${bytes} B`;
  if (bytes < 1_000_000) return `${Math.round(bytes / 1000)} KB`;
  return `${(bytes / 1_000_000).toFixed(1).replace(/\.0$/, "")} MB`;
}

const typeTone: Record<string, string> = {
  csv: "bg-green",
  pdf: "bg-red",
  xlsx: "bg-teal",
  xls: "bg-teal",
  doc: "bg-blue",
  docx: "bg-blue",
  png: "bg-purple",
  jpg: "bg-purple",
  jpeg: "bg-purple",
  zip: "bg-amber",
};

/** A sheet with a coloured tag for the extension: CSV green, PDF red, XLSX teal. */
export function FileTypeIcon({ name, className }: { name: string; className?: string }) {
  const ext = name.includes(".") ? name.split(".").pop()!.toLowerCase() : "";
  return (
    <span aria-hidden className={cn("relative block h-8 w-7 shrink-0", className)}>
      <File strokeWidth={1.25} className="absolute top-0 right-0 size-7 text-placeholder" />
      {ext ? (
        <span
          className={cn(
            "absolute bottom-0.5 left-0 rounded-xs px-0.5 text-[8px] leading-[11px] font-semibold tracking-wide text-surface uppercase",
            typeTone[ext] ?? "bg-border-strong",
          )}
        >
          {ext.slice(0, 4)}
        </span>
      ) : null}
    </span>
  );
}

/** Stand-in upload for previews: steady progress, done after a few seconds. */
const simulate: UploadFn = (file, onProgress) =>
  new Promise((resolve) => {
    let p = file.progress && file.status === "uploading" ? file.progress : 0;
    const t = setInterval(() => {
      p = Math.min(100, p + 3 + Math.random() * 5);
      onProgress(Math.round(p));
      if (p >= 100) {
        clearInterval(t);
        resolve();
      }
    }, 280);
  });

/** The check after an uploaded name, drawn stroke by stroke. */
function DrawnCheck() {
  return (
    <svg viewBox="0 0 16 16" fill="none" role="img" aria-label="Uploaded" className="size-3.5 shrink-0 text-muted-foreground">
      <motion.path
        d="M3.5 8.5l3 3 6-7"
        stroke="currentColor"
        strokeWidth={1.6}
        strokeLinecap="round"
        strokeLinejoin="round"
        initial={{ pathLength: 0, opacity: 0 }}
        animate={{ pathLength: 1, opacity: 1 }}
        transition={{ pathLength: { type: "spring", stiffness: 260, damping: 24, delay: 0.08 }, opacity: { duration: 0.1 } }}
      />
    </svg>
  );
}

/** Bar and percent that spring to the reported progress. */
function Progress({ name, value, fromZero }: { name: string; value: number; fromZero: boolean }) {
  const spring = useSpring(fromZero ? 0 : value, FILL);
  const x = useTransform(spring, (v) => `${v - 100}%`);
  const label = useTransform(spring, (v) => `${Math.round(v)}%`);
  useEffect(() => spring.set(value), [spring, value]);
  return (
    <div className="flex items-center gap-2.5">
      <div
        role="progressbar"
        aria-label={`Uploading ${name}`}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={value}
        className="relative h-1 flex-1 overflow-hidden rounded-full bg-border"
      >
        <motion.div className="h-full w-full rounded-full bg-primary" style={{ x }} />
      </div>
      <motion.span className="text-small w-8 shrink-0 text-right text-muted-foreground tabular-nums">{label}</motion.span>
    </div>
  );
}

const SHAKE = { x: [0, -6, 5, -4, 3, -1, 0] };

type RowProps = {
  file: DropzoneFile;
  index: number;
  /** In the list at first render: cascades in. Otherwise it arrives and the list grows. */
  initial: boolean;
  canRetry: boolean;
  onRetry: () => void;
  onRemove: () => void;
};

function FileRow({ file: f, index, initial, canRetry, onRetry, onRemove }: RowProps) {
  const reduce = useReducedMotion();
  const [scope, animate] = useAnimate<HTMLDivElement>();
  // a finished bar stays a beat at 100 % before the row reads "uploaded"
  const [landed, setLanded] = useState(f.status === "done");
  const prev = useRef<DropzoneFileStatus | null>(null);
  const status = f.status === "done" && !landed ? "uploading" : f.status;

  useEffect(() => {
    const was = prev.current;
    prev.current = f.status;
    if (f.status === "done" && !landed) {
      const t = setTimeout(() => setLanded(true), 420);
      return () => clearTimeout(t);
    }
    // shake once when an upload fails, or when a new file arrives already refused
    const failedNow = f.status === "failed" && (was === "uploading" || (was === null && !initial));
    if (failedNow && !reduce && scope.current) {
      const t = setTimeout(() => animate(scope.current, SHAKE, { duration: 0.42, ease: "easeOut" }), was === null ? 260 : 0);
      return () => clearTimeout(t);
    }
  }, [f.status, landed, initial, reduce, animate, scope]);

  return (
    <motion.li
      initial={initial ? { opacity: 0, y: 6, filter: "blur(4px)" } : { opacity: 0, height: 0, paddingTop: 0, paddingBottom: 0, filter: "blur(4px)" }}
      animate={{ opacity: 1, y: 0, height: "auto", paddingTop: 12, paddingBottom: 12, filter: "blur(0px)" }}
      exit={{
        opacity: 0,
        height: 0,
        paddingTop: 0,
        paddingBottom: 0,
        marginTop: 0,
        filter: "blur(2px)",
        transition: { ...SETTLE, opacity: { duration: 0.14 }, filter: { duration: 0.14 } },
      }}
      transition={{ ...SETTLE, delay: initial ? Math.min(index, 8) * 0.04 : 0 }}
      className="overflow-hidden border-t border-border py-3 pr-2 pl-2.5 first:mt-1.5 first:border-t-0"
    >
      <div ref={scope} className="flex items-center gap-3">
        <FileTypeIcon name={f.name} />
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <p className="text-body flex min-w-0 items-center gap-1.5 text-ink">
            <span className="truncate">{f.name}</span>
            {status === "done" ? <DrawnCheck /> : null}
          </p>
          <div className="relative">
            <AnimatePresence initial={false} mode="popLayout">
              <motion.div
                key={status}
                initial={{ opacity: 0, y: 4, filter: "blur(2px)" }}
                animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                exit={{ opacity: 0, y: -4, filter: "blur(2px)", transition: { duration: 0.12 } }}
                transition={SETTLE}
              >
                {status === "uploading" ? (
                  <Progress name={f.name} value={f.status === "done" ? 100 : (f.progress ?? 0)} fromZero={initial} />
                ) : status === "failed" ? (
                  <p className="text-small text-danger">{f.error ?? "Upload failed"}</p>
                ) : (
                  <p className="text-small text-muted-foreground">{formatBytes(f.size)}, uploaded</p>
                )}
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-0.5">
          <AnimatePresence initial={false} mode="popLayout">
            {status === "failed" && canRetry ? (
              <motion.span
                key="retry"
                className="inline-flex"
                initial={{ opacity: 0, scale: 0.6, rotate: 90 }}
                animate={{ opacity: 1, scale: 1, rotate: 0 }}
                exit={{ opacity: 0, scale: 0.6, rotate: -180, transition: { duration: 0.2 } }}
                transition={POP}
              >
                <Button variant="ghost" iconOnly aria-label={`Retry ${f.name}`} icon={<RefreshCw />} onClick={onRetry} />
              </motion.span>
            ) : null}
          </AnimatePresence>
          <motion.span layout="position" transition={POP} className="inline-flex">
            <Button variant="ghost" iconOnly aria-label={f.status === "uploading" ? `Cancel ${f.name}` : `Remove ${f.name}`} icon={<X />} onClick={onRemove} />
          </motion.span>
        </div>
      </div>
    </motion.li>
  );
}

/** A drop area with a browse link, and a list that follows each upload: done, uploading, failed with retry. */
export function Dropzone({
  defaultFiles = defaultDropzoneFiles,
  onFilesChange,
  upload = simulate,
  accept = ".pdf,.png,.jpg,.jpeg,.xlsx,.csv",
  maxSize = 25_000_000,
  hint = "PDF, PNG, JPG, XLSX or CSV, up to 25 MB",
  multiple = true,
  disabled,
  className,
}: DropzoneProps) {
  const [files, setFiles] = useState<DropzoneFile[]>(defaultFiles);
  const [firstIds] = useState(() => new Set(defaultFiles.map((f) => f.id)));
  const [over, setOver] = useState(false);
  const inputId = useId();
  const started = useRef(new Set<string>());
  const live = useRef(true);

  const patch = (id: string, change: Partial<DropzoneFile>) =>
    live.current && setFiles((list) => list.map((f) => (f.id === id ? { ...f, ...change } : f)));

  function start(f: DropzoneFile) {
    if (started.current.has(f.id)) return;
    started.current.add(f.id);
    upload(f, (progress) => patch(f.id, { progress }))
      .then(() => patch(f.id, { status: "done", progress: 100 }))
      .catch((e: unknown) => patch(f.id, { status: "failed", error: e instanceof Error ? e.message : undefined }))
      .finally(() => started.current.delete(f.id));
  }

  // rows marked uploading are sent once (the defaults too, so the preview moves)
  useEffect(() => {
    live.current = true;
    files.filter((f) => f.status === "uploading").forEach(start);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [files]);
  useEffect(() => () => void (live.current = false), []);

  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    onFilesChange?.(files);
  }, [files, onFilesChange]);

  function addFiles(list: FileList | null) {
    if (!list?.length) return;
    const picked = Array.from(multiple ? list : [list[0]]).map<DropzoneFile>((file, i) => {
      const tooBig = file.size > maxSize;
      return {
        id: `${Date.now()}-${i}-${file.name}`,
        name: file.name,
        size: file.size,
        file,
        status: tooBig ? "failed" : "uploading",
        progress: 0,
        error: tooBig ? `Larger than ${formatBytes(maxSize)}` : undefined,
      };
    });
    setFiles((current) => [...current, ...picked]);
  }

  function onDrop(e: DragEvent) {
    e.preventDefault();
    setOver(false);
    if (!disabled) addFiles(e.dataTransfer.files);
  }

  const done = files.filter((f) => f.status === "done").length;
  const sideSheet = "absolute top-2 h-9.5 w-7.5 rounded-md border border-border-strong bg-surface";

  return (
    <MotionConfig reducedMotion="user">
      <div data-slot="dropzone" className={cn("flex w-full max-w-120 flex-col rounded-xl bg-tray p-1", disabled && "opacity-50", className)}>
        <div className="flex flex-col rounded-lg bg-surface p-1.5 shadow-card">
          <motion.div
            onDragOver={(e: DragEvent) => {
              e.preventDefault();
              if (!disabled) setOver(true);
            }}
            onDragLeave={(e: DragEvent) => {
              if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setOver(false);
            }}
            onDrop={onDrop}
            initial={false}
            animate={over ? { scale: 1.018 } : { scale: 1 }}
            transition={over ? { duration: 1.1, ease: "easeInOut", repeat: Infinity, repeatType: "mirror" } : SETTLE}
            className={cn(
              "relative flex flex-col items-center rounded-md border border-dashed border-border-strong bg-subtle px-5 pt-5.5 pb-5 text-center",
              "transition-[background-color,border-color,outline-color] duration-200 motion-reduce:transition-none",
              "outline-2 -outline-offset-4 outline-transparent outline-dashed",
              over && "border-info bg-info-soft outline-info/40",
            )}
          >
            <motion.span aria-hidden className="relative mb-2 block h-12 w-16" initial={false} animate={{ y: over ? -5 : 0 }} transition={LIFT}>
              <motion.span className={cn(sideSheet, "left-1.5")} initial={false} animate={{ rotate: over ? -20 : -12, x: over ? -5 : 0 }} transition={LIFT} />
              <motion.span className={cn(sideSheet, "right-1.5")} initial={false} animate={{ rotate: over ? 20 : 12, x: over ? 5 : 0 }} transition={LIFT} />
              <motion.span
                className="absolute top-0.5 left-4.5 grid h-9.5 w-7.5 place-items-center rounded-md border border-border-strong bg-surface shadow-card"
                initial={false}
                animate={{ y: over ? -2 : 0, scale: over ? 1.06 : 1 }}
                transition={LIFT}
              >
                <motion.span
                  className="grid place-items-center"
                  initial={false}
                  animate={over ? { y: -2.5 } : { y: 0 }}
                  transition={over ? { duration: 0.55, ease: "easeInOut", repeat: Infinity, repeatType: "mirror" } : LIFT}
                >
                  <Upload className="size-4 text-ink" />
                </motion.span>
              </motion.span>
            </motion.span>
            <AnimatePresence initial={false} mode="popLayout">
              <motion.p
                key={over ? "over" : "idle"}
                initial={{ opacity: 0, y: over ? 4 : -4, filter: "blur(3px)" }}
                animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                exit={{ opacity: 0, y: over ? 4 : -4, filter: "blur(3px)", transition: { duration: 0.12 } }}
                transition={SETTLE}
                className="text-body font-medium text-ink"
              >
                {over ? "Drop to upload" : "Drop files here or "}
                {over ? null : (
                  <label
                    htmlFor={inputId}
                    className={cn("cursor-pointer rounded-sm text-info outline-none hover:underline has-focus-visible:ring-2 has-focus-visible:ring-focus", disabled && "pointer-events-none")}
                  >
                    browse
                    <input
                      id={inputId}
                      type="file"
                      accept={accept}
                      multiple={multiple}
                      disabled={disabled}
                      className="sr-only"
                      onChange={(e) => {
                        addFiles(e.target.files);
                        e.target.value = "";
                      }}
                    />
                  </label>
                )}
              </motion.p>
            </AnimatePresence>
            <p className="text-small mt-0.5 text-muted-foreground">{hint}</p>
          </motion.div>
          <ul aria-label="Files" className="flex flex-col">
            <AnimatePresence initial={true}>
              {files.map((f, i) => (
                <FileRow
                  key={f.id}
                  file={f}
                  index={i}
                  initial={firstIds.has(f.id)}
                  canRetry={!(f.file && f.file.size > maxSize)}
                  onRetry={() => patch(f.id, { status: "uploading", progress: 0, error: undefined })}
                  onRemove={() => setFiles((list) => list.filter((x) => x.id !== f.id))}
                />
              ))}
            </AnimatePresence>
          </ul>
        </div>
        <div className="flex h-9 items-center justify-between pt-1 pr-0.5 pl-3">
          <span className="text-small relative text-muted-foreground" aria-live="polite">
            <AnimatePresence initial={false} mode="popLayout">
              <motion.span
                key={files.length ? `${done}/${files.length}` : "none"}
                className="inline-block"
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4, transition: { duration: 0.12 } }}
                transition={SETTLE}
              >
                {files.length ? `${done} of ${files.length} uploaded` : "No files yet"}
              </motion.span>
            </AnimatePresence>
          </span>
          <AnimatePresence initial={false}>
            {files.length ? (
              <motion.span key="clear" className="inline-flex" initial={{ opacity: 0, scale: 0.94 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.94 }} transition={POP}>
                <Button variant="ghost" size="sm" className="text-muted-foreground" onClick={() => setFiles([])}>
                  Clear
                </Button>
              </motion.span>
            ) : null}
          </AnimatePresence>
        </div>
      </div>
    </MotionConfig>
  );
}
