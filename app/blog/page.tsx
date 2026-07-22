import { getAllPosts, getAuthor } from '@/lib/blog/loader';
import { PostCard } from '@/components/blog/PostCard';

export const metadata = {
  title: 'Blog',
  description: 'Conseils et actualités anti-arnaques.',
};

export default function BlogIndexPage(): React.ReactElement {
  const posts = getAllPosts();

  return (
    <main className="mx-auto max-w-7xl px-4 py-12">
      <h1 className="text-3xl font-bold text-slate-900">Blog</h1>
      <p className="mt-2 text-slate-600">
        Guides pratiques pour repérer et signaler les arnaques.
      </p>
      <div className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {posts.map((post) => {
          const author = getAuthor(post.frontmatter.author);
          if (!author) return null;
          return (
            <PostCard key={post.slug} post={post} author={author} />
          );
        })}
      </div>
    </main>
  );
}
