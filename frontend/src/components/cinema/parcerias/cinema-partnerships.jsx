"use client";

import { ArrowRight, ChevronDown, Handshake } from "lucide-react";
import Link from "next/link";
import LoadingImage from "@/components/ui/loading-image";
import ListStatus from "@/components/cinema/home/list-status";
import useCinemaPartnerships from "@/hooks/cinema/parcerias/use-cinema-partnerships";
import typography from "../ticket.module.css";
import styles from "./partnerships-page.module.css";

const questions = [
  ["Onde escolho a Meia Nubank?", "Escolha um filme, uma sessão e os assentos. Na etapa de tipos de ingresso, selecione Meia Nubank (simulada) quando a opção estiver disponível."],
  ["Qual é o valor do ingresso?", "O valor é igual ao da meia-entrada da sessão. Confira o preço no resumo da compra."],
  ["Como funciona a comprovação?", "No fluxo simulado do CineAstra, você declara a elegibilidade na compra. A conferência do comprovante é feita na entrada do cinema."],
];

export default function CinemaPartnerships() {
  const { list, category, setCategory, categories, benefits } = useCinemaPartnerships();

  return (
    <main className={styles.page}>
      <header className={styles.marquee}>
        <div className={styles.marqueeCopy}>
          <h1 className={typography.title}>Parcerias <span>e benefícios</span></h1>
          <p>Confira as vantagens em ingressos e bomboniere e saiba como aproveitar cada uma.</p>
        </div>
        <div className={styles.marqueePhoto} aria-hidden="true" />
      </header>

      <section className={styles.feature} aria-labelledby="partnerships-featured">
        <h2 className={`${typography.title} ${styles.sectionHeading}`} id="partnerships-featured">Em destaque</h2>
        <article className={styles.ticket}>
          <div className={styles.ticketCopy}>
            <div className={styles.partnerBrand}><span aria-hidden="true">nu</span>Nubank</div>
            <h3 className={typography.title}>Meia Nubank</h3>
            <p>Na compra da sessão, escolha Meia Nubank para pagar o mesmo valor da meia-entrada.</p>
            <div className={styles.actions}>
              <Link className={styles.primary} href="/cinema/filmes">
                Ver filmes e sessões <ArrowRight size={17} aria-hidden="true" />
              </Link>
              <a className={styles.secondary} href="#como-funciona">Como usar</a>
            </div>
          </div>
          <div className={styles.stub}>
            <small>Benefício simulado</small>
            <strong className={typography.title}>Meia</strong>
            <p>Mesmo preço da meia-entrada</p>
          </div>
        </article>
      </section>

      <div className={styles.lower}>
        <section aria-labelledby="partnerships-others">
          <h2 className={`${typography.title} ${styles.sectionHeading}`} id="partnerships-others">Outros parceiros</h2>
          {categories.length > 1 && (
            <div className={styles.filters} role="group" aria-label="Categorias das parcerias">
              {[null, ...categories].map(item => (
                <button key={item ?? "all"} type="button" aria-pressed={category === item} onClick={() => setCategory(item)}>
                  {item ?? "Todas"}
                </button>
              ))}
            </div>
          )}
          {benefits.length > 0 && (
            <ul className={styles.partnerList}>
              {benefits.map(item => {
                const image = item.image || (item.slug === "aurora-alimentos" ? "/parcerias/pipoca.jpg" : null);
                return (
                  <li key={item.id}>
                    <article className={styles.partnerCard}>
                      <div className={styles.partnerMedia}>
                        {image
                          ? <LoadingImage src={image} alt={item.imageAlt ?? ""} className="size-full object-cover" />
                          : <Handshake size={26} aria-hidden="true" />}
                      </div>
                      <div className={styles.partnerCopy}>
                        {item.tag && <p className={styles.tag}>{item.tag}</p>}
                        <h3 className={typography.title}>{item.title}</h3>
                        {item.summary && <p>{item.summary}</p>}
                        {item.description && <p>{item.description}</p>}
                        {item.href && <a href={item.href} {...(item.href.startsWith("https://") && { target: "_blank", rel: "noopener noreferrer" })}>
                          {item.ctaLabel || "Conhecer parceria"} <ArrowRight size={15} aria-hidden="true" />
                        </a>}
                      </div>
                    </article>
                  </li>
                );
              })}
            </ul>
          )}
          <ListStatus list={list} empty="Nenhuma outra parceria publicada no momento." more="Carregar mais parcerias" />
        </section>

        <section className={styles.conditions} id="como-funciona" aria-labelledby="partnerships-instructions">
          <h2 className={`${typography.title} ${styles.sectionHeading}`} id="partnerships-instructions">Como usar a Meia Nubank</h2>
          {questions.map(([question, answer], index) => (
            <details key={question} open={index === 0 || undefined}>
              <summary>{question}<ChevronDown size={16} aria-hidden="true" /></summary>
              <p>{answer}</p>
            </details>
          ))}
          <Link className={styles.secondary} href="/cinema/suporte">Falar com o CineAstra</Link>
        </section>
      </div>
    </main>
  );
}
