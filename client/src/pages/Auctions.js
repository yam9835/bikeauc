import React, { useEffect, useState, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { auctionAPI } from '../utils/api';
import AuctionCard from '../components/auction/AuctionCard';
import './Auctions.css';

const CATEGORIES = ['', 'sport', 'cruiser', 'adventure', 'naked', 'scooter', 'electric', 'vintage', 'other'];
const SORTS = [
  { value: '-createdAt', label: 'Newest First' },
  { value: 'currentPrice', label: 'Price: Low to High' },
  { value: '-currentPrice', label: 'Price: High to Low' },
  { value: '-totalBids', label: 'Most Bids' },
  { value: 'endTime', label: 'Ending Soon' },
];

const Auctions = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [auctions, setAuctions] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);

  const status = searchParams.get('status') || '';
  const search = searchParams.get('search') || '';
  const category = searchParams.get('category') || '';
  const sort = searchParams.get('sort') || '-createdAt';
  const page = Number(searchParams.get('page')) || 1;

  const [searchInput, setSearchInput] = useState(search);

  const fetchAuctions = useCallback(async () => {
    setLoading(true);
    try {
      const params = { page, limit: 12, sort };
      if (status) params.status = status;
      if (search) params.search = search;
      if (category) params.category = category;

      const { data } = await auctionAPI.getAll(params);
      setAuctions(data.data);
      setPagination(data.pagination);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [status, search, category, sort, page]);

  useEffect(() => { fetchAuctions(); }, [fetchAuctions]);

  const updateParam = (key, val) => {
    const next = new URLSearchParams(searchParams);
    if (val) next.set(key, val); else next.delete(key);
    next.delete('page');
    setSearchParams(next);
  };

  const handleSearch = (e) => {
    e.preventDefault();
    updateParam('search', searchInput);
  };

  const tabs = [
    { label: 'All', value: '' },
    { label: '🔴 Live', value: 'live' },
    { label: '📅 Upcoming', value: 'upcoming' },
    { label: '✅ Sold', value: 'sold' },
    { label: 'Ended', value: 'ended' },
  ];

  const pageTitle = {
    live: 'Live Auctions',
    upcoming: 'Upcoming Events',
    sold: 'Past Sales',
    ended: 'Ended Auctions',
    '': 'All Auctions',
  }[status] || 'All Auctions';

  return (
    <div className="auctions-page">
      <div className="container">
        {/* Header */}
        <div className="auctions-header">
          <div>
            <h1 className="auctions-title">{pageTitle}</h1>
            {pagination && (
              <p className="auctions-count">{pagination.total} auction{pagination.total !== 1 ? 's' : ''} found</p>
            )}
          </div>
        </div>

        {/* Status tabs */}
        <div className="tabs">
          {tabs.map(t => (
            <button
              key={t.value}
              className={`tab-btn ${status === t.value ? 'active' : ''}`}
              onClick={() => updateParam('status', t.value)}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Filters row */}
        <div className="filters-row">
          <form className="search-form" onSubmit={handleSearch}>
            <input
              className="form-input search-input"
              placeholder="Search make, model..."
              value={searchInput}
              onChange={e => setSearchInput(e.target.value)}
            />
            <button type="submit" className="btn btn-primary btn-sm">Search</button>
            {search && (
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => { setSearchInput(''); updateParam('search', ''); }}>
                ✕ Clear
              </button>
            )}
          </form>

          <div className="filter-controls">
            <select
              className="form-input filter-select"
              value={category}
              onChange={e => updateParam('category', e.target.value)}
            >
              <option value="">All Categories</option>
              {CATEGORIES.filter(Boolean).map(c => (
                <option key={c} value={c}>{c.charAt(0).toUpperCase() + c.slice(1)}</option>
              ))}
            </select>

            <select
              className="form-input filter-select"
              value={sort}
              onChange={e => updateParam('sort', e.target.value)}
            >
              {SORTS.map(s => (
                <option key={s.value} value={s.value}>{s.label}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Grid */}
        {loading ? (
          <div className="loading-center" style={{ minHeight: 400 }}>
            <div className="spinner" />
          </div>
        ) : auctions.length === 0 ? (
          <div className="empty-state">
            <div style={{ fontSize: '4rem', marginBottom: 16 }}>🏍️</div>
            <h3>No auctions found</h3>
            <p>Try changing your filters or check back later.</p>
          </div>
        ) : (
          <div className="auction-grid">
            {auctions.map(a => (
              <div key={a._id} className="fade-in">
                <AuctionCard auction={a} />
              </div>
            ))}
          </div>
        )}

        {/* Pagination */}
        {pagination && pagination.pages > 1 && (
          <div className="pagination">
            {Array.from({ length: pagination.pages }, (_, i) => i + 1).map(p => (
              <button
                key={p}
                className={`page-btn ${page === p ? 'active' : ''}`}
                onClick={() => { const next = new URLSearchParams(searchParams); next.set('page', p); setSearchParams(next); }}
              >
                {p}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default Auctions;
