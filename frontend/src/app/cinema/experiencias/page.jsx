import CinemaExperiences from "@/components/cinema/experiencias/cinema-experiences"
import { validExperienceId } from "@/lib/api/experience-inquiry.mjs"

export default async function Page({ searchParams }) {
  const { orcamento } = await searchParams
  const initialFormat = orcamento === 'personalizado' || validExperienceId(orcamento) ? orcamento
    : orcamento === 'abrir' ? '' : null
  return <CinemaExperiences key={initialFormat ?? 'catalogo'} initialFormat={initialFormat} />
}
