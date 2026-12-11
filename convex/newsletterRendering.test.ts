import {createElement} from 'react'
import {renderToString} from 'react-dom/server'
import {act,create,type ReactTestRenderer} from 'react-test-renderer'
import {afterEach,expect,test,vi} from 'vitest'
import type {Product} from '../src/data/products'
const mocks=vi.hoisted(()=>({request:vi.fn()}))
vi.mock('../src/lib/newsletter',()=>({newsletterRequest:mocks.request}))
import {Newsletter} from '../src/components/Newsletter'
import {ProductCard} from '../src/components/ProductCard'
afterEach(()=>{vi.unstubAllGlobals();mocks.request.mockReset()})
test('sold-out and coming-soon cards say so instead of showing a price',()=>{vi.stubGlobal('window',{matchMedia:()=>({matches:false})});const base:Product={id:'test',name:'Test perfume',subtitle:'Example',tag:'',price:100,image:'/example.jpg',category:'perfumes',family:'',detail:'',specs:[],active:true,order:0,inStock:false};const sold=renderToString(createElement(ProductCard,{product:base,onOpen:()=>{}}));expect(sold).toContain('Sold out');expect(sold).not.toContain('$100');expect(sold).not.toContain('Add to bag');const soon=renderToString(createElement(ProductCard,{product:{...base,inStock:true,comingSoon:true,image:''},onOpen:()=>{}}));expect(soon).toContain('Coming soon');expect(soon).not.toContain('$100');const sized=renderToString(createElement(ProductCard,{product:{...base,inStock:true,options:[{name:'15 ml',price:45},{name:'50 ml',price:90}]},onOpen:()=>{}}));expect(sized).toContain('From $45')})
test('newsletter form sends explicit consent and displays queued confirmation feedback without sending real email',async()=>{
 mocks.request.mockResolvedValue('Check your inbox for a confirmation link.')
 vi.stubGlobal('FormData',class{get(){return ''}})
 let renderer:ReactTestRenderer
 act(()=>{renderer=create(createElement(Newsletter))})
 act(()=>renderer!.root.findByProps({type:'email'}).props.onChange({target:{value:'test@example.com'}}))
 act(()=>renderer!.root.findByProps({type:'checkbox'}).props.onChange({target:{checked:true}}))
 await act(async()=>{await renderer!.root.findByType('form').props.onSubmit({preventDefault(){},currentTarget:{}})})
 expect(mocks.request).toHaveBeenCalledWith('subscribe',{email:'test@example.com',consent:true,website:''});expect(JSON.stringify(renderer!.toJSON())).toContain('Check your inbox');expect(renderer!.root.findByProps({type:'checkbox'}).props.checked).toBe(false)
 act(()=>renderer!.unmount())
})
