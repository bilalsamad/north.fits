import './home-hero.css';

export default function HomeHero() {
  return (
    <section className="home-hero" aria-labelledby="home-hero-title">
      <div className="home-hero__layout">
        <div className="home-hero__copy">
          <p className="home-hero__brand">North Fits</p>
          <h1 id="home-hero-title">Tailored for <em>every day.</em></h1>
          <p className="home-hero__description">Relaxed layers, clean silhouettes and signature trousers from North Fits.</p>
          <div className="home-hero__actions">
            <a className="home-hero__button home-hero__button--primary" href="/arrivals">Shop New Arrivals</a>
            <a className="home-hero__button" href="/collections">Explore Collections</a>
          </div>
        </div>
        <figure className="home-hero__photo">
          <img src="/uploads/product2-7.jpg" alt="Forest green North Fits Signature Hoodie with embroidered chest logo" fetchPriority="high" />
          <figcaption>Signature Hoodie <span aria-hidden="true">·</span> Forest Green</figcaption>
        </figure>
      </div>
    </section>
  );
}
