import { BENEFITS } from "./data"
import ticket from "../ticket.module.css"
import styles from "./experience-sections.module.css"

export default function ExperienceBenefits() {
  return (
      <section className="mx-auto max-w-[1600px] px-5 pb-12 md:px-10 md:pb-16" aria-labelledby="experience-benefits-title">
        <h2 id="experience-benefits-title" className={`${ticket.title} ${styles.benefitsTitle}`}>O que faz parte da experiência</h2>
        <ul className={styles.reel} role="list">
          {BENEFITS.map(({ icon: Icon, title, text }) => (
            <li key={title}>
              <Icon className="mb-2 size-5 text-primary" aria-hidden="true" />
              <h3 className={ticket.title}>{title}</h3>
              <p>{text}</p>
            </li>
          ))}
        </ul>
      </section>
  )
}
