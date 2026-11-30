import assert from 'node:assert/strict'
import test from 'node:test'
import React from 'react'
import {renderToStaticMarkup} from 'react-dom/server'
import {PublishedServicesView} from './PublishedServices'
import {publishedListings, type CatalogueService} from '@/lib/booking/listings'
const services:CatalogueService[] = ['AIRPORT','TAXI','TOUR','DRIVER','CUSTOM'].map(kind=>({id:kind,kind,titleEn:`Published ${kind}`,active:true,fromIsk:kind==='AIRPORT'?null:15000}))
const render=(kinds?:string[],missingOnly=false)=>renderToStaticMarkup(React.createElement(PublishedServicesView,{services,listings:publishedListings([],services).map(item=>({...item,iskPerEur:150})),error:'',retry:()=>{},kinds,missingOnly}))
test('services page shows every active service, with real fares or enquiry access',()=>{
 const html=render()
 for(const service of services)assert(html.includes(service.titleEn))
 assert(html.includes('Request a quote'))
 assert(html.includes('Book Now'))
 assert(html.includes('€100'))
 assert(!html.includes('listing=AIRPORT'))
})
test('category pages include missing services and exclude other categories and duplicate priced cards',()=>{
 const html=render(['AIRPORT','TAXI'],true)
 assert(html.includes('Published AIRPORT'))
 assert(!html.includes('Published TAXI'))
 assert(!html.includes('Published TOUR'))
 assert(!html.includes('Published DRIVER'))
 assert(!html.includes('Published CUSTOM'))
})
test('unpublished services are hidden; empty catalogue has a useful state',()=>{
 const html=renderToStaticMarkup(React.createElement(PublishedServicesView,{services:services.map(s=>({...s,active:false})),listings:[],error:'',retry:()=>{}}))
 assert(html.includes('No services published yet'))
 assert(!html.includes('Published AIRPORT'))
})
