import { useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { SlidersHorizontal, RotateCcw } from 'lucide-react';
import { api } from '../../services/api.js';
import { useStore } from '../../context/StoreContext.jsx';
import { ProductCard } from '../../components/customer/ProductCard.jsx';
import { SeoHead } from '../../components/common/SeoHead.jsx';

export function ShopPage() {
  const { slug: categorySlug } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const { categories } = useStore();

  const [products, setProducts] = useState([]);
  const [facets, setFacets] = useState({ fabrics: [], colors: [], occasions: [] });
  const [pagination, setPagination] = useState({ page: 1, total: 0, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const activeCategory = categories.find((c) => c.slug === categorySlug);

  const search = searchParams.get('search') || '';
  const fabric = searchParams.get('fabric') || '';
  const color = searchParams.get('color') || '';
  const occasion = searchParams.get('occasion') || '';
  const minPrice = searchParams.get('minPrice') || '';
  const maxPrice = searchParams.get('maxPrice') || '';
  const inStock = searchParams.get('inStock') || '';
  const sort = searchParams.get('sort') || 'newest';
  const page = Number(searchParams.get('page') || 1);

  const updateParam = (key, value) => {
    const next = new URLSearchParams(searchParams);
    if (value) next.set(key, value);
    else next.delete(key);
    if (key !== 'page') next.delete('page');
    setSearchParams(next);
  };

  const resetFilters = () => {
    setSearchParams({});
  };

  useEffect(() => {
    let mounted = true;
    setLoading(true);
    setError('');

    const params = {
      search: search || undefined,
      category: categorySlug || searchParams.get('category') || undefined,
      fabric: fabric || undefined,
      color: color || undefined,
      occasion: occasion || undefined,
      minPrice: minPrice || undefined,
      maxPrice: maxPrice || undefined,
      inStock: inStock || undefined,
      featured: searchParams.get('featured') || undefined,
      sort,
      page,
      limit: 12,
    };

    api
      .get('/storefront/products', { params })
      .then((res) => {
        if (!mounted) return;
        setProducts(res.data.products || []);
        setPagination(res.data.pagination || { page: 1, total: 0, totalPages: 1 });
        setFacets(res.data.facets || { fabrics: [], colors: [], occasions: [] });
      })
      .catch((err) => {
        if (mounted) setError(err.message);
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });

    return () => {
      mounted = false;
    };
  }, [categorySlug, search, fabric, color, occasion, minPrice, maxPrice, inStock, sort, page, searchParams]);

  const heading = activeCategory
    ? activeCategory.name
    : search
    ? `Search Results for “${search}”`
    : 'All Heritage Sarees';

  return (
    <div className="container" style={{ paddingBottom: 64 }}>
      <SeoHead
        title={heading}
        description={activeCategory?.description || 'Browse KalaVastra handloom Banarasi, Kanjivaram, Silk, Cotton, Designer, and Traditional sarees.'}
        canonicalPath={categorySlug ? `/category/${categorySlug}` : '/shop'}
      />

      <nav className="breadcrumbs" aria-label="Breadcrumb">
        <Link to="/">Home</Link>
        <span>/</span>
        <Link to="/shop">Collections</Link>
        {activeCategory && (
          <>
            <span>/</span>
            <span>{activeCategory.name}</span>
          </>
        )}
      </nav>

      <div style={{ marginBottom: 28, display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'flex-end', gap: 16 }}>
        <div>
          <h1 style={{ fontSize: 38 }}>{heading}</h1>
          {activeCategory?.description && (
            <p style={{ margin: '6px 0 0', color: 'var(--ink-500)', maxWidth: 640 }}>
              {activeCategory.description}
            </p>
          )}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <span style={{ fontSize: 13, color: 'var(--ink-500)' }}>
            {pagination.total} saree{pagination.total === 1 ? '' : 's'}
          </span>
          <select
            className="form-select"
            style={{ width: 200 }}
            value={sort}
            onChange={(e) => updateParam('sort', e.target.value)}
            aria-label="Sort sarees"
          >
            <option value="newest">Sort: Newest Arrivals</option>
            <option value="popularity">Sort: Most Popular</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
            <option value="rating">Sort: Highest Rated</option>
          </select>
        </div>
      </div>

      <div className="catalogue-layout">
        {/* Sidebar Filters */}
        <aside className="filter-panel">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16, paddingBottom: 12, borderBottom: '1px solid var(--border-subtle)' }}>
            <strong style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 13, textTransform: 'uppercase', letterSpacing: '0.08em' }}>
              <SlidersHorizontal size={14} /> Refine Sarees
            </strong>
            <button type="button" className="btn btn-ghost btn-sm" onClick={resetFilters}>
              <RotateCcw size={12} /> Clear
            </button>
          </div>

          <div className="form-group">
            <label className="form-label">Search Keyword</label>
            <input
              type="text"
              className="form-input"
              placeholder="Zari, bridal, silk..."
              value={search}
              onChange={(e) => updateParam('search', e.target.value)}
            />
          </div>

          {!categorySlug && (
            <div className="form-group">
              <label className="form-label">Category</label>
              <select
                className="form-select"
                value={searchParams.get('category') || ''}
                onChange={(e) => updateParam('category', e.target.value)}
              >
                <option value="">All Categories</option>
                {categories.map((cat) => (
                  <option key={cat._id} value={cat.slug}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="form-group">
            <label className="form-label">Price Range (₹)</label>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
              <input
                type="number"
                className="form-input"
                placeholder="Min"
                value={minPrice}
                onChange={(e) => updateParam('minPrice', e.target.value)}
              />
              <input
                type="number"
                className="form-input"
                placeholder="Max"
                value={maxPrice}
                onChange={(e) => updateParam('maxPrice', e.target.value)}
              />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Fabric</label>
            <select
              className="form-select"
              value={fabric}
              onChange={(e) => updateParam('fabric', e.target.value)}
            >
              <option value="">All Fabrics</option>
              {facets.fabrics.map((f) => (
                <option key={f} value={f}>{f}</option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label className="form-label">Colour</label>
            <select
              className="form-select"
              value={color}
              onChange={(e) => updateParam('color', e.target.value)}
            >
              <option value="">All Colours</option>
              {facets.colors.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label className="form-label">Occasion</label>
            <select
              className="form-select"
              value={occasion}
              onChange={(e) => updateParam('occasion', e.target.value)}
            >
              <option value="">All Occasions</option>
              {facets.occasions.map((o) => (
                <option key={o} value={o}>{o}</option>
              ))}
            </select>
          </div>

          <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, cursor: 'pointer' }}>
            <input
              type="checkbox"
              checked={inStock === 'true'}
              onChange={(e) => updateParam('inStock', e.target.checked ? 'true' : '')}
            />
            Show In-Stock Sarees Only
          </label>
        </aside>

        {/* Product Results */}
        <div>
          {loading ? (
            <div className="surface-card" style={{ textAlign: 'center', padding: 56, color: 'var(--ink-500)' }}>
              Loading saree catalogue...
            </div>
          ) : error ? (
            <div className="surface-card" style={{ textAlign: 'center', color: 'var(--danger-text)' }}>
              {error}
            </div>
          ) : products.length === 0 ? (
            <div className="surface-card" style={{ textAlign: 'center', padding: 56 }}>
              <h3 style={{ marginBottom: 8 }}>No Sarees Match Your Filters</h3>
              <p style={{ color: 'var(--ink-500)', marginBottom: 18 }}>
                Try broadening your fabric, colour, or price selections.
              </p>
              <button type="button" className="btn btn-secondary" onClick={resetFilters}>
                Reset All Filters
              </button>
            </div>
          ) : (
            <>
              <div className="product-grid" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(230px, 1fr))' }}>
                {products.map((product) => (
                  <ProductCard key={product._id} product={product} />
                ))}
              </div>

              {pagination.totalPages > 1 && (
                <div style={{ display: 'flex', justifyContent: 'center', gap: 8, marginTop: 36 }}>
                  {Array.from({ length: pagination.totalPages }).map((_, i) => {
                    const p = i + 1;
                    return (
                      <button
                        key={p}
                        type="button"
                        className={`btn btn-sm ${p === pagination.page ? 'btn-primary' : 'btn-outline'}`}
                        onClick={() => updateParam('page', String(p))}
                      >
                        {p}
                      </button>
                    );
                  })}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
