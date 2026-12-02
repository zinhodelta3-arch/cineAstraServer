import { redirect } from 'next/navigation';
import { validExperienceId } from '@/lib/api/experience-inquiry.mjs';

export const metadata = { title: 'Solicitar experiência | CineAstra' };

export default async function Page({ searchParams }) {
  const { experiencia } = await searchParams;
  const format = experiencia === 'personalizado' || validExperienceId(experiencia) ? experiencia : 'abrir';
  redirect(`/cinema/experiencias?orcamento=${format}`);
}
