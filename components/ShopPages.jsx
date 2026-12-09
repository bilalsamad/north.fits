import ProductGrid from "./ProductGrid";
import { productPath } from "../lib/shop";

function collectionLink(products, slug, fallback) {
  return products.some(product => product.slug === slug) ? productPath(slug) : fallback;
}

export function IndexPageContent({ products }) {
  return (
    <main>
      <section className={"hero"}>
        <div className={"hero-floaters"} aria-hidden={"true"}>
          <span className={"floater f1"} />
          <span className={"floater f2"} />
          <span className={"floater f3"} />
          <span className={"floater f4"} />
          <span className={"floater f5"} />
        </div>
        <div className={"container hero-inner"}>
          <div className={"hero-copy"}>
            <p className={"eyebrow"} data-hero-eyebrow="">{"North Fits · Autumn / Winter ’26"}</p>
            <h1 data-hero-title="">{"Tailored to be"}
              <br />
              <em>{"Noticed."}</em>
            </h1>
            <p className={"lead"} data-hero-lead="">{"Premium fits, modern silhouettes and precision tailoring — trousers and outfits crafted for the man who leads the room."}</p>
            <div className={"hero-cta"}>
              <a href={"/arrivals"} className={"btn btn-solid"}>{"Shop New Arrivals"}</a>
              <a href={"/collections"} className={"btn btn-ghost"}>{"Explore Collections"}</a>
            </div>
            <ul className={"hero-meta"}>
              <li>{"25+ Curated Styles"}</li>
              <li>{"Premium Fabrics"}</li>
              <li>{"Made to Fit"}</li>
            </ul>
          </div>
          <div className={"hero-visual"}>
            <div className={"brand-stage"}>
              <span className={"brand-frame seal-center"}>
                <img src={"/NORTH%20FITS%20LOGO.png"} alt={"North Fits logo"} />
              </span>
              <svg className={"seal-ring"} viewBox={"0 0 220 220"} aria-hidden={"true"}>
                <defs>
                  <path id={"seal-circle"} d={"M110,110 m-92,0 a92,92 0 1,1 184,0 a92,92 0 1,1 -184,0"} />
                </defs>
                <text className={"seal-text"}>
                  <textPath href={"#seal-circle"}>{"\n                NORTH FITS · PREMIUM OUTFITS · TAILORED TROUSERS · NORTH FITS ·\n              "}</textPath>
                </text>
              </svg>
              <svg className={"wave-lines"} viewBox={"0 0 260 60"} preserveAspectRatio={"none"} aria-hidden={"true"}>
                <path className={"w1"} d={"M0 30 Q 32 4 65 30 T 130 30 T 195 30 T 260 30"} />
                <path className={"w2"} d={"M0 40 Q 32 16 65 40 T 130 40 T 195 40 T 260 40"} />
              </svg>
              <span className={"spark s1"} />
              <span className={"spark s2"} />
              <span className={"spark s3"} />
              <span className={"spark s4"} />
              <span className={"spark s5"} />
              <span className={"spark s6"} />
              <span className={"spark s7"} />
            </div>
          </div>
        </div>
      </section>
      <section className={"poster"}>
        <div className={"poster-media"} style={{"backgroundImage": "url('/uploads/hero.png')"}} />
        <div className={"poster-overlay"} />
        <div className={"container poster-inner"}>
          <a href={"/collections"} className={"btn btn-solid"}>{"Shop the Collection"}</a>
        </div>
      </section>
      <section className={"section"} id={"collections"}>
        <div className={"container"}>
          <div className={"section-head"}>
            <p className={"eyebrow"}>{"Shop by Category"}</p>
            <h2>{"Signature Collections"}</h2>
          </div>
          <div className={"collections"}>
            <a href={collectionLink(products, "signature-hoodie", "/tops")} className={"collection-item"} data-collection={"0"}>
              <div className={"collection-visual vis-outfits"} style={{"background": "url('/uploads/sign1.jpeg') center/contain no-repeat"}}>
                <span className={"collection-chip"}>{"Shop Hoodies"}</span>
              </div>
              <div className={"collection-meta"}>
                <h3>{"Signature Hoodie"}</h3>
                <p>{"Premium heavy fabric · Relaxed fit · Everyday layer"}</p>
              </div>
            </a>
            <a href={collectionLink(products, "signature-hoodie", "/tops")} className={"collection-item"} data-collection={"1"}>
              <div className={"collection-visual vis-outfits"} style={{"background": "url('/uploads/sign2.jpg') center/contain no-repeat"}}>
                <span className={"collection-chip"}>{"Shop Tops"}</span>
              </div>
              <div className={"collection-meta"}>
                <h3>{"Signature Tops"}</h3>
                <p>{"Complete looks · Co-ords · Limited sets"}</p>
              </div>
            </a>
          </div>
        </div>
      </section>
      <section className={"section section-tint"} id={"new-arrivals"}>
        <div className={"container"}>
          <div className={"section-head row"}>
            <div>
              <p className={"eyebrow"}>{"Fresh Drop"}</p>
              <h2>{"New Arrivals"}</h2>
            </div>
            <a href={"/arrivals"} className={"text-link"}>{"View All Products"}</a>
          </div>
          <ProductGrid products={products} filter="featured" />
        </div>
      </section>
      <section className={"section section-dark"}>
        <div className={"container"}>
          <div className={"section-head"}>
            <p className={"eyebrow"}>{"Word of Mouth"}</p>
            <h2>{"Loved by the North Fits Community"}</h2>
          </div>
          <div className={"testimonials"}>
            <figure className={"quote"}>
              <blockquote>{"“The trousers fit better than anything I've bought in years. The structure, the drape — instantly premium.”"}</blockquote>
              <figcaption>{"Arham — Karachi"}</figcaption>
            </figure>
            <figure className={"quote"}>
              <blockquote>{"“North Fits outfits are my go-to. Clean cuts, premium feel, and the fit is always on point.”"}</blockquote>
              <figcaption>{"Daniyal — Lahore"}</figcaption>
            </figure>
            <figure className={"quote"}>
              <blockquote>{"“Finally a brand that understands proportionate fits. Styled sharp, delivered fast, looks expensive.”"}</blockquote>
              <figcaption>{"Sameer — Islamabad"}</figcaption>
            </figure>
          </div>
        </div>
      </section>
      <section className={"section newsletter"}>
        <div className={"container newsletter-inner"}>
          <p className={"eyebrow"}>{"Got a Unique Idea?"}</p>
          <h2>{"Share your unique & different ideas."}</h2>
          <p>{"Idea, custom request or any question — write it below and our team will reply by email."}</p>
          <form className={"newsletter-form"} data-inquiry="">
            <input type={"text"} placeholder={"Share your unique & different ideas here…"} aria-label={"Your idea or inquiry"} required />
            <button type={"submit"} className={"btn btn-solid"}>{"Send"}</button>
          </form>
          <p className={"form-note"} data-inquiry-note="" />
        </div>
      </section>
    </main>
  );
}

export function ArrivalsPageContent({ products }) {
  return (
    <main>
      <section className={"page-hero"}>
        <span className={"page-hero-mark"}>{"North Fits"}</span>
        <div className={"container"}>
          <p className={"eyebrow"}>{"Just Dropped"}</p>
          <h1>{"New Arrivals"}</h1>
          <p className={"lead"}>{"The freshest silhouettes, newest fabrics and just-launched pieces — first come, first fitted."}</p>
        </div>
      </section>
      <section className={"section"}>
        <div className={"container"}>
          <div className={"page-head"}>
            <p className={"crumb"}>
              <a href={"/"}>{"Home"}</a>{" / New Arrivals"}
            </p>
            <h2>{"The Latest Drop"}</h2>
          </div>
          <ProductGrid products={products} filter="new" />
        </div>
      </section>
      <section className={"section newsletter"}>
        <div className={"container newsletter-inner"}>
          <p className={"eyebrow"}>{"Something Special?"}</p>
          <h2>{"Share your unique & different ideas."}</h2>
          <p>{"Idea, custom request or any question — write it below and our team will reply by email."}</p>
          <form className={"newsletter-form"} data-inquiry="">
            <input type={"text"} placeholder={"Share your unique & different ideas here…"} aria-label={"Your idea or inquiry"} required />
            <button type={"submit"} className={"btn btn-solid"}>{"Send"}</button>
          </form>
          <p className={"form-note"} data-inquiry-note="" />
        </div>
      </section>
    </main>
  );
}

export function BottomsPageContent({ products }) {
  return (
    <main>
      <section className={"page-hero"}>
        <span className={"page-hero-mark"}>{"North Fits"}</span>
        <div className={"container"}>
          <p className={"eyebrow"}>{"Tailored Bottoms"}</p>
          <h1>{"Premium Bottoms"}</h1>
          <p className={"lead"}>{"Structured cuts, relaxed fits and precision tailoring — bottoms engineered to sit sharp and move easy."}</p>
        </div>
      </section>
      <section className={"section"}>
        <div className={"container"}>
          <div className={"page-head"}>
            <p className={"crumb"}>
              <a href={"/"}>{"Home"}</a>{" / Bottoms"}
            </p>
            <h2>{"The Bottoms Collection"}</h2>
          </div>
          <ProductGrid products={products} filter="trousers" />
        </div>
      </section>
      <section className={"section newsletter"}>
        <div className={"container newsletter-inner"}>
          <p className={"eyebrow"}>{"The Perfect Fit"}</p>
          <h2>{"Share your unique & different ideas."}</h2>
          <p>{"Idea, custom request or any question — write it below and our team will reply by email."}</p>
          <form className={"newsletter-form"} data-inquiry="">
            <input type={"text"} placeholder={"Share your unique & different ideas here…"} aria-label={"Your idea or inquiry"} required />
            <button type={"submit"} className={"btn btn-solid"}>{"Send"}</button>
          </form>
          <p className={"form-note"} data-inquiry-note="" />
        </div>
      </section>
    </main>
  );
}

export function TopsPageContent({ products }) {
  return (
    <main>
      <section className={"page-hero"}>
        <span className={"page-hero-mark"}>{"North Fits"}</span>
        <div className={"container"}>
          <p className={"eyebrow"}>{"Complete Looks"}</p>
          <h1>{"Trendy Signature Tops"}</h1>
          <p className={"lead"}>{"Coordinated sets engineered to turn heads — wear it off the rack, own the room."}</p>
        </div>
      </section>
      <section className={"section"}>
        <div className={"container"}>
          <div className={"page-head"}>
            <p className={"crumb"}>
              <a href={"/"}>{"Home"}</a>{" / Tops"}
            </p>
            <h2>{"The Tops Edit"}</h2>
          </div>
          <ProductGrid products={products} filter="outfits" />
        </div>
      </section>
      <section className={"section newsletter"}>
        <div className={"container newsletter-inner"}>
          <p className={"eyebrow"}>{"Styled by Us"}</p>
          <h2>{"Share your unique & different ideas."}</h2>
          <p>{"Idea, custom request or any question — write it below and our team will reply by email."}</p>
          <form className={"newsletter-form"} data-inquiry="">
            <input type={"text"} placeholder={"Share your unique & different ideas here…"} aria-label={"Your idea or inquiry"} required />
            <button type={"submit"} className={"btn btn-solid"}>{"Send"}</button>
          </form>
          <p className={"form-note"} data-inquiry-note="" />
        </div>
      </section>
    </main>
  );
}

export function CollectionsPageContent({ products }) {
  return (
    <main>
      <section className={"page-hero"}>
        <span className={"page-hero-mark"}>{"North Fits"}</span>
        <div className={"container"}>
          <p className={"eyebrow"}>{"The Full Edit"}</p>
          <h1>{"All Collections"}</h1>
          <p className={"lead"}>{"Every trouser, every outfit, every limited drop — the complete North Fits wardrobe in one place."}</p>
        </div>
      </section>
      <section className={"section section-tint"} id={"collections"}>
        <div className={"container"}>
          <div className={"section-head"}>
            <p className={"eyebrow"}>{"Shop by Category"}</p>
            <h2>{"Signature Collections"}</h2>
          </div>
          <div className={"collections"}>
            <a href={collectionLink(products, "signature-hoodie", "/tops")} className={"collection-item"} data-collection={"0"}>
              <div className={"collection-visual vis-outfits"} style={{"background": "url('/uploads/sign1.jpeg') center/contain no-repeat"}}>
                <span className={"collection-chip"}>{"Shop Hoodies"}</span>
              </div>
              <div className={"collection-meta"}>
                <h3>{"Signature Hoodie"}</h3>
                <p>{"Premium heavy fabric · Relaxed fit · Everyday layer"}</p>
              </div>
            </a>
            <a href={collectionLink(products, "signature-hoodie", "/tops")} className={"collection-item"} data-collection={"1"}>
              <div className={"collection-visual vis-outfits"} style={{"background": "url('/uploads/sign2.jpg') center/contain no-repeat"}}>
                <span className={"collection-chip"}>{"Shop Tops"}</span>
              </div>
              <div className={"collection-meta"}>
                <h3>{"Signature Tops"}</h3>
                <p>{"Complete looks · Co-ords · Limited sets"}</p>
              </div>
            </a>
          </div>
        </div>
      </section>
      <section className={"section"}>
        <div className={"container"}>
          <div className={"page-head"}>
            <p className={"crumb"}>
              <a href={"/"}>{"Home"}</a>{" / Collections"}
            </p>
            <h2>{"Everything in Stock"}</h2>
          </div>
          <ProductGrid products={products} filter="all" />
        </div>
      </section>
      <section className={"section newsletter"}>
        <div className={"container newsletter-inner"}>
          <p className={"eyebrow"}>{"Got a Unique Idea?"}</p>
          <h2>{"Share your unique & different ideas."}</h2>
          <p>{"Idea, custom request or any question — write it below and our team will reply by email."}</p>
          <form className={"newsletter-form"} data-inquiry="">
            <input type={"text"} placeholder={"Share your unique & different ideas here…"} aria-label={"Your idea or inquiry"} required />
            <button type={"submit"} className={"btn btn-solid"}>{"Send"}</button>
          </form>
          <p className={"form-note"} data-inquiry-note="" />
        </div>
      </section>
    </main>
  );
}

export function AboutPageContent({ products }) {
  return (
    <main>
      <section className={"page-hero"}>
        <span className={"page-hero-mark"}>{"North Fits"}</span>
        <div className={"container"}>
          <p className={"eyebrow"}>{"Our Story"}</p>
          <h1>{"The North Fits Standard"}</h1>
          <p className={"lead"}>{"Craft, cut & character — engineered into every seam we make."}</p>
        </div>
      </section>
      <section className={"section editorial"}>
        <div className={"container editorial-grid"}>
          <div className={"editorial-visual"}>
            <div className={"ed-badge"}>{"NF"}</div>
          </div>
          <div className={"editorial-copy"}>
            <p className={"eyebrow"}>{"Why North Fits"}</p>
            <h2>{"Craft, cut & character — in every seam."}</h2>
            <p>{"From the first sketch to the final stitch, every North Fits piece is built around one idea: a fit that makes you feel instantly put together. We work with premium fabrics, sharp silhouettes and considered details so you don't just wear the trend — you set it."}</p>
            <ul className={"perks"}>
              <li>
                <span className={"perk-dot"} />{"Hand-checked tailoring on every piece"}
              </li>
              <li>
                <span className={"perk-dot"} />{"Premium, breathable fabrics"}
              </li>
              <li>
                <span className={"perk-dot"} />{"Free exchange & easy returns"}
              </li>
            </ul>
            <a href={"/collections"} className={"btn btn-solid"}>{"Shop the Collection"}</a>
          </div>
        </div>
      </section>
      <section className={"section section-tint"}>
        <div className={"container"}>
          <div className={"section-head"}>
            <p className={"eyebrow"}>{"The Promise"}</p>
            <h2>{"What Sets Us Apart"}</h2>
          </div>
          <div className={"testimonials"}>
            <div className={"quote feat"}>
              <h3>{"Proportion-First Fits"}</h3>
              <p>{"Every cut is graded across multiple body proportions — so the fit looks tailored on real bodies, not just mannequins."}</p>
            </div>
            <div className={"quote feat"}>
              <h3>{"Considered Fabrics"}</h3>
              <p>{"Breathable cottons, rich linen blends and structured blends that hold shape all day — premium to the touch."}</p>
            </div>
            <div className={"quote feat"}>
              <h3>{"Boutique Service"}</h3>
              <p>{"Fast shipping, free exchanges and fit experts a message away. Buying premium should feel premium."}</p>
            </div>
          </div>
        </div>
      </section>
      <section className={"section section-dark"}>
        <div className={"container"}>
          <div className={"section-head"}>
            <p className={"eyebrow"}>{"Word of Mouth"}</p>
            <h2>{"Loved by the North Fits Community"}</h2>
          </div>
          <div className={"testimonials"}>
            <figure className={"quote"}>
              <blockquote>{"“The trousers fit better than anything I've bought in years. The structure, the drape — instantly premium.”"}</blockquote>
              <figcaption>{"Arham — Karachi"}</figcaption>
            </figure>
            <figure className={"quote"}>
              <blockquote>{"“North Fits outfits are my go-to. Clean cuts, premium feel, and the fit is always on point.”"}</blockquote>
              <figcaption>{"Daniyal — Lahore"}</figcaption>
            </figure>
            <figure className={"quote"}>
              <blockquote>{"“Finally a brand that understands proportionate fits. Styled sharp, delivered fast, looks expensive.”"}</blockquote>
              <figcaption>{"Sameer — Islamabad"}</figcaption>
            </figure>
          </div>
        </div>
      </section>
      <section className={"section newsletter"}>
        <div className={"container newsletter-inner"}>
          <p className={"eyebrow"}>{"Stay Connected"}</p>
          <h2>{"Share your unique & different ideas."}</h2>
          <p>{"Idea, custom request or any question — write it below and our team will reply by email."}</p>
          <form className={"newsletter-form"} data-inquiry="">
            <input type={"text"} placeholder={"Share your unique & different ideas here…"} aria-label={"Your idea or inquiry"} required />
            <button type={"submit"} className={"btn btn-solid"}>{"Send"}</button>
          </form>
          <p className={"form-note"} data-inquiry-note="" />
        </div>
      </section>
    </main>
  );
}
