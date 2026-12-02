import ExperienceImage from "./experience-image";
import ExperienceInquiry from "./experience-inquiry";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { ArrowRight, CheckCircle2 } from "lucide-react"
import { Button, buttonVariants } from "@/components/ui/button"
import Link from "next/link"
import { venueTypes, eventSeatingLabels } from "@/lib/api/cinema-locations.mjs"
import styles from "../ticket.module.css"
import sections from "./experience-sections.module.css"

export default function ExperienceCatalog({ experiences, list, initialFormat = null }) {
  const router = useRouter();
  const [request, setRequest] = useState(initialFormat === null ? null : { format: initialFormat });

  function closeInquiry() {
    setRequest(null);
    if (initialFormat !== null) router.replace('/cinema/experiencias', { scroll: false });
  }

  return (
      <section id="experiencias" className="mx-auto max-w-[1600px] scroll-mt-24 px-5 pt-14 pb-8 md:px-10 md:pt-20 md:pb-9">
        <div className="mb-9 flex flex-col justify-between gap-5 md:flex-row md:items-end">
          <div>
            <h2 className={`${styles.title} text-5xl font-black leading-none sm:text-6xl md:text-7xl`}>Experiências<br className="sm:hidden" /> extraordinárias<span className="text-primary">.</span></h2>
          </div>
          <p className="max-w-md text-sm leading-6 text-muted-foreground">De uma comemoração intimista a um evento para muita gente: encontre o cenário perfeito para sua próxima história.</p>
        </div>

        {list.loading && <p role="status">Carregando experiências…</p>}
        {list.error && <div role="alert"><p>{list.error}</p><Button variant="outline" onClick={list.retry}>Tentar novamente</Button></div>}
        {!list.loading && !list.error && !experiences.length && <p>Nenhuma experiência publicada no momento.</p>}
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {experiences.map((experience) => {
            return (
              <article key={experience.id} id={`experiencia-${experience.id}`} tabIndex={-1} className={`${styles.ticket} group flex h-full scroll-mt-28 flex-col overflow-hidden motion-safe:transition-colors hover:border-primary/50 target:border-primary`}>
                <ExperienceImage key={experience.imageUrl} src={experience.imageUrl} alt={experience.imageAlt} className="aspect-[5/3] w-full object-[center_55%]" />
                <div className="flex flex-1 flex-col p-5 md:p-6">
                  {experience.tag && <div className="text-xs font-bold text-primary">{experience.tag}</div>}
                  <h3 className={`${styles.title} mt-2 text-3xl font-black leading-none sm:text-4xl`}>{experience.title}</h3>
                  <p className="mt-3 text-sm leading-6 text-muted-foreground">{experience.summary?.trim() || experience.description}</p>
                  {experience.location && <p className="mt-3 text-sm text-muted-foreground">
                    {[experience.location.name,venueTypes[experience.location.type],
                      experience.location.eventCapacity && `Até ${experience.location.eventCapacity.toLocaleString("pt-BR")} pessoas`,
                      eventSeatingLabels[experience.location.eventSeating]].filter(Boolean).join(" · ")}
                  </p>}
                  {experience.priceLabel && <div className="my-5 border-y border-dashed border-border/80 py-4">
                    <div className="text-[10px] font-bold tracking-[.2em] text-muted-foreground uppercase">Valores a partir de</div>
                    <div className="mt-1 flex flex-wrap items-baseline gap-2">
                      <span className="f-display text-4xl font-black text-primary">{experience.priceLabel}</span>
                      <span className="text-[10px] text-muted-foreground">{experience.unit}</span>
                    </div>
                  </div>}
                  <div className="my-5 space-y-2">
                    {experience.details.map((detail) => <div key={detail} className="flex items-start gap-2 text-xs text-foreground/80"><CheckCircle2 className="mt-0.5 size-3.5 shrink-0 text-primary" /><span>{detail}</span></div>)}
                  </div>
                </div>
                <div className={styles.tear} aria-hidden="true" />
                <div className={`${styles.stub} grid gap-2 px-5 py-4 md:px-6`}>
                  <Link className={buttonVariants({ variant: "outline", className: "min-h-11" })} href={`/cinema/experiencias/${experience.id}`} aria-label={`Ver detalhes de ${experience.title}`}>Ver detalhes</Link>
                  <Button className="min-h-11" onClick={event => setRequest({ format: experience.id, trigger: event.currentTarget })} aria-label={`Solicitar orçamento para ${experience.title}`}>Solicitar orçamento <ArrowRight className="size-4" aria-hidden="true" /></Button>
                  {experience.targetUrl && <Button variant="outline" nativeButton={false} render={<Link href={experience.targetUrl} />}>{experience.ctaLabel ?? "Ver página da experiência"}</Button>}
                </div>
              </article>
            )
          })}
        </div>
        {list.cursor && <Button className="mt-5" variant="outline" disabled={list.loading} onClick={list.loadMore}>Carregar mais experiências</Button>}
        <section className={sections.custom} aria-labelledby="experience-custom-title">
          <div className={sections.copy}>
            <h3 id="experience-custom-title" className={`${styles.title} ${sections.customTitle}`}>Espaço <span>personalizado</span></h3>
            <p className={sections.description}>Conte como você imagina seu evento e qual espaço ou estrutura vai precisar.</p>
            <Button className="h-auto min-h-11 max-w-full whitespace-normal py-2.5 text-left font-bold"
              onClick={event => setRequest({ format: 'personalizado', trigger: event.currentTarget })}>
              Solicitar espaço personalizado <ArrowRight className="size-4 shrink-0" aria-hidden="true" />
            </Button>
          </div>
          <figure className={sections.picture}>
            <Image src="/parcerias/tela-cinema.jpg" alt="Público reunido em uma sessão de cinema" fill
              sizes="(max-width: 640px) 100vw, (max-width: 1600px) 50vw, 760px" />
          </figure>
        </section>
        {request && <ExperienceInquiry initialFormat={request.format}
          initialExperience={experiences.find(experience => experience.id === request.format)}
          finalFocus={request.trigger} onClose={closeInquiry} catalog={list} />}
      </section>
  )
}
