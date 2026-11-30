import assert from 'node:assert/strict'
import test from 'node:test'
import { passengerRouteGroup, planPassengerPrice, type PassengerRoute } from './passenger-prices'
const row=(id:string,returnTrip=false,band='1–4 persons'):PassengerRoute=>({id,serviceId:'lagoon',fromLabel:'Reykjavík',toLabel:`Blue Lagoon · Car · ${band}`,minutes:240,returnTrip,active:true,fromIsk:24000,km:49,override:true})
test('same passenger band on one-way and return routes targets the chosen journey only',()=>{
 const one=row('one'),back=row('return',true)
 assert.notEqual(passengerRouteGroup(one),passengerRouteGroup(back))
 assert.equal(planPassengerPrice([one,back],'return','1 - 4 persons','49500').id,'return')
 assert.equal(planPassengerPrice([one,back],'one','1–4 persons','24000').id,'one')
 const added=planPassengerPrice([one,back],'return','5–8 persons','61500')
 assert.equal(added.id,null);assert.equal(added.data.returnTrip,true);assert.equal(added.data.minutes,240);assert.equal(added.data.km,49);assert.equal(added.data.override,true)
})
test('passenger prices cannot guess a journey or choose between duplicates',()=>{
 assert.throws(()=>planPassengerPrice([], 'unknown','1–4 persons','100'))
 assert.throws(()=>planPassengerPrice([row('a'),row('b')],'a','1–4 persons','100'),/Duplicate/)
 for(const band of ['','Group','0–4 persons','8–5 persons','1–17 persons'])assert.throws(()=>planPassengerPrice([row('a')],'a',band,'100'))
 for(const price of ['','0','-1','1.5','NaN','2147483648'])assert.throws(()=>planPassengerPrice([row('a')],'a','1–4 persons',price))
})
