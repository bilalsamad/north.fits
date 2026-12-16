import "./store-header.css";
import { SALE_END } from "../lib/promotion";

export function StoreHeader({ current }) {
  return (
    <>
      <div className={"announcement"}>
        <p data-announce="">{"Delivery: Rs. 300 in Karachi · Rs. 550 elsewhere in Pakistan  ·  New Autumn Collection Now Live"}</p>
      </div>
      <header className={"header"}>
        <div className={"container header-inner"}>
          <button className={"nav-toggle"} type={"button"} aria-label={"Open menu"} aria-expanded={"false"} aria-controls={"mobile-menu"} aria-haspopup={"dialog"}>
            <span />
            <span />
            <span />
          </button>
          <a className="header-wordmark" href="/" aria-label="North Fits home">
            <span className="header-wordmark__mark" aria-hidden="true" />
            <span>North Fits</span>
          </a>
          <nav className={"nav"} aria-label={"Primary"}>
            <ul>
              <li>
                <a href={"/"} className={current === "/" ? "active" : undefined}>{"Home"}</a>
              </li>
              <li>
                <a href={"/arrivals"} className={current === "/arrivals" ? "active" : undefined}>{"New Arrivals"}</a>
              </li>
              <li>
                <a href={"/bottoms"} className={current === "/bottoms" ? "active" : undefined}>{"Bottoms"}</a>
              </li>
              <li>
                <a href={"/tops"} className={current === "/tops" ? "active" : undefined}>{"Tops"}</a>
              </li>
              <li>
                <a href={"/collections"} className={current === "/collections" ? "active" : undefined}>{"Collections"}</a>
              </li>
            </ul>
          </nav>
          <div className={"header-actions"}>
            <button className={"icon-btn"} aria-label={"Search"}>
              <svg viewBox={"0 0 24 24"} fill={"none"} stroke={"currentColor"} strokeWidth={"1.8"}>
                <circle cx={"11"} cy={"11"} r={"7"} />
                <path d={"M21 21l-4.3-4.3"} />
              </svg>
            </button>
            <button className={"icon-btn cart-btn"} aria-label={"Cart"} data-cart-open="">
              <svg viewBox={"0 0 24 24"} fill={"none"} stroke={"currentColor"} strokeWidth={"1.8"}>
                <path d={"M6 7h12l1 13H5L6 7z"} />
                <path d={"M9 7a3 3 0 0 1 6 0"} />
              </svg>
              <span className={"cart-count"} data-cart-count="">{"0"}</span>
            </button>
          </div>
        </div>
      </header>
      <dialog id={"mobile-menu"} className={"mobile-menu"} data-mobile-menu="" aria-labelledby={"mobile-menu-title"}>
        <div className={"mobile-menu-head"}>
          <span id={"mobile-menu-title"} className={"mobile-menu-title"}>{"North Fits"}</span>
          <button className={"mobile-menu-close"} type={"button"} data-mobile-menu-close="" aria-label={"Close menu"} autoFocus>
            <svg viewBox={"0 0 24 24"} fill={"none"} stroke={"currentColor"} strokeWidth={"1.8"} aria-hidden={"true"}>
              <path d={"m6 6 12 12M18 6 6 18"} />
            </svg>
          </button>
        </div>
        <nav aria-label={"Primary"}>
          <ul>
            <li>
              <a href={"/"} aria-current={current === "/" ? "page" : undefined}>{"Home"}</a>
            </li>
            <li>
              <a href={"/arrivals"} aria-current={current === "/arrivals" ? "page" : undefined}>{"New Arrivals"}</a>
            </li>
            <li>
              <a href={"/bottoms"} aria-current={current === "/bottoms" ? "page" : undefined}>{"Bottoms"}</a>
            </li>
            <li>
              <a href={"/tops"} aria-current={current === "/tops" ? "page" : undefined}>{"Tops"}</a>
            </li>
            <li>
              <a href={"/collections"} aria-current={current === "/collections" ? "page" : undefined}>{"Collections"}</a>
            </li>
          </ul>
        </nav>
      </dialog>
    </>
  );
}

export function StoreFooter() {
  return (
    <>
      <footer className={"footer"}>
        <div className={"container footer-grid"}>
          <div className={"footer-brand"}>
            <span className={"brand-frame footer-logo"}>
              <img src={"/NORTH%20FITS%20LOGO.png"} alt={"North Fits"} />
            </span>
            <p>{"Premium outfits & trousers engineered for the modern wardrobe."}</p>
          </div>
          <div className={"footer-col"}>
            <h4>{"Shop"}</h4>
            <ul>
              <li>
                <a href={"/arrivals"}>{"New Arrivals"}</a>
              </li>
              <li>
                <a href={"/bottoms"}>{"Bottoms"}</a>
              </li>
              <li>
                <a href={"/tops"}>{"Tops"}</a>
              </li>
              <li>
                <a href={"/collections"}>{"Collections"}</a>
              </li>
            </ul>
          </div>
          <div className={"footer-col"}>
            <h4>{"Company"}</h4>
            <ul>
              <li>
                <a href={"/about"}>{"About Us"}</a>
              </li>
              <li>
                <a href={"/about"}>{"Store Locator"}</a>
              </li>
              <li>
                <a href={"/about"}>{"Careers"}</a>
              </li>
              <li>
                <a href={"/about"}>{"Contact"}</a>
              </li>
            </ul>
          </div>
          <div className={"footer-col"}>
            <h4>{"Support"}</h4>
            <ul>
              <li>
                <a href={"/bottoms"}>{"Size Guide"}</a>
              </li>
              <li>
                <a href={"/about"}>{"Shipping & Returns"}</a>
              </li>
              <li>
                <a href={"/about"}>{"Track Order"}</a>
              </li>
              <li>
                <a href={"/about"}>{"FAQs"}</a>
              </li>
            </ul>
          </div>
        </div>
        <div className={"container footer-bottom"}>
          <p>{"© "}
            <span data-year="">{"2026"}</span>{" North Fits. All rights reserved."}
          </p>
          <p>{"Crafted with care. Premium fits, always."}</p>
        </div>
      </footer>
      <div className={"cart-backdrop"} data-cart-backdrop="" />
      <aside className={"cart"} data-cart="" aria-label={"Shopping cart"}>
        <div className={"cart-head"}>
          <h3>{"Your Cart"}</h3>
          <button className={"icon-btn"} aria-label={"Close cart"} data-cart-close="">
            <svg viewBox={"0 0 24 24"} fill={"none"} stroke={"currentColor"} strokeWidth={"1.8"}>
              <path d={"M6 6l12 12M18 6L6 18"} />
            </svg>
          </button>
        </div>
        <ul className={"cart-list"} data-cart-list="" />
        <div className={"cart-foot"}>
          {Date.now() < SALE_END && <form className="cart-coupon" data-coupon-form>
            <label htmlFor="cart-coupon-code">Coupon code</label>
            <div className="cart-coupon-field">
              <input id="cart-coupon-code" name="coupon" placeholder="Enter coupon" maxLength={32} autoComplete="off" />
              <button className="btn btn-ghost" type="submit">Apply</button>
              <button className="btn btn-ghost" type="button" data-coupon-remove hidden>Remove</button>
            </div>
            <p data-coupon-status role="status"></p>
          </form>}
          <div className={"cart-total"}>
            <span>{"Subtotal"}</span>
            <strong data-cart-total="">{"Rs. 0"}</strong>
          </div>
          <div className="cart-total" data-cart-customization hidden><span>Customization charges</span><strong></strong></div>
          <div className="cart-total cart-discount" data-cart-discount hidden><span>Coupon discount</span><strong></strong></div>
          <div className="cart-total" data-cart-discounted hidden><span>Subtotal after discount</span><strong></strong></div>
          <button className={"btn btn-solid btn-block"} data-checkout="">{"Checkout"}</button>
          <p className={"cart-note"}>{"Delivery charges calculated at checkout."}</p>
        </div>
      </aside>
    </>
  );
}

