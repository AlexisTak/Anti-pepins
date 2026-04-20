import Tesseract from 'tesseract.js';
import { logAdminAction } from '@/lib/admin-audit';

/**
 * Effectue l'OCR sur une image (File ou Blob) et retourne le texte extrait.
 * @param file Image à analyser
 * @returns Texte extrait
 */
export async function extractTextFromImage(file: File): Promise<string> {
  // Sécurité : refuse les fichiers trop gros (>5Mo)
  const MAX_SIZE = 5 * 1024 * 1024;
  if (file.size > MAX_SIZE) {
    await logAdminAction('security:upload-blocked', file.name || 'unknown', { reason: 'too_large', size: file.size, type: file.type });
    throw new Error("Image trop volumineuse (max 5Mo)");
  }

  // Sécurité : refuse les extensions dangereuses
  const dangerousExt = [".exe", ".js", ".ts", ".sh", ".bat", ".php", ".py", ".pl", ".com", ".scr", ".jar", ".msi", ".vbs", ".wsf", ".ps1", ".dll", ".so", ".bin"];
  const name = file.name?.toLowerCase?.() || "";
  if (dangerousExt.some(ext => name.endsWith(ext))) {
    await logAdminAction('security:upload-blocked', file.name || 'unknown', { reason: 'dangerous_ext', ext: name, type: file.type });
    throw new Error("Type de fichier interdit");
  }

  // Sécurité : limite aux images classiques (type MIME)
  const allowedTypes = ["image/png", "image/jpeg", "image/jpg", "image/webp"];
  if (!allowedTypes.includes(file.type)) {
    await logAdminAction('security:upload-blocked', file.name || 'unknown', { reason: 'bad_mime', type: file.type });
    throw new Error("Format d'image non supporté");
  }

  // Sécurité : vérifie la signature binaire (magic number) pour PNG/JPEG/WebP
  const magicNumbers: Record<string, number[][]> = {
    'image/png':  [[0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A]],
    'image/jpeg': [[0xFF, 0xD8, 0xFF]],
    'image/jpg':  [[0xFF, 0xD8, 0xFF]],
    'image/webp': [[0x52, 0x49, 0x46, 0x46]], // RIFF
  };
  // @ts-ignore
  const arrayBuffer = await file.arrayBuffer();
  const bytes = new Uint8Array(arrayBuffer);
  const allowedMagic = magicNumbers[file.type] || [];
  if (
    allowedMagic.length > 0 &&
    !allowedMagic.some((magic) => magic.every((b, i) => bytes[i] === b))
  ) {
    await logAdminAction('security:upload-blocked', file.name || 'unknown', { reason: 'bad_magic', type: file.type });
    throw new Error("Le contenu du fichier ne correspond pas au format annoncé");
  }

  const { data } = await Tesseract.recognize(file, 'fra', {
    logger: () => {}, // Pas de logs
  });
  return data.text;
}
