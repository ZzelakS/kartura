import { whatsappLink } from '@/data/contact'
import type { Product } from '@/data/products'
import { useCatalogue } from '@/store/catalogue'
import { ProductCard } from './ProductCard'
import { Reveal } from './Reveal'

export function Collection({ onOpen }: { onOpen: (product: Product) => void }) {
  const { products, loading } = useCatalogue()

  return (
    <section id="collection" className="mx-auto max-w-[1500px] px-6 py-28 md:px-10 md:py-40">
      <div className="grid items-end gap-8 md:grid-cols-12">
        <Reveal className="md:col-span-7">
          <h2 className="display text-[clamp(2.7rem,6vw,5.6rem)]">The collection</h2>
        </Reveal>
        <Reveal delay={0.12} className="md:col-span-4 md:col-start-9">
          <p className="lede">Perfumes, bags and purses, each one made to resonate.</p>
        </Reveal>
      </div>

      {loading ? (
        <div className="mt-16 grid grid-cols-2 gap-x-4 gap-y-14 md:gap-x-8 lg:grid-cols-3" aria-hidden="true">
          {[0, 1, 2].map((i) => <div key={i} className="shimmer aspect-[4/5]" />)}
        </div>
      ) : products.length === 0 ? (
        <Reveal className="mt-16 max-w-xl border-t border-ink/15 pt-10">
          <p className="display text-[1.9rem] leading-snug">The collection is being prepared.</p>
          <p className="mt-4 text-mocha">Message us to hear what is coming, or to ask about a piece you have in mind.</p>
          <a href={whatsappLink('the collection')} target="_blank" rel="noopener noreferrer" className="link mt-7 inline-block">Message us on WhatsApp</a>
        </Reveal>
      ) : (
        <ul className="mt-16 grid grid-cols-2 gap-x-4 gap-y-14 md:gap-x-8 lg:grid-cols-3 lg:gap-y-24 lg:[&>li:nth-child(3n+2)]:mt-20">
          {products.map((product, index) => (
            <Reveal as="li" key={product.id} delay={(index % 3) * 0.08}>
              <ProductCard product={product} onOpen={onOpen} />
            </Reveal>
          ))}
        </ul>
      )}
    </section>
  )
}
