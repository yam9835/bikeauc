import React, { useEffect, useState, useCallback, useRef } from 'react';
import { useParams, Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { auctionAPI } from '../utils/api';
import { useAuth } from '../context/AuthContext';
import { formatPrice, formatDate, getTimeRemaining, getStatusColor, conditionLabel } from '../utils/format';
import { io } from 'socket.io-client';
import './AuctionDetail.css';

const CountdownDisplay = ({ endTime, status }) => {
  const [time, setTime] = useState(getTimeRemaining(endTime));

  useEffect(() => {
    if (status !== 'live') return;
    const iv = setInterval(() => setTime(getTimeRemaining(endTime)), 1000);
    return () => clearInterval(iv);
  }, [endTime, status]);

  if (status !== 'live') return null;

  const pad = (n) => String(n).padStart(2, '0');

  return (
    <div className="detail-countdown">
      <div className="countdown-label-top">⏱ Time Remaining</div>
      <div className="countdown">
        {time.days > 0 && (
          <>
            <div className="countdown-unit">
              <span className="countdown-value">{pad(time.days)}</span>
              <span className="countdown-label">Days</span>
            </div>
            <span className="countdown-sep">:</span>
          </>
        )}
        <div className="countdown-unit">
          <span className="countdown-value">{pad(time.hours)}</span>
          <span className="countdown-label">Hrs</span>
        </div>
        <span className="countdown-sep">:</span>
        <div className="countdown-unit">
          <span className="countdown-value">{pad(time.minutes)}</span>
          <span className="countdown-label">Min</span>
        </div>
        <span className="countdown-sep">:</span>
        <div className="countdown-unit">
          <span className="countdown-value">{pad(time.seconds)}</span>
          <span className="countdown-label">Sec</span>
        </div>
      </div>
    </div>
  );
};

const AuctionDetail = () => {
  const { id } = useParams();
  const { user, token, isAuthenticated } = useAuth();
  const [auction, setAuction] = useState(null);
  const [loading, setLoading] = useState(true);
  const [bidAmount, setBidAmount] = useState('');
  const [bidding, setBidding] = useState(false);
  const [activeImg, setActiveImg] = useState(0);
  const [watching, setWatching] = useState(false);
  const [liveData, setLiveData] = useState(null);
  const socketRef = useRef(null);

  const fetchAuction = useCallback(async () => {
    try {
      const { data } = await auctionAPI.getOne(id);
      setAuction(data.data);
      setWatching(user?.watchlist?.includes(id) || false);
      if (data.data.status === 'live') {
        setBidAmount(String((data.data.currentPrice || 0) + (data.data.minimumBidIncrement || 500)));
      }
    } catch {
      toast.error('Auction not found');
    } finally {
      setLoading(false);
    }
  }, [id, user]);

  useEffect(() => { fetchAuction(); }, [fetchAuction]);

  // Socket.io for live updates
  useEffect(() => {
    if (!auction || auction.status !== 'live') return;

    socketRef.current = io(window.location.origin, {
      auth: { token },
      transports: ['websocket', 'polling'],
    });

    socketRef.current.emit('join:auction', id);

    socketRef.current.on('bid:new', (data) => {
      setLiveData(data);
      setAuction(prev => prev ? {
        ...prev,
        currentPrice: data.currentPrice,
        totalBids: data.totalBids,
        bids: [data.latestBid, ...prev.bids].slice(0, 20),
      } : prev);
      setBidAmount(String((data.currentPrice || 0) + (auction?.minimumBidIncrement || 500)));
      toast.success(`New bid: ${formatPrice(data.currentPrice)}`, { icon: '🔨', duration: 3000 });
    });

    socketRef.current.on('auction:ended', (data) => {
      setAuction(prev => prev ? { ...prev, status: data.status, winner: data.winner } : prev);
      toast(`Auction has ended!`, { icon: '🏁' });
    });

    return () => {
      socketRef.current?.emit('leave:auction', id);
      socketRef.current?.disconnect();
    };
  }, [id, token, auction?.status]);

  const handleBid = async () => {
    if (!isAuthenticated) { toast.error('Please log in to bid'); return; }
    const amount = Number(bidAmount);
    const minBid = (auction.currentPrice || 0) + (auction.minimumBidIncrement || 500);

    if (amount < minBid) {
      toast.error(`Minimum bid is ${formatPrice(minBid)}`);
      return;
    }

    setBidding(true);
    try {
      const { data } = await auctionAPI.placeBid(id, amount);
      toast.success('Bid placed successfully! 🔨');

      // Broadcast via socket
      socketRef.current?.emit('bid:placed', { auctionId: id, ...data.data });

      setAuction(prev => prev ? {
        ...prev,
        currentPrice: data.data.currentPrice,
        totalBids: data.data.totalBids,
        bids: [data.data.latestBid, ...prev.bids].slice(0, 20),
      } : prev);
      setBidAmount(String(data.data.currentPrice + (auction.minimumBidIncrement || 500)));
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBidding(false);
    }
  };

  const handleWatch = async () => {
    if (!isAuthenticated) { toast.error('Please log in first'); return; }
    try {
      const { data } = await auctionAPI.toggleWatch(id);
      setWatching(data.watching);
      toast.success(data.message);
    } catch (err) {
      toast.error(err.message);
    }
  };

  if (loading) return <div className="loading-center" style={{ minHeight: '80vh' }}><div className="spinner" /></div>;
  if (!auction) return <div className="container" style={{ padding: '60px 24px' }}><p>Auction not found</p></div>;

  const primaryImage = auction.images?.find(i => i.isPrimary) || auction.images?.[0];
  const currentImg = auction.images?.[activeImg] || primaryImage;
  const minNextBid = (auction.currentPrice || 0) + (auction.minimumBidIncrement || 500);
  const recentBids = [...(auction.bids || [])].reverse().slice(0, 10);

  return (
    <div className="auction-detail">
      <div className="container">
        {/* Breadcrumb */}
        <div className="breadcrumb">
          <Link to="/auctions">Auctions</Link>
          <span>›</span>
          <span>{auction.title}</span>
        </div>

        <div className="detail-layout">
          {/* Left: Images + Info */}
          <div className="detail-left">
            {/* Image Gallery */}
            <div className="gallery">
              <div className="gallery-main">
                <img
                  src={currentImg?.url || 'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=800'}
                  alt={currentImg?.alt || auction.title}
                  onError={(e) => { e.target.src = 'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=800'; }}
                />
                <div className="gallery-status-badge">
                  <span className={`badge ${getStatusColor(auction.status)}`}>{auction.status}</span>
                </div>
              </div>
              {auction.images?.length > 1 && (
                <div className="gallery-thumbs">
                  {auction.images.map((img, i) => (
                    <img
                      key={i}
                      src={img.url}
                      alt={img.alt}
                      className={`gallery-thumb ${activeImg === i ? 'active' : ''}`}
                      onClick={() => setActiveImg(i)}
                      onError={(e) => { e.target.src = 'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=200'; }}
                    />
                  ))}
                </div>
              )}
            </div>

            {/* Bike Details */}
            <div className="detail-section card">
              <h2 className="section-heading">Bike Specifications</h2>
              <div className="specs-grid">
                {[
                  { label: 'Make', value: auction.bike?.make },
                  { label: 'Model', value: auction.bike?.model },
                  { label: 'Year', value: auction.bike?.year },
                  { label: 'Engine', value: auction.bike?.engineCC ? `${auction.bike.engineCC} cc` : '—' },
                  { label: 'Mileage', value: auction.bike?.mileage ? `${auction.bike.mileage.toLocaleString('en-IN')} km` : '—' },
                  { label: 'Color', value: auction.bike?.color || '—' },
                  { label: 'Condition', value: conditionLabel(auction.bike?.condition) },
                  { label: 'Category', value: auction.category },
                  { label: 'Location', value: auction.location ? `${auction.location.city}, ${auction.location.state}` : '—' },
                  { label: 'VIN', value: auction.bike?.vin || '—' },
                ].map(s => (
                  <div key={s.label} className="spec-row">
                    <span className="spec-label">{s.label}</span>
                    <span className="spec-value">{s.value}</span>
                  </div>
                ))}
              </div>

              {auction.bike?.features?.length > 0 && (
                <div className="features-wrap">
                  <div className="spec-label" style={{ marginBottom: 10 }}>Features</div>
                  <div className="features-list">
                    {auction.bike.features.map((f, i) => (
                      <span key={i} className="feature-chip">✓ {f}</span>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Description */}
            <div className="detail-section card">
              <h2 className="section-heading">Description</h2>
              <p className="detail-description">{auction.description}</p>
            </div>
          </div>

          {/* Right: Bidding Panel */}
          <div className="detail-right">
            <div className="bid-panel">
              <div className="auction-id mono">{auction.auctionNumber}</div>
              <h1 className="auction-title">{auction.title}</h1>

              {/* Countdown for live */}
              <CountdownDisplay endTime={auction.endTime} status={auction.status} />

              {/* Price */}
              <div className="price-panel">
                <div className="price-row">
                  <div>
                    <div className="price-label-sm">
                      {auction.status === 'sold' ? 'Sold For' : auction.status === 'ended' ? 'Final Bid' : 'Current Bid'}
                    </div>
                    <div className="current-price price">{formatPrice(auction.currentPrice)}</div>
                  </div>
                  <div className="bid-count-box">
                    <div className="bid-count-num">{auction.totalBids}</div>
                    <div className="bid-count-label">bids</div>
                  </div>
                </div>
                <div className="starting-price">
                  Starting: {formatPrice(auction.startingPrice)}
                  {auction.minimumBidIncrement && (
                    <span className="min-increment"> · Min. increment: {formatPrice(auction.minimumBidIncrement)}</span>
                  )}
                </div>
              </div>

              {/* Bid Input */}
              {auction.status === 'live' && (
                <div className="bid-input-section">
                  <div className="bid-input-label">Your Bid Amount</div>
                  <div className="bid-input-row">
                    <span className="currency-prefix">₹</span>
                    <input
                      type="number"
                      className="bid-amount-input"
                      value={bidAmount}
                      onChange={e => setBidAmount(e.target.value)}
                      min={minNextBid}
                      step={auction.minimumBidIncrement || 500}
                      disabled={!isAuthenticated}
                    />
                  </div>
                  <div className="bid-hint">Minimum bid: {formatPrice(minNextBid)}</div>

                  {isAuthenticated ? (
                    auction.seller?._id === user?._id ? (
                      <div className="seller-note">You are the seller of this auction.</div>
                    ) : (
                      <button
                        className="btn btn-primary btn-lg bid-submit-btn"
                        onClick={handleBid}
                        disabled={bidding || Number(bidAmount) < minNextBid}
                      >
                        {bidding ? 'Placing Bid...' : `🔨 Place Bid — ${formatPrice(Number(bidAmount) || minNextBid)}`}
                      </button>
                    )
                  ) : (
                    <Link to="/login" className="btn btn-primary btn-lg bid-submit-btn">
                      Sign In to Bid
                    </Link>
                  )}
                </div>
              )}

              {/* Watch button */}
              <button
                className={`btn btn-secondary watch-btn ${watching ? 'watching' : ''}`}
                onClick={handleWatch}
              >
                {watching ? '❤️ Watching' : '🤍 Add to Watchlist'}
              </button>

              {/* Winner info */}
              {auction.status === 'sold' && auction.winner && (
                <div className="winner-banner">
                  <div className="winner-icon">🏆</div>
                  <div>
                    <div className="winner-label">Auction Won</div>
                    <div className="winner-price">{formatPrice(auction.winningBid)}</div>
                  </div>
                </div>
              )}

              {/* Auction timeline */}
              <div className="auction-timeline">
                <div className="timeline-row">
                  <span className="tl-label">Auction #</span>
                  <span className="tl-value mono">{auction.auctionNumber}</span>
                </div>
                <div className="timeline-row">
                  <span className="tl-label">Start Time</span>
                  <span className="tl-value">{formatDate(auction.startTime)}</span>
                </div>
                <div className="timeline-row">
                  <span className="tl-label">End Time</span>
                  <span className="tl-value">{formatDate(auction.endTime)}</span>
                </div>
                <div className="timeline-row">
                  <span className="tl-label">Seller</span>
                  <span className="tl-value">{auction.seller?.name || 'BikeAuc'}</span>
                </div>
                <div className="timeline-row">
                  <span className="tl-label">Views</span>
                  <span className="tl-value">{auction.viewCount}</span>
                </div>
              </div>
            </div>

            {/* Bid History */}
            {recentBids.length > 0 && (
              <div className="bid-history card">
                <h3 className="bid-history-title">Bid History</h3>
                <div className="bid-list">
                  {recentBids.map((bid, i) => (
                    <div key={bid._id || i} className={`bid-item ${bid.isWinning ? 'winning' : ''}`}>
                      <div>
                        <span className="bid-bidder">{bid.bidder?.name || bid.bidderName || 'Bidder'}</span>
                        {bid.isWinning && <span className="winning-tag">🏆 Leading</span>}
                      </div>
                      <div className="bid-right">
                        <span className="bid-amount price">{formatPrice(bid.amount)}</span>
                        <span className="bid-time">{new Date(bid.timestamp).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default AuctionDetail;
