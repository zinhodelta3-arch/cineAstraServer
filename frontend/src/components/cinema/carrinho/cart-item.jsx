import { Minus, Plus, ShoppingBag, Ticket, Trash2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import LoadingImage from "@/components/ui/loading-image"
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { money } from "./cart-utils"
import ProductPrice, { ProductDiscount } from "../astrasnack/product-price"
import styles from "./cart-layout.module.css"

export default function CartItem({ item, ticket, sharedCinema, sharedDate, decrease, increase, remove }) {
  const price = <ProductPrice
    price={item.price}
    originalPrice={!ticket || (item.quoted && item.discountSources?.includes("TUESDAY_PROMOTION")) ? item.originalPrice : null}
    discountSources={item.discountSources}
    showDiscount={Boolean(ticket)}
    note={`Por unidade · ${item.quoted ? "cotado" : "estimado"}`}
  />

  if (ticket) {
    const { film, cinema, schedule, time, seat } = ticket
    const removeLabel = seat ? `Remover ingresso do assento ${seat}` : `Remover ingresso de ${film}`

    return (
      <li className={styles.ticket}>
        <div className={styles.ticketMain}>
          <ItemImage item={item} className={styles.poster} />
          <div className="min-w-0 self-center">
            <h3 className={styles.film}>{film}</h3>
            {cinema && !sharedCinema && <p className="mt-1 text-sm text-muted-foreground">{cinema}</p>}
            <p className="mt-1 flex flex-wrap items-baseline gap-x-2 gap-y-1 text-sm text-muted-foreground">
              {schedule && <strong className="text-foreground">{sharedDate ? time : schedule}</strong>}
              {schedule && <span className="text-primary" aria-hidden="true">·</span>}
              <span>{item.quantity > 1 && `${item.quantity} × `}{item.name}</span>
            </p>
          </div>
        </div>
        <div className={styles.stub}>
          {seat && <div className={styles.seat}><span>Assento</span><strong>{seat}</strong></div>}
          <div className={styles.ticketPrice}>
            {price}
            {item.quantity > 1 && <p className="mt-1 text-sm font-bold">Total {money(item.price * item.quantity)}</p>}
            <Dialog>
            <DialogTrigger render={
              <Button type="button" variant="ghost" size="sm" className={styles.removeTicket} aria-label={removeLabel} />
            }>
              <Trash2 className="size-4" aria-hidden="true" /> <span>Remover</span>
            </DialogTrigger>
            <DialogContent role="alertdialog" showCloseButton={false}>
              <DialogHeader>
                <DialogTitle>Remover ingresso?</DialogTitle>
                <DialogDescription>{seat ? `O ingresso do assento ${seat} será retirado do carrinho.` : "O ingresso será retirado do carrinho."}</DialogDescription>
              </DialogHeader>
              <DialogFooter>
                <DialogClose render={<Button variant="outline" />}>Cancelar</DialogClose>
                <DialogClose render={<Button variant="destructive" onClick={() => remove(item)} />}>Remover ingresso</DialogClose>
              </DialogFooter>
            </DialogContent>
            </Dialog>
          </div>
        </div>
      </li>
    )
  }

  return (
    <li className={styles.product}>
      <div className="flex min-w-0 items-center gap-3">
        <ItemImage item={item} className="size-12 rounded-md" />
        <div className="min-w-0 wrap-anywhere">
          <p className="text-xs text-muted-foreground">{item.category}</p>
          <h3 className="text-sm font-bold">{item.name}</h3>
          {item.description && <p className="text-xs text-muted-foreground">{item.description}</p>}
          {item.details && <p className="text-xs text-muted-foreground">{item.details}</p>}
          <ProductDiscount price={item.price} originalPrice={item.originalPrice} discountSources={item.discountSources} />
        </div>
      </div>
      <div className={styles.productActions}>
        <div className={styles.productPrice}>
          {price}
          {item.quantity !== 1 && <p className="mt-1 text-xs font-bold">Subtotal {money(item.price * item.quantity)}</p>}
        </div>
        <div className={styles.stepper}>
          <Button variant="outline" size="icon-sm" aria-label={`Diminuir quantidade de ${item.name}`} onClick={() => decrease(item)}><Minus /></Button>
          <span className="min-w-4 text-center text-sm font-bold tabular-nums">{item.quantity}</span>
          <Button variant="outline" size="icon-sm" disabled={item.quantity >= 100} aria-label={`Aumentar quantidade de ${item.name}`} onClick={() => increase(item)}><Plus /></Button>
        </div>
        <Button variant="ghost" size="icon-sm" className={styles.removeProduct} aria-label={`Remover ${item.name}`} onClick={() => remove(item)}><Trash2 /></Button>
      </div>
    </li>
  )
}

function ItemImage({ item, className }) {
  const Icon = item.type === "ticket" ? Ticket : ShoppingBag
  return (
    <div className={`grid shrink-0 place-items-center overflow-hidden bg-muted ${className}`}>
      {item.image
        ? <LoadingImage src={item.image} alt="" loading="lazy" decoding="async" className="h-full w-full object-cover" />
        : <Icon className="size-6 text-primary" aria-hidden="true" />}
    </div>
  )
}
