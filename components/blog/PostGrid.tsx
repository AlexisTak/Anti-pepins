import { PostCard } from '@/components/blog/PostCard';
import { Pagination } from '@/components/blog/Pagination';
import { getAuthor } from '@/lib/blog/loader';
import type { Post } from '@/lib/blog/types';

interface PostGridProps {
  posts: Post[];
  /** Active pagination. Si fourni, la grille rend la `Pagination` en bas. */
  pagination?: {
    basePath: string;
    currentPage: number;
    totalPages: number;
  };
  /** Met le premier article (le plus récent, `posts` est trié desc) en avant
   * sur toute la largeur avant la grille standard. Réservé à la page 1 de
   * l'index — les pages de catégorie/tag n'ont pas de notion de "dernier". */
  featureFirst?: boolean;
}

export function PostGrid({
  posts,
  pagination,
  featureFirst = false,
}: PostGridProps): React.ReactElement {
  const [first, ...rest] = posts;
  const showFeatured = featureFirst && first != null;
  const gridPosts = showFeatured ? rest : posts;

  return (
    <>
      {showFeatured && first != null && (() => {
        const author = getAuthor(first.frontmatter.author);
        return author ? (
          <div className="mt-12">
            <PostCard post={first} author={author} featured />
          </div>
        ) : null;
      })()}
      <div
        className={[
          'grid gap-8 sm:grid-cols-2 lg:grid-cols-3',
          showFeatured ? 'mt-8' : 'mt-12',
        ].join(' ')}
      >
        {gridPosts.map((post) => {
          const author = getAuthor(post.frontmatter.author);
          if (!author) return null;
          return <PostCard key={post.slug} post={post} author={author} />;
        })}
      </div>
      {pagination && (
        <Pagination
          basePath={pagination.basePath}
          currentPage={pagination.currentPage}
          totalPages={pagination.totalPages}
        />
      )}
    </>
  );
}
