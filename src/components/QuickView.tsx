import { useEffect, useRef, useState } from 'react'
import { gallery, usd, type Product } from '@/data/products'
import { whatsappLink } from '@/data/contact'
import { imageUrl } from '@/lib/imagekit'
import { effectivePrice, isOnSale, unitPrice } from '../../shared/pricing'
import { Drawer } from './Drawer'
import { ImageViewer } from './ImageViewer'

interface QuickViewProps {
  product: Product | null
  open: boolean
  onClose: () => void
  onAdd: (product: Product, option?: string) => void
}

export function QuickView({ product, open, onClose, onAdd }: QuickViewProps) {
  const [option, setOption] = useState<string | undefined>()
  const [photo, setPhoto] = useState(0)
  const [viewing, setViewing] = useState(false)
  const strip = useRef<HTMLDivElement>(null)

  useEffect(() => {
    setOption(product?.options?.[0]?.name)
    setPhoto(0)
    strip.current?.scrollTo({ left: 0 })
  }, [product?.id])

  if (!product) return <Drawer open={false} onClose={onClose} title="Product"><div /></Drawer>

  const photos = gallery(product)
  const soldOut = product.inStock === false
  const buyable = !product.comingSoon && !soldOut
  // The default size is selected in an effect, so the very first render has none yet.
  const chosen = product.options?.find((item) => item.name === option) ?? product.options?.[0]
  const price = chosen ? effectivePrice(chosen) : buyable ? unitPrice(product) : 0
  const sale = chosen ? isOnSale(chosen) : isOnSale(product)
  const was = chosen ? chosen.price : product.price
  const optionLabel = product.category === 'perfumes' ? 'Size' : 'Option'

  const onScroll = () => {
    const node = strip.current
    if (!node) return
    setPhoto(Math.round(node.scrollLeft / node.clientWidth))
  }

  const footer = product.comingSoon ? (
    <a href={whatsappLink(product.name)} target="_blank" rel="noopener noreferrer" className="btn w-full">Ask about this piece</a>
  ) : soldOut ? (
    <a href={whatsappLink(`${product.name} (sold out)`)} target="_blank" rel="noopener noreferrer" className="btn w-full">Ask when it returns</a>
  ) : (
    <button type="button" className="btn btn-solid w-full" onClick={() => { onAdd(product, chosen?.name); onClose() }}>
      Add to bag · {usd.format(price)}
    </button>
  )

  return (
    <>
      <Drawer open={open} onClose={onClose} title={product.name} wide footer={footer}>
        <div>
          {photos.length > 0 ? (
            <div className="relative">
              <div ref={strip} onScroll={onScroll} className="flex snap-x snap-mandatory overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                {photos.map((src, index) => (
                  <button key={src} type="button" onClick={() => setViewing(true)} aria-label={`Enlarge photo ${index + 1} of ${photos.length}`} className="plate block aspect-[4/5] max-h-[60svh] w-full shrink-0 snap-center">
                    <img src={imageUrl(src, 1000)} alt={index === 0 ? product.name : ''} className="h-full w-full object-cover" />
                  </button>
                ))}
              </div>
              {photos.length > 1 && (
                <div className="absolute bottom-4 left-0 right-0 flex justify-center gap-2" aria-hidden="true">
                  {photos.map((src, index) => <span key={src} className={`h-[3px] rounded-full bg-paper transition-all duration-500 ease-silk ${index === photo ? 'w-7 opacity-100' : 'w-3 opacity-60'}`} />)}
                </div>
              )}
            </div>
          ) : (
            <div className="plate flex aspect-[4/5] items-center justify-center"><span className="display text-[8rem] text-brass/70" aria-hidden="true">K</span></div>
          )}

          <div className="space-y-8 px-6 py-8 sm:px-8">
            <div>
              <div className="flex items-baseline justify-between gap-4">
                <h3 className="display text-[2rem] leading-tight">{product.name}</h3>
                <p className="shrink-0 text-lg tabular-nums">
                  {product.comingSoon ? <span className="text-sm text-mocha">Coming soon</span> : soldOut ? <span className="text-sm text-mocha">Sold out</span> : (
                    <>
                      {sale && <s className="mr-2 text-sm opacity-55">{usd.format(was)}</s>}
                      {usd.format(price)}
                    </>
                  )}
                </p>
              </div>
              {(product.tag || product.family) && <p className="small mt-1">{[product.tag, product.family].filter(Boolean).join(' · ')}</p>}
              <p className="mt-5 leading-7 text-mocha">{product.subtitle}</p>
            </div>

            {buyable && product.options && product.options.length > 0 && (
              <fieldset>
                <legend className="label mb-3">{optionLabel}</legend>
                <div className="flex flex-wrap gap-2.5" role="radiogroup" aria-label={optionLabel}>
                  {product.options.map((item) => (
                    <button key={item.name} type="button" role="radio" aria-checked={item.name === chosen?.name} onClick={() => setOption(item.name)} className="pill">
                      {item.name}<span className="ml-2 opacity-70">{usd.format(effectivePrice(item))}</span>
                    </button>
                  ))}
                </div>
              </fieldset>
            )}

            {product.detail && <p className="whitespace-pre-line leading-7 text-mocha">{product.detail}</p>}

            {product.specs.length > 0 && (
              <dl className="border-t border-ink/12">
                {product.specs.map((spec) => (
                  <div key={`${spec.label}-${spec.value}`} className="grid grid-cols-[7rem_1fr] gap-4 border-b border-ink/12 py-3.5 text-sm">
                    <dt className="text-mocha">{spec.label}</dt>
                    <dd>{spec.value}</dd>
                  </div>
                ))}
              </dl>
            )}
          </div>
        </div>
      </Drawer>
      <ImageViewer open={viewing} name={product.name} photos={photos} index={photo} onIndexChange={setPhoto} onClose={() => setViewing(false)} />
    </>
  )
}
