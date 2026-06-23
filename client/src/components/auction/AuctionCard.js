import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { formatPrice, getTimeRemaining, getStatusColor, truncate } from '../../utils/format';
import './AuctionCard.css';

const Countdown = ({ endTime, status }) => {
  const [time, setTime] = useState(getTimeRemaining(endTime));

  useEffect(() => {
    if (status !== 'live') return;
    const interval = setInterval(() => setTime(getTimeRemaining(endTime)), 1000);
    return () => clearInterval(interval);
  }, [endTime, status]);

  if (status !== 'live') return null;
  if (time.total <= 0) return <span className="time-up">Ending...</span>;

  const pad = (n) => String(n).padStart(2, '0');

  return (
    <div className="card-countdown">
      <span className="countdown-icon">⏱</span>
      {time.days > 0 && <span>{time.days}d </span>}
      <span className="mono">{pad(time.hours)}:{pad(time.minutes)}:{pad(time.seconds)}</span>
    </div>
  );
};

const AuctionCard = ({ auction }) => {
  const primaryImage = auction.images?.find(i => i.isPrimary) || auction.images?.[0];

  return (
    <Link to={`/auctions/${auction._id}`} className="auction-card-link">
      <div className="auction-card card">
        {/* Image */}
        <div className="card-image-wrap">
          <img
            src={primaryImage?.url || 'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=400'}
            alt={primaryImage?.alt || auction.title}
            className="card-image"
            onError={(e) => { e.target.src = 'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=400'; }}
          />
          <div className="card-overlay">
            <span className={`badge ${getStatusColor(auction.status)}`}>{auction.status}</span>
            {auction.isFeatured && <span className="featured-chip">⭐ Featured</span>}
          </div>
          {auction.status === 'live' && (
            <div className="live-countdown-bar">
              <Countdown endTime={auction.endTime} status={auction.status} />
            </div>
          )}
        </div>

        {/* Content */}
        <div className="card-content">
          <div className="card-meta">
            <span className="card-number mono">{auction.auctionNumber}</span>
            <span className="card-category">{auction.category}</span>
          </div>

          <h3 className="card-title">{truncate(auction.title, 60)}</h3>

          <div className="card-bike-info">
            <span>{auction.bike?.year}</span>
            <span className="dot">·</span>
            <span>{auction.bike?.make} {auction.bike?.model}</span>
            {auction.bike?.mileage && (
              <>
                <span className="dot">·</span>
                <span>{auction.bike.mileage.toLocaleString('en-IN')} km</span>
              </>
            )}
          </div>

          <div className="card-footer">
            <div>
              <div className="price-label">
                {auction.status === 'sold' ? 'Sold For' : auction.status === 'ended' ? 'Final Bid' : 'Current Bid'}
              </div>
              <div className="price card-price">{formatPrice(auction.currentPrice)}</div>
            </div>
            <div className="card-stats">
              <span>{auction.totalBids} bid{auction.totalBids !== 1 ? 's' : ''}</span>
              {auction.location?.city && (
                <span className="card-location">📍 {auction.location.city}</span>
              )}
            </div>
          </div>
        </div>
      </div>
    </Link>
  );
};

export default AuctionCard;
