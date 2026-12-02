const currency=new Intl.NumberFormat('pt-BR',{style:'currency',currency:'BRL'});
const labels={PROMOTION:'Promoção',TUESDAY_PROMOTION:'Terça de Cinema',SUBSCRIPTION:'Benefício da assinatura',COUPON:'Cupom',COMBO:'Desconto do combo'};
const hasDiscount=(price,originalPrice)=>Number.isFinite(Number(originalPrice))&&Number(originalPrice)>Number(price);

export function ProductDiscount({price,originalPrice,discountSources=[]}){
 if(!hasDiscount(price,originalPrice))return null;
 const names=(Array.isArray(discountSources)?discountSources:[]).map(source=>labels[source]).filter(Boolean);
 return <span className="block text-xs font-semibold text-primary">{names.join(' · ')||'Desconto aplicado'}</span>;
}

export default function ProductPrice({price,originalPrice,discountSources=[],note,showDiscount=true}){
 const discounted=hasDiscount(price,originalPrice);
 return <span className="block space-y-1">
  {discounted&&<span className="block text-xs text-muted-foreground"><span className="sr-only">De </span><s>{currency.format(Number(originalPrice))}</s></span>}
  <strong className="block font-black">{discounted&&<span className="sr-only">Por </span>}{currency.format(Number(price))}</strong>
  {showDiscount&&discounted&&<ProductDiscount price={price} originalPrice={originalPrice} discountSources={discountSources} />}
  {note&&<span className="block text-xs text-muted-foreground">{note}</span>}
 </span>;
}
