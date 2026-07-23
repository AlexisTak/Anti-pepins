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
}

export function PostGrid({ posts, pagination }: PostGridProps): React.ReactElement {
  return (
    <>
      <div className="mt-12 grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
        {posts.map((post) => {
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
