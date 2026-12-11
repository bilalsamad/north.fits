import { formatPrice, inProductLocation, productPath } from '../lib/shop';

export default function ProductGrid({ products, filter }) {
  const items = products.filter(product => inProductLocation(product, filter));
  return <div className="product-grid" data-products="" data-filter={filter}>
    {!items.length && <p className="grid-empty">New pieces are on the way.</p>}
    {items.map(product => {
      const images = product.images.slice(0, 3);
      return <a className="product-card" href={productPath(product.slug)} key={product.slug}>
        <div className={`product-visual ${product.visual}${images.length ? ' has-image' : ''}`}>
          {images.length > 0 && <img className="product-img" src={images[0]} alt={product.name} loading="lazy"
            data-srcs={images.map(encodeURIComponent).join('|')} />}
          {product.inStock === false ? <span className="badge sold-out-badge">Out of stock</span>
            : product.badge ? <span className={'badge ' + (product.badge.type || '')}
            style={{ background: product.badge.bg, color: product.badge.color }}>{product.badge.label}</span>
            : product.new && <span className="badge new">New</span>}
          <span className="product-name">{product.name}</span>
        </div>
        <div className="product-info">
          <p className="product-cat">{product.category}</p>
          <h4>{product.name}</h4>
          <div className="color-dots">
            {product.colors.slice(0, 4).map(color => <span className="color-dot" key={color.name}
              style={{ background: color.hex, color: color.hex }} data-tip={color.name} aria-label={color.name} />)}
            {product.colors.length > 4 && <span className="color-dot more">+{product.colors.length - 4}</span>}
          </div>
          <div className="product-bottom">
            <span className="price">{formatPrice(product.price)}{product.oldPrice && <del>{formatPrice(product.oldPrice)}</del>}</span>
          </div>
        </div>
      </a>;
    })}
  </div>;
}
