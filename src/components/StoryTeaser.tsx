import { Link } from 'react-router-dom'
import { Reveal } from './Reveal'

/** Type only. The portrait belongs to the Story page, and no photograph appears twice on the site. */
export function StoryTeaser() {
  return (
    <section className="bg-linen">
      <div className="mx-auto max-w-[1500px] px-6 py-32 md:px-10 md:py-48">
        <Reveal>
          <h2 className="display max-w-5xl text-[clamp(2.4rem,5.4vw,5rem)] leading-[1.08]">A beautiful fragrance does not simply sit on your skin.</h2>
        </Reveal>
        <Reveal delay={0.14} className="mt-12 grid md:grid-cols-12">
          <div className="md:col-span-5 md:col-start-8">
            <p className="lede">It can remind you of a person, a season, a place, or a version of yourself you had almost forgotten. Karturah began there.</p>
            <Link to="/story" className="link mt-9 inline-block">Read the story</Link>
          </div>
        </Reveal>
      </div>
    </section>
  )
}
