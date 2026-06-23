import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { auctionAPI } from '../utils/api';
import AuctionCard from '../components/auction/AuctionCard';
import { formatPrice } from '../utils/format';
import './Home.css';

const StatCard = ({ value, label, icon }) => (
  <div className="stat-card home-stat">
    <div className="stat-icon">{icon}</div>
    <div className="stat-value">{value}</div>
    <div className="stat-label">{label}</div>
  </div>
);

const Home = () => {
  const [liveAuctions, setLiveAuctions] = useState([]);
  const [upcomingAuctions, setUpcomingAuctions] = useState([]);
  const [pastAuctions, setPastAuctions] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    const fetchAll = async () => {
      try {
        const [liveRes, upcomingRes, pastRes, statsRes] = await Promise.all([
          auctionAPI.getAll({ status: 'live', limit: 3 }),
          auctionAPI.getAll({ status: 'upcoming', limit: 4 }),
          auctionAPI.getAll({ status: 'sold', limit: 4, sort: '-endTime' }),
          auctionAPI.getStats(),
        ]);
        setLiveAuctions(liveRes.data.data);
        setUpcomingAuctions(upcomingRes.data.data);
        setPastAuctions(pastRes.data.data);
        setStats(statsRes.data.data);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchAll();
  }, []);

  const handleSearch = (e) => {
    e.preventDefault();
    if (search.trim()) navigate(`/auctions?search=${encodeURIComponent(search)}`);
  };

  return (
    <div className="home">
      {/* Hero */}
      <section className="hero">
        <div className="hero-bg" />
        <div className="container hero-content">
          <div className="hero-eyebrow">🏍️ India's Premier Bike Auction Platform</div>
          <h1 className="hero-title">
            Win Your <span>Dream Bike</span><br />at the Best Price
          </h1>
          <p className="hero-subtitle">
            Bid on verified pre-owned motorcycles in real-time auctions.<br />
            Transparent bidding, trusted sellers, guaranteed titles.
          </p>

          <form className="hero-search" onSubmit={handleSearch}>
            <input
              type="text"
              className="hero-input"
              placeholder="Search by make, model, or keyword..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <button type="submit" className="btn btn-primary btn-lg">Search</button>
          </form>

          <div className="hero-ctas">
            <Link to="/auctions?status=live" className="btn btn-primary btn-lg">
              🔴 View Live Auctions
            </Link>
            <Link to="/auctions?status=upcoming" className="btn btn-secondary btn-lg">
              Upcoming Events →
            </Link>
          </div>
        </div>

        {/* Floating live count */}
        {stats?.liveAuctions > 0 && (
          <div className="live-ticker">
            <span className="pulse-dot" />
            <span>{stats.liveAuctions} auction{stats.liveAuctions > 1 ? 's' : ''} live right now</span>
          </div>
        )}
      </section>

      {/* Stats Bar */}
      {stats && (
        <section className="stats-bar">
          <div className="container">
            <div className="stats-grid">
              <StatCard value={stats.liveAuctions} label="Live Auctions" icon="🔴" />
              <StatCard value={stats.upcomingAuctions} label="Upcoming" icon="📅" />
              <StatCard value={stats.completedAuctions} label="Completed" icon="✅" />
              <StatCard value={stats.totalBids} label="Total Bids" icon="🔨" />
            </div>
          </div>
        </section>
      )}

      {/* Live Auctions */}
      {liveAuctions.length > 0 && (
        <section className="section container">
          <div className="section-header">
            <div>
              <div className="section-eyebrow">
                <span className="live-badge-dot" />
                <span>Happening Now</span>
              </div>
              <h2 className="section-title">Live Auctions</h2>
            </div>
            <Link to="/auctions?status=live" className="btn btn-secondary btn-sm">View All →</Link>
          </div>
          <div className="grid-3">
            {liveAuctions.map(a => <AuctionCard key={a._id} auction={a} />)}
          </div>
        </section>
      )}

      {/* Upcoming */}
      {upcomingAuctions.length > 0 && (
        <section className="section container upcoming-section">
          <div className="section-header">
            <div>
              <div className="section-eyebrow upcoming-eyebrow">📅 Next Up</div>
              <h2 className="section-title">Upcoming Auctions</h2>
              <p className="section-subtitle">Register now and be ready when bidding opens</p>
            </div>
            <Link to="/auctions?status=upcoming" className="btn btn-secondary btn-sm">View All →</Link>
          </div>
          <div className="grid-4">
            {upcomingAuctions.map(a => <AuctionCard key={a._id} auction={a} />)}
          </div>
        </section>
      )}

      {/* Past Results */}
      {pastAuctions.length > 0 && (
        <section className="section container">
          <div className="section-header">
            <div>
              <div className="section-eyebrow past-eyebrow">🏆 Results</div>
              <h2 className="section-title">Recent Sales</h2>
              <p className="section-subtitle">See what bikes have sold and at what price</p>
            </div>
            <Link to="/auctions?status=sold" className="btn btn-secondary btn-sm">View All →</Link>
          </div>
          <div className="grid-4">
            {pastAuctions.map(a => <AuctionCard key={a._id} auction={a} />)}
          </div>
        </section>
      )}

      {/* How It Works */}
      <section className="section how-it-works">
        <div className="container">
          <div className="section-header center">
            <h2 className="section-title">How BikeAuc Works</h2>
            <p className="section-subtitle">Start bidding in three simple steps</p>
          </div>
          <div className="steps-grid">
            {[
              { step: '01', icon: '👤', title: 'Create Account', desc: 'Register for free and verify your details to start bidding on auctions.' },
              { step: '02', icon: '🔍', title: 'Browse & Watch', desc: 'Explore live and upcoming auctions. Add bikes to your watchlist to get alerts.' },
              { step: '03', icon: '🔨', title: 'Bid & Win', desc: 'Place bids in real-time. The highest bidder at closing time wins the motorcycle.' },
            ].map(step => (
              <div key={step.step} className="step-card card">
                <div className="step-num">{step.step}</div>
                <div className="step-icon">{step.icon}</div>
                <h3 className="step-title">{step.title}</h3>
                <p className="step-desc">{step.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Banner */}
      <section className="cta-banner">
        <div className="container cta-content">
          <div>
            <h2 className="cta-title">Ready to Find Your Next Bike?</h2>
            <p className="cta-sub">Join thousands of riders who've won their dream motorcycle on BikeAuc.</p>
          </div>
          <div className="cta-buttons">
            <Link to="/register" className="btn btn-primary btn-lg">Create Free Account</Link>
            <Link to="/auctions" className="btn btn-secondary btn-lg">Browse Auctions</Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="footer">
        <div className="container footer-inner">
          <div className="footer-logo">
            <span className="logo-text">Bike<span>Auc</span></span>
            <p>India's trusted motorcycle auction platform.</p>
          </div>
          <div className="footer-links">
            <Link to="/auctions?status=live">Live Auctions</Link>
            <Link to="/auctions?status=upcoming">Upcoming</Link>
            <Link to="/auctions?status=ended">Past Events</Link>
            <Link to="/register">Join Now</Link>
          </div>
        </div>
        <div className="footer-bottom container">
          <span>© 2024 BikeAuc. Built for the assignment.</span>
          <span>MERN Stack · Socket.io · MongoDB</span>
        </div>
      </footer>
    </div>
  );
};

export default Home;
