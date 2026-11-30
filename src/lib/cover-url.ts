/** Where a post's visible cover lives, plus its alt text. Pure. */
import { COVER_W, COVER_H } from './cover';

export interface CoverImage {
  src: string;
  /** Generated dark variant; absent when a custom cover.src is used. */
  darkSrc?: string;
  alt: string;
  width: number;
  height: number;
}
interface PostLike {
  id: string;
  data: { title: string; tags?: readonly string[]; cover?: { src?: string; alt?: string; labels?: readonly string[] } };
}

export function coverImage(post: PostLike): CoverImage {
  const { title, tags = [], cover } = post.data;
  const words = (cover?.labels?.length ? cover.labels : tags).filter((l) => l.trim());
  const alt =
    cover?.alt ?? (words.length ? `Hand-drawn diagram for "${title}": ${words.join(', ')}` : `Hand-drawn cover for "${title}"`);
  const custom = cover?.src;
  return {
    src: custom ?? `/og/blog/${post.id}.png`,
    darkSrc: custom ? undefined : `/og/dark/${post.id}.png`,
    alt,
    width: COVER_W,
    height: COVER_H,
  };
}
