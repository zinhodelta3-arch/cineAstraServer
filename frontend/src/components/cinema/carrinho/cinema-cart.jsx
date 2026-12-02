"use client"

import { ArrowLeft } from "lucide-react"
import { Button } from "@/components/ui/button"
import useCinemaCart from "@/hooks/cinema/carrinho/use-cinema-cart"
import { useSession } from "@/hooks/auth/use-session"
import CartItem from "./cart-item"
import EmptyCart from "./empty-cart"
import CartSummary from "./cart-summary"
import CartSnacks from "./cart-snacks"
import { cartTicketDetails } from "./cart-utils"
import styles from "./cart-layout.module.css"
import layout from "@/components/checkout/checkout-layout.module.css"

export default function CinemaCart() {
  const { user, loading } = useSession()
  if (loading) return <main className="mx-auto w-full max-w-6xl p-8" role="status">Verificando sua conta…</main>
  return <AccountCart key={user?.id ?? "guest"} />
}

function AccountCart() {
  const { items, itemCount, increase, decrease, remove, goBack, summary, savedForLater, resumeSavedItems } = useCinemaCart()
  const tickets = items.filter(item => item.purchaseKind === "SESSION").map(item => ({ item, ...cartTicketDetails(item) }))
  const products = items.filter(item => item.purchaseKind !== "SESSION")
  const firstTicket = tickets[0]
  const sharedCinema = firstTicket?.cinema && tickets.every(ticket => ticket.cinema === firstTicket.cinema && ticket.item.localId === firstTicket.item.localId) ? firstTicket.cinema : null
  const sharedDate = firstTicket?.date && tickets.every(ticket => ticket.date === firstTicket.date) ? firstTicket.date : null
  const ticketContext = [sharedCinema, sharedDate].filter(Boolean).join(" · ")
  const ticketCount = tickets.reduce((count, { item }) => count + item.quantity, 0)
  const savedItemsNotice = savedForLater.length > 0 && (
    <section className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-dashed border-border bg-card p-4" aria-label="Itens para outro pedido">
      <div>
        <h2 className="font-semibold">Itens guardados para outro pedido</h2>
        <p className="mt-1 text-sm text-muted-foreground">{items.length ? "Esses itens ficam disponíveis quando seu carrinho estiver vazio." : "Retome os itens de um cinema por vez."}</p>
      </div>
      {!items.length && <Button variant="outline" onClick={resumeSavedItems}>Retomar itens guardados</Button>}
    </section>
  )

  return (
    <main className="min-h-[70vh] flex-1 bg-background text-foreground">
      <div className={`${layout.shell} pb-12`}>
        <div className={`${layout.topbar} flex-wrap justify-between max-[600px]:pb-5`}>
          <div><h1 className={"f-display " + styles.title}>Meu carrinho<span className="text-primary">.</span></h1><p className="mt-2 text-sm text-muted-foreground">{itemCount === 1 ? "1 item adicionado" : `${itemCount} itens adicionados`}</p></div>
          <Button variant="outline" onClick={goBack}><ArrowLeft className="size-4" /> Voltar</Button>
        </div>

        {items.length === 0 ? (
          <>{savedItemsNotice}<EmptyCart /></>
        ) : (
          <div className={`${layout.grid} ${styles.layout}`}>
            <section aria-label="Itens do carrinho" className={styles.cartColumn}>
              {savedItemsNotice}
              {tickets.length > 0 && <section className={styles.manifest} aria-labelledby="cart-tickets-title">
                <header className={styles.manifestHead}>
                  <div>
                    <h2 id="cart-tickets-title" className={`f-display ${styles.sectionTitle}`}>Ingressos</h2>
                    {ticketContext && <p className="mt-1 text-sm text-muted-foreground">{ticketContext}</p>}
                  </div>
                  <span className="shrink-0 text-xs text-muted-foreground">{ticketCount} {ticketCount === 1 ? "ingresso" : "ingressos"}</span>
                </header>
                <ul>
                  {tickets.map(({ item, ...ticket }) => (
                    <CartItem key={item.type + item.id + item.details} item={item} ticket={ticket} sharedCinema={sharedCinema} sharedDate={sharedDate} remove={remove} />
                  ))}
                </ul>
              </section>}
              {products.length > 0 && <section aria-labelledby="cart-products-title">
                <h2 id="cart-products-title" className={`f-display ${styles.sectionTitle}`}>Lanches no pedido</h2>
                <ul className={styles.products}>
                  {products.map(item => (
                    <CartItem key={item.type + item.id + item.details} item={item} decrease={decrease} increase={increase} remove={remove} />
                  ))}
                </ul>
              </section>}
              <CartSnacks session={summary.session} coupon={summary.coupon} enabled={!summary.issue} ticketItems={items} />
            </section>

            <CartSummary items={items} {...summary} />
          </div>
        )}
      </div>
    </main>
  )
}
