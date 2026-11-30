import { normalizePlace, customerPlaceLabel } from '@/lib/booking/listings'

export type PassengerRoute = { id:string; serviceId:string|null; fromLabel:string; toLabel:string; minutes:number|null; km?:number|null; returnTrip:boolean; override?:boolean; active:boolean; fromIsk:number }
export function passengerRouteGroup(route:PassengerRoute) {
 return JSON.stringify([route.serviceId,normalizePlace(route.fromLabel),normalizePlace(customerPlaceLabel(route)),route.minutes,route.returnTrip])
}
export function passengerBand(label:string) {
 const match=label.trim().match(/^(\d+)\s*[–—-]\s*(\d+)\s*persons$/i)
 if(!match||Number(match[1])<1||Number(match[2])>16||Number(match[1])>Number(match[2]))throw Error('Enter a passenger range such as 1–4 persons, between 1 and 16.')
 return `${Number(match[1])}–${Number(match[2])} persons`
}
export function passengerPrice(value:string) {
 const amount=Number(value)
 if(!value.trim()||!Number.isInteger(amount)||amount<1||amount>2147483647)throw Error('Enter a whole-number price in ISK greater than zero.')
 return amount
}
export function planPassengerPrice(rows:PassengerRoute[],templateId:string,label:string,price:string) {
 const template=rows.find(row=>row.id===templateId)
 if(!template)throw Error('Choose the journey this passenger price belongs to. Create its first route in Routes if needed.')
 const band=passengerBand(label),amount=passengerPrice(price)
 const matches=rows.filter(row=>{
  const match=row.toLabel.match(/(\d+)\s*[–—-]\s*(\d+)\s*persons/i)
  return passengerRouteGroup(row)===passengerRouteGroup(template)&&!!match&&`${Number(match[1])}–${Number(match[2])} persons`===band
 })
 if(matches.length>1)throw Error('Duplicate prices exist for this journey and passenger range. Resolve them in Routes first.')
 if(matches[0])return {id:matches[0].id,data:{fromIsk:amount}}
 return {id:null,data:{serviceId:template.serviceId,fromLabel:template.fromLabel,toLabel:`${customerPlaceLabel(template)} · Car · ${band}`,minutes:template.minutes,km:template.km??null,returnTrip:template.returnTrip,override:template.override??false,active:template.active,fromIsk:amount}}
}
