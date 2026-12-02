export const money = (value) => Number(value || 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" })

export function cartTicketDetails(item) {
  const separator = item.description?.lastIndexOf(" • ") ?? -1
  const [, schedule = item.details, seat] = item.details?.match(/^(.*?)\s*[•·]\s*Assento:\s*(.+)$/i) ?? []
  const [, date, time] = schedule?.match(/^(.+?)\s+às\s+(\d{1,2}:\d{2})$/i) ?? []

  return {
    film: separator >= 0 ? item.description.slice(0, separator) : item.description || item.name,
    cinema: separator >= 0 ? item.description.slice(separator + 3) : null,
    schedule,
    seat,
    date,
    time,
  }
}
