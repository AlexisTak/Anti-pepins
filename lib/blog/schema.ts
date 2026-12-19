import { z } from 'zod';
import { ValidationError } from '@/lib/errors';

export const PostFrontmatter = z.object({
  title: z.string().min(1).max(120),
  slug: z.string().regex(/^[a-z0-9-]+$/).optional(),
  excerpt: z.string().min(40).max(280),
  datePublished: z.string().datetime(),
  dateModified: z.string().datetime().optional(),
  author: z.string().min(1),
  categories: z.array(z.string().min(1)).min(1).max(3),
  tags: z.array(z.string().min(1)).max(8).default([]),
  cover: z
    .object({
      src: z.string().min(1).refine((src) => {
        if (src.startsWith("/") && !src.startsWith("//")) return !/[\\\s\u0000-\u001f]/.test(src);
        try {
          const url = new URL(src);
          return /^https:\/\//i.test(src) && url.protocol === "https:" && !url.username && !url.password;
        } catch {
          return false;
        }
      }, "Une couverture doit utiliser une ressource locale ou une URL HTTPS sans identifiants."),
      alt: z.string().min(1),
      credit: z.string().optional(),
      width: z.number().int().positive().max(16384).optional(),
      height: z.number().int().positive().max(16384).optional(),
    })
    .refine((cover) => Boolean(cover.width) === Boolean(cover.height), "Indiquer la largeur et la hauteur ensemble.")
    .refine((cover) => cover.src.startsWith("/") || Boolean(cover.width && cover.height), "Une couverture distante doit indiquer ses dimensions intrinsèques.")
    .optional(),
  draft: z.boolean().default(false),
  aiSummary: z.object({
    tldr: z.string().min(20).max(280),
    bullets: z.array(z.string().min(5).max(180)).min(2).max(5),
    faq: z
      .array(
        z.object({
          q: z.string().min(5),
          a: z.string().min(10).max(500),
        }),
      )
      .min(1)
      .max(5),
  }),
  seo: z
    .object({
      title: z.string().min(1).max(70).optional(),
      description: z.string().min(40).max(200).optional(),
      canonical: z.string().url().optional(),
      noindex: z.boolean().default(false),
    })
    .default({ noindex: false }),
  social: z
    .object({
      ogImage: z.string().optional(),
      twitterCard: z.enum(['summary', 'summary_large_image']).default('summary_large_image'),
    })
    .default({ twitterCard: 'summary_large_image' as const }),
  claimReview: z
    .object({
      claim: z.string().min(10),
      verdict: z.enum(['False', 'Mostly False', 'Mixture', 'Mostly True', 'True']),
      claimReviewedPublisher: z.string().optional(),
      claimReviewedUrl: z.string().url().optional(),
    })
    .optional(),
});

export type PostFrontmatter = z.infer<typeof PostFrontmatter>;

export const AuthorFrontmatter = z.object({
  id: z.string().regex(/^[a-z0-9-]+$/),
  name: z.string().min(1),
  bio: z.string().min(20).max(400),
  avatar: z.string().min(1).optional(),
  links: z
    .object({
      x: z.string().url().optional(),
      linkedin: z.string().url().optional(),
      website: z.string().url().optional(),
    })
    .default({}),
});

export type AuthorFrontmatter = z.infer<typeof AuthorFrontmatter>;

export function validatePostFrontmatter(data: unknown): PostFrontmatter {
  const result = PostFrontmatter.safeParse(data);
  if (!result.success) {
    const issue = result.error.issues[0];
    const field = issue?.path?.length ? issue.path.join('.') : 'frontmatter';
    throw new ValidationError(field, issue?.message ?? 'Invalid post frontmatter');
  }
  return result.data;
}

export function validateAuthorFrontmatter(data: unknown): AuthorFrontmatter {
  const result = AuthorFrontmatter.safeParse(data);
  if (!result.success) {
    const issue = result.error.issues[0];
    const field = issue?.path?.length ? issue.path.join('.') : 'frontmatter';
    throw new ValidationError(field, issue?.message ?? 'Invalid author frontmatter');
  }
  return result.data;
}
