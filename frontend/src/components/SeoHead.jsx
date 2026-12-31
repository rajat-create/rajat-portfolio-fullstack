import { Helmet } from 'react-helmet-async';

export default function SeoHead({ profile }) {
  const name = profile?.name || 'Rajat';
  const title = `${name} | ${profile?.headline || 'Full-Stack Software Engineer'}`;
  const description =
    profile?.bio ||
    'Full-Stack Software Engineer building scalable web applications and interactive systems.';
  const siteUrl = typeof window !== 'undefined' ? window.location.origin : '';

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Person',
    name,
    jobTitle: profile?.headline || 'Full-Stack Software Engineer',
    url: siteUrl,
    sameAs: [profile?.github_url, profile?.linkedin_url].filter(Boolean),
  };

  return (
    <Helmet>
      <title>{title}</title>
      <meta name="description" content={description} />
      <meta property="og:type" content="website" />
      <meta property="og:title" content={title} />
      <meta property="og:description" content={description} />
      <meta property="og:url" content={siteUrl} />
      <meta property="og:image" content={`${siteUrl}/images/profile.png`} />
      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={title} />
      <meta name="twitter:description" content={description} />
      <script type="application/ld+json">{JSON.stringify(jsonLd)}</script>
    </Helmet>
  );
}
