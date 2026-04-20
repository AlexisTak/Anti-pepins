import React, { useRef, useState } from "react";

interface ImageDropZoneProps {
  onFile: (file: File | null) => void;
  accept?: string;
  maxSizeMB?: number;
  disabled?: boolean;
  error?: string;
  file?: File | null;
}

export function ImageDropZone({
  onFile,
  accept = ".jpg,.jpeg,.png,.webp",
  maxSizeMB = 5,
  disabled = false,
  error,
  file,
}: ImageDropZoneProps) {
  const [dragActive, setDragActive] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);


  function handleDrop(e: React.DragEvent<HTMLDivElement>) {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (disabled) return;
    const droppedFile = e.dataTransfer.files?.[0] || null;
    console.log('[ImageDropZone] handleDrop file:', droppedFile);
    if (droppedFile && droppedFile.size > maxSizeMB * 1024 * 1024) {
      onFile(null);
    } else {
      onFile(droppedFile);
    }
  }

  function handleDragOver(e: React.DragEvent<HTMLDivElement>) {
    e.preventDefault();
    e.stopPropagation();
    if (!disabled) setDragActive(true);
  }

  function handleDragEnter(e: React.DragEvent<HTMLDivElement>) {
    e.preventDefault();
    e.stopPropagation();
    if (!disabled) setDragActive(true);
  }

  function handleDragLeave(e: React.DragEvent<HTMLDivElement>) {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
  }

  function handleClick() {
    if (!disabled) inputRef.current?.click();
  }

  function handleInputChange(e: React.ChangeEvent<HTMLInputElement>) {
    const selectedFile = e.target.files?.[0] || null;
    if (selectedFile && selectedFile.size > maxSizeMB * 1024 * 1024) {
      onFile(null);
    } else {
      onFile(selectedFile);
    }
  }

  return (
    <div
      className={`relative border-2 border-dashed rounded-xl p-6 flex flex-col items-center justify-center cursor-pointer transition-colors min-h-32 w-full ${
        dragActive ? "border-orange-400 bg-orange-50" : "border-slate-200 bg-white"
      } ${disabled ? "opacity-60 cursor-not-allowed" : ""}`}
      onClick={handleClick}
      onDrop={handleDrop}
      onDragOver={handleDragOver}
      onDragEnter={handleDragEnter}
      onDragLeave={handleDragLeave}
      tabIndex={0}
      aria-disabled={disabled}
    >
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        className="hidden"
        onChange={handleInputChange}
        disabled={disabled}
      />
      <span className="text-3xl mb-2" aria-hidden="true">🖼️</span>
      <span className="font-semibold text-slate-800 mb-1">
        {file ? `Image sélectionnée : ${file.name}` : "Glissez-déposez ou cliquez pour importer une image"}
      </span>
      <span className="text-sm text-slate-500 mb-2">Formats : JPG, PNG, WEBP. Taille max : {maxSizeMB} Mo.</span>
      {error && <div className="mt-2 text-sm text-red-600">{error}</div>}
    </div>
  );
}
