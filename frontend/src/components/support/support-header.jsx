import { ArrowLeft, ArrowRight, MessageSquare, Search, X } from "lucide-react";
import { useRef } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import ticketStyles from "@/components/cinema/ticket.module.css";
import styles from "./support-cinema.module.css";

const accountActions = {
  CLIENTE: { href: "#chamados", label: "Meus chamados" },
  ADMIN: { href: "/admin/suporte", label: "Abrir fila de suporte" },
  SUPERVISOR: { href: "/unidade/suporte", label: "Abrir meus chamados" },
  COLABORADOR: { href: "/unidade/suporte", label: "Abrir meus chamados" },
  FORNECEDOR: { href: "/fornecedor/suporte", label: "Abrir meus chamados" },
};
const signIn = { href: "/auth/login?next=%2Fcinema%2Fsuporte", label: "Entrar na conta" };
const streamingSignIn = { href: "/auth/login", label: "Entrar para acessar o suporte" };

export default function SupportHeader({ search, changeSearch, clearSearch, area, session }) {
  const searchInput = useRef(null);
  const streaming = area === "streaming";
  const backLink = (
    <Link href={streaming ? "/streaming/home" : "/cinema/home"} className="inline-flex min-h-10 items-center gap-2 rounded-sm text-sm font-medium text-muted-foreground hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring">
      <ArrowLeft size={16} aria-hidden="true" />
      {streaming ? "Voltar ao Streaming" : "Voltar ao início"}
    </Link>
  );
  const searchField = (
    <div className={styles.search}>
      <Search size={20} className={styles.searchIcon} aria-hidden="true" />
      <Input
        ref={searchInput}
        className={styles.input}
        type="search"
        value={search}
        onChange={changeSearch}
        placeholder={streaming ? "Digite uma dúvida, como “cancelamento”…" : "Ex.: ingresso, senha, reembolso"}
        aria-label="Pesquisar dúvidas"
        aria-controls="support-faq"
      />
      {search && <Button type="button" variant="ghost" size="icon"
        className="absolute right-2 size-9 rounded-full text-muted-foreground" aria-label="Limpar pesquisa"
        onClick={() => { clearSearch(); searchInput.current?.focus(); }}>
        <X size={18} aria-hidden="true" />
      </Button>}
    </div>
  );

  const role = session.user?.role;
  const action = role ? accountActions[role] : streaming ? streamingSignIn : signIn;
  const contactCopy = streaming
    ? role === "CLIENTE" ? null : role ? "Abra o suporte no painel da sua conta." : "Entre para abrir chamados, consultar respostas e usar a assistente."
    : role === "CLIENTE" ? "Abra um chamado ou veja as respostas do atendimento."
      : role ? "Acesse o suporte pelo painel da sua conta." : "Entre na sua conta para abrir chamados e acompanhar as respostas.";

  return (
    <header className={styles.wrap}>
      <div className={styles.back}>{backLink}</div>
      <div className={styles.ticket}>
        <div className={styles.intro}>
          <h1 className={`${ticketStyles.title} ${styles.title}`}>
            {streaming ? "Ajuda do Streaming" : <>Como podemos<br />te ajudar?</>}
          </h1>
          <p className={styles.subtitle}>{streaming
            ? "Consulte dúvidas sobre assinatura, cobrança, perfis e reprodução."
            : "Tire dúvidas sobre suas compras, sua conta e os serviços do CineAstra."}</p>
          {searchField}
        </div>
        <aside className={styles.stub} aria-labelledby="support-contact-title">
          <MessageSquare size={22} aria-hidden="true" />
          <h2 id="support-contact-title" className={ticketStyles.title}>{streaming ? "Atendimento da sua conta" : "Fale com o suporte"}</h2>
          {session.loading ? <p role="status">Verificando sua conta…</p> : <>
            {contactCopy && <p>{contactCopy}</p>}
            {action && <Link href={action.href} className={styles.action}>
              {action.label} <ArrowRight size={16} aria-hidden="true" />
            </Link>}
          </>}
        </aside>
      </div>
    </header>
  );
}
