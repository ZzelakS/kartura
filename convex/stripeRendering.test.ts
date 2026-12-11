import {createElement} from 'react'
import {renderToString} from 'react-dom/server'
import {afterEach,expect,test,vi} from 'vitest'
import {starterServices as services} from '../shared/services'
const extras:{name:string;price:number}[]=[]
vi.mock('../src/components/Lightbox',()=>({Lightbox:({children}:any)=>children}))
vi.mock('../src/store/services',()=>({useServices:()=>({services,extras})}))
vi.mock('../src/lib/stripe',()=>({affirmEnabled:true,readPendingStripe:()=>null,pendingStripeUrl:()=>'',startStripeCheckout:vi.fn()}))
import {PaymentModal} from '../src/components/PaymentModal'
afterEach(()=>vi.unstubAllGlobals())
test('product checkout offers card and Affirm through Stripe without raw card fields or old gateway scripts',()=>{
 const html=renderToString(createElement(PaymentModal,{open:true,subtotal:300,onClose(){},onSuccess(){}}))
 expect(html).toContain('Pay over time with Affirm');expect(html).toContain('Stripe’s secure page');expect(html).toContain('$310');expect(html).toContain('Pickup in Baltimore');expect(html).not.toContain('cardNumber');expect(html).not.toContain('cardCode');expect(html).not.toContain('Authorize.net');expect(html).not.toContain('Accept.js')
})
test('a $20 appointment deposit shows the correct balance and asks for no shipping address or Affirm',()=>{
 const s=services.find(s=>s.id==='scent-consultation')!
 const html=renderToString(createElement(PaymentModal,{open:true,subtotal:20,booking:{serviceId:s.id,variation:s.variations[0].name,extras:[],date:'2099-01-06',time:'12:00',notes:'',policyAccepted:true},onClose(){},onSuccess(){}}))
 expect(html).toContain('$20');expect(html).toContain('$40');expect(html).toContain('Balance at your appointment');expect(html).not.toContain('Pay over time with Affirm');expect(html).not.toContain('shipping.firstName');expect(html).toContain('billing.firstName')
})
test('a $50 Fragrance Bar deposit comes off the total instead of adding to it',()=>{
 const s=services.find(s=>s.id==='fragrance-bar')!
 const html=renderToString(createElement(PaymentModal,{open:true,subtotal:50,booking:{serviceId:s.id,variation:'Up to 30 guests',extras:[],date:'2099-01-06',time:'12:00',notes:'',policyAccepted:true},onClose(){},onSuccess(){}}))
 expect(html).toContain('$500');expect(html).toContain('$50');expect(html).toContain('$450')
})
