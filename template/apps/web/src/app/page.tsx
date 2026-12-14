import { getTranslations } from 'next-intl/server';

// Placeholder until the first journey of the story map is built.
export default async function HomePage() {
  const t = await getTranslations('app');
  return (
    <main className="mx-auto max-w-2xl p-8">
      <h1 className="font-display text-xl">{t('title')}</h1>
      <p className="text-text-muted mt-4">{t('setupPending')}</p>
    </main>
  );
}
