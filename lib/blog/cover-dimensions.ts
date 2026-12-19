import path from "node:path";
import { realpath, stat } from "node:fs/promises";
import sharp from "sharp";
import { cache } from "react";
import type { PostFrontmatter } from "./schema";

type Cover = NonNullable<PostFrontmatter["cover"]>;
export interface CoverDimensions {
  readonly width: number;
  readonly height: number;
}

const LOCAL_RASTER = /\.(?:avif|gif|jpe?g|png|webp)$/i;
const MAX_LOCAL_ASSET_BYTES = 16 * 1024 * 1024;

const localCoverDimensions = cache(async function localCoverDimensions(src: string): Promise<CoverDimensions | null> {
  if (!src.startsWith("/") || src.startsWith("//")) return null;

  try {
    const localPath = decodeURIComponent(src.split(/[?#]/, 1)[0].slice(1));
    if (!localPath || localPath.includes("\\") || localPath.includes("\0") ||
        localPath.split("/").some(part => !part || part === "." || part === "..") ||
        !LOCAL_RASTER.test(localPath)) return null;

    const publicRoot = await realpath(path.join(process.cwd(), "public"));
    const target = await realpath(path.resolve(publicRoot, localPath));
    const relative = path.relative(publicRoot, target);
    if (!relative || relative.startsWith(".." + path.sep) || relative === ".." ||
        path.isAbsolute(relative) || !LOCAL_RASTER.test(relative)) return null;
    const source = await stat(target);
    if (!source.isFile() || source.size > MAX_LOCAL_ASSET_BYTES) return null;

    const { width, height, orientation } = await sharp(target).metadata();
    if (!width || !height) return null;
    return orientation && orientation >= 5 && orientation <= 8
      ? { width: height, height: width }
      : { width, height };
  } catch {
    return null;
  }
});

/** Determine dimensions without fetching URLs or guessing an aspect ratio. */
export async function resolveCoverDimensions(cover: Cover): Promise<CoverDimensions | null> {
  const measured = await localCoverDimensions(cover.src);
  if (measured) return measured;

  return cover.width && cover.height ? { width: cover.width, height: cover.height } : null;
}
