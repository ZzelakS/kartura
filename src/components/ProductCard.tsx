import { gallery, priceLabel, type Product } from '@/data/products'
import { imageUrl } from '@/lib/imagekit'

/** A quiet gold monogram stands in until a coming-soon piece has a photograph. */
function Monogram() {
  return (
    <div className="flex h-full w-full items-center justify-center">
      <span className="display text-[5.5rem] text-brass/70" aria-hidden="true">K</span>
    </div>
  )
}

export function ProductCard({ product, onOpen }: { product: Product; onOpen: (product: Product) => void }) {
  const [first, second] = gallery(product)
  const price = priceLabel(product)
  const soldOut = product.inStock === false && !product.comingSoon

  return (
    <button type="button" onClick={() => onOpen(product)} className="group block w-full text-left" aria-label={`View ${product.name}`}>
      <div className="plate relative aspect-[4/5] overflow-hidden">
        {first ? (
          <>
            <img src={imageUrl(first, 900)} alt="" loading="lazy" decoding="async" className="absolute inset-0 h-full w-full object-cover transition-transform duration-[1600ms] ease-silk group-hover:scale-[1.04]" />
            {second && <img src={imageUrl(second, 900)} alt="" loading="lazy" decoding="async" className="absolute inset-0 h-full w-full object-cover opacity-0 transition-[opacity,transform] duration-[1100ms] ease-silk group-hover:scale-[1.04] group-hover:opacity-100" />}
          </>
        ) : (
          <Monogram />
        )}
        {(soldOut || price.onSale) && !product.comingSoon && (
          <span className="absolute left-3 top-3 bg-paper px-3 py-1.5 text-xs tracking-wide">{soldOut ? 'Sold out' : 'Sale'}</span>
        )}
      </div>
      <div className="mt-5 flex items-baseline justify-between gap-4">
        <h3 className="display text-[1.3rem] leading-tight sm:text-[1.45rem]">{product.name}</h3>
        <p className="shrink-0 text-sm tabular-nums text-mocha">
          {product.comingSoon ? (
            'Coming soon'
          ) : soldOut ? (
            'Sold out'
          ) : (
            <>
              {price.was && <s className="mr-2 opacity-60">{price.was}</s>}
              <span className="text-ink">{price.text}</span>
            </>
          )}
        </p>
      </div>
      {(product.subtitle || product.tag) && (
        <p className="small mt-1.5 line-clamp-1">{[product.tag, product.subtitle].filter(Boolean).join(' · ')}</p>
      )}
    </button>
  )
}
