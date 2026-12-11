'use client';

import { useEffect, useRef, useState } from 'react';
import './home-hero.css';

export default function HomeHero({ slides }) {
  const track = useRef(null);
  const [active, setActive] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);

  useEffect(() => {
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
    function update() { setPlaying(!preference.matches); }
    update();
    preference.addEventListener('change', update);
    return () => preference.removeEventListener('change', update);
  }, []);

  function goTo(index) {
    const panel = track.current.children[index];
    track.current.scrollTo({ left: panel.offsetLeft });
  }

  useEffect(() => {
    if (!playing || hovered || focused) return;
    const timer = window.setTimeout(() => goTo((active + 1) % slides.length), 6500);
    return () => window.clearTimeout(timer);
  }, [active, focused, hovered, playing, slides.length]);

  return (
    <section className="home-hero" aria-label="North Fits lookbook" aria-roledescription="carousel"
      onMouseEnter={() => setHovered(true)} onMouseLeave={() => setHovered(false)}
      onFocus={() => setFocused(true)}
      onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false); }}>
      <div className="home-hero__track" ref={track} onScroll={event => {
        const viewport = event.currentTarget;
        setActive(Math.min(slides.length - 1, Math.round(viewport.scrollLeft / viewport.clientWidth)));
      }}>
        {slides.map((slide, index) => {
          const Heading = index === 0 ? 'h1' : 'h2';
          return <article className="home-hero__slide" key={index}
            aria-label={index + 1 + ' of ' + slides.length} aria-roledescription="slide" aria-hidden={active !== index}>
            <img className="home-hero__image" src={slide.image} alt="" draggable={false}
              loading={index === 0 ? 'eager' : 'lazy'} fetchPriority={index === 0 ? 'high' : undefined} />
            <div className="home-hero__copy">
              <Heading>{slide.title}</Heading>
              {slide.line && <p>{slide.line}</p>}
              <a className="home-hero__button" href={slide.href} tabIndex={active === index ? undefined : -1}>Shop Now</a>
            </div>
          </article>;
        })}
      </div>
      <div className="home-hero__controls" aria-label="Lookbook controls">
        {slides.map((slide, index) => <button key={index} type="button" className="home-hero__dot"
          aria-label={'Show slide ' + (index + 1) + ': ' + slide.title}
          aria-current={active === index ? 'true' : undefined} onClick={() => goTo(index)} />)}
        <button type="button" className="home-hero__pause" aria-label={playing ? 'Pause slideshow' : 'Play slideshow'}
          onClick={() => setPlaying(value => !value)}>{playing ? 'Ⅱ' : '▷'}</button>
      </div>
    </section>
  );
}
