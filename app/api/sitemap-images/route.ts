import { type NextResponse } from 'next'
import { client } from '@/sanity/client'

const SITE_URL = 'https://anti-pepins.biscuits-ia.com'

type SitemapImage = {
  slug: { current: string }
  mainImage?: { asset?: { _ref?: string; url?: string } }
}

const SITEMAP_IMAGES_QUERY = `*[_type == "post" && defined(slug.current) && defined(mainImage)] { slug, mainImage }`

/**
 * Image Sitemap for Google Images Discovery
 * Google uses this to index images in blog posts
 * Returns XML sitemap in format: https://www.sitemaps.org/protocol.html#index-sitemaps
 */
export async function GET(): Promise<NextResponse<string>> {
  try {
    const posts = await client.fetch<SitemapImage[]>(SITEMAP_IMAGES_QUERY)

    // Build image sitemap XML
    const imageSitemapEntries = posts
      .filter((post) => post.mainImage?.asset)
      .map((post) => {
        const imageUrl = post.mainImage?.asset?.url
          ? post.mainImage.asset.url
          : `${SITE_URL}/_next/image?url=${encodeURIComponent(post.mainImage?.asset?._ref ?? '')}&w=1200&q=75`

        return `
  <url>
    <loc>${SITE_URL}/blog/${post.slug.current}</loc>
    <image:image>
      <image:loc>${imageUrl}</image:loc>
      <image:title><![CDATA[Image pour ${post.slug.current}]]></image:title>
    </image:image>
  </url>
        `.trim()
      })
      .join('\n')

    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset
  xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
  xmlns:image="http://www.google.com/schemas/sitemap-image/1.1"
>
${imageSitemapEntries}
</urlset>`

    return new NextResponse(xml, {
      headers: {
        'Content-Type': 'application/xml; charset=utf-8',
        'Cache-Control': 'public, s-maxage=86400, stale-while-revalidate=604800',
      },
    })
  } catch (error) {
    console.error('[sitemap-images] Error:', error)
    // Return empty sitemap on error to prevent 500s
    const emptyXml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
</urlset>`

    return new NextResponse(emptyXml, {
      status: 200,
      headers: {
        'Content-Type': 'application/xml; charset=utf-8',
        'Cache-Control': 'public, s-maxage=3600',
      },
    })
  }
}
