import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';
import { authAPI, auctionAPI } from '../utils/api';
import AuctionCard from '../components/auction/AuctionCard';
import { formatPrice, formatDate } from '../utils/format';
import './Profile.css';

const Profile = () => {
  const { user, updateUser } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const tab = searchParams.get('tab') || 'overview';

  const [form, setForm] = useState({ name: user?.name || '', phone: user?.phone || '' });
  const [passwordForm, setPasswordForm] = useState({ currentPassword: '', newPassword: '' });
  const [watchlist, setWatchlist] = useState([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (tab === 'watchlist') {
      auctionAPI.getAll({ limit: 20 }).then(res => {
        // Filter by user watchlist ids
        authAPI.getMe().then(meRes => {
          const wl = meRes.data.user.watchlist || [];
          setWatchlist(wl);
        });
      }).catch(() => {});
    }
  }, [tab]);

  const handleProfile = async e => {
    e.preventDefault();
    setSaving(true);
    try {
      const { data } = await authAPI.updateProfile(form);
      updateUser(data.user);
      toast.success('Profile updated');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handlePassword = async e => {
    e.preventDefault();
    setSaving(true);
    try {
      await authAPI.changePassword(passwordForm);
      toast.success('Password changed');
      setPasswordForm({ currentPassword: '', newPassword: '' });
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const tabs = [
    { key: 'overview', label: '👤 Overview' },
    { key: 'settings', label: '⚙️ Settings' },
    { key: 'watchlist', label: '❤️ Watchlist' },
  ];

  return (
    <div className="profile-page">
      <div className="container">
        {/* Header */}
        <div className="profile-header card">
          <div className="profile-avatar-lg">{user?.name?.charAt(0).toUpperCase()}</div>
          <div className="profile-info">
            <h1 className="profile-name">{user?.name}</h1>
            <p className="profile-email">{user?.email}</p>
            {user?.role === 'admin' && <span className="badge badge-live">Admin</span>}
          </div>
          <div className="profile-stats-row">
            <div className="pstat"><span className="pstat-val">{user?.bidsPlaced || 0}</span><span className="pstat-label">Bids Placed</span></div>
            <div className="pstat"><span className="pstat-val">{user?.auctionsWon || 0}</span><span className="pstat-label">Auctions Won</span></div>
            <div className="pstat"><span className="pstat-val">{formatPrice(user?.totalSpent || 0)}</span><span className="pstat-label">Total Spent</span></div>
          </div>
        </div>

        <div className="tabs">
          {tabs.map(t => (
            <button
              key={t.key}
              className={`tab-btn ${tab === t.key ? 'active' : ''}`}
              onClick={() => setSearchParams({ tab: t.key })}
            >{t.label}</button>
          ))}
        </div>

        {/* Overview */}
        {tab === 'overview' && (
          <div className="profile-tab fade-in">
            <div className="card" style={{ padding: 24 }}>
              <h2 style={{ fontSize: '1.2rem', marginBottom: 20 }}>Account Details</h2>
              <div className="account-details">
                {[
                  { label: 'Full Name', value: user?.name },
                  { label: 'Email', value: user?.email },
                  { label: 'Phone', value: user?.phone || '—' },
                  { label: 'Member Since', value: formatDate(user?.createdAt) },
                  { label: 'Last Login', value: user?.lastLogin ? formatDate(user?.lastLogin) : '—' },
                  { label: 'Account Status', value: user?.isActive ? '✅ Active' : '❌ Inactive' },
                ].map(d => (
                  <div key={d.label} className="detail-row">
                    <span className="detail-label">{d.label}</span>
                    <span className="detail-value">{d.value}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Settings */}
        {tab === 'settings' && (
          <div className="profile-tab fade-in">
            <div className="settings-grid">
              <div className="card" style={{ padding: 24 }}>
                <h2 style={{ fontSize: '1.1rem', marginBottom: 20 }}>Edit Profile</h2>
                <form onSubmit={handleProfile}>
                  <div className="form-group">
                    <label className="form-label">Full Name</label>
                    <input className="form-input" value={form.name}
                      onChange={e => setForm(f => ({ ...f, name: e.target.value }))} required />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Phone Number</label>
                    <input className="form-input" value={form.phone}
                      onChange={e => setForm(f => ({ ...f, phone: e.target.value }))} />
                  </div>
                  <button type="submit" className="btn btn-primary" disabled={saving}>
                    {saving ? 'Saving...' : 'Save Changes'}
                  </button>
                </form>
              </div>

              <div className="card" style={{ padding: 24 }}>
                <h2 style={{ fontSize: '1.1rem', marginBottom: 20 }}>Change Password</h2>
                <form onSubmit={handlePassword}>
                  <div className="form-group">
                    <label className="form-label">Current Password</label>
                    <input type="password" className="form-input" value={passwordForm.currentPassword}
                      onChange={e => setPasswordForm(f => ({ ...f, currentPassword: e.target.value }))} required />
                  </div>
                  <div className="form-group">
                    <label className="form-label">New Password</label>
                    <input type="password" className="form-input" value={passwordForm.newPassword}
                      onChange={e => setPasswordForm(f => ({ ...f, newPassword: e.target.value }))} required minLength={8} />
                  </div>
                  <button type="submit" className="btn btn-primary" disabled={saving}>
                    {saving ? 'Updating...' : 'Change Password'}
                  </button>
                </form>
              </div>
            </div>
          </div>
        )}

        {/* Watchlist */}
        {tab === 'watchlist' && (
          <div className="profile-tab fade-in">
            {watchlist.length === 0 ? (
              <div className="empty-state">
                <div style={{ fontSize: '3rem', marginBottom: 12 }}>❤️</div>
                <h3>Your watchlist is empty</h3>
                <p>Add auctions to your watchlist to track them here.</p>
              </div>
            ) : (
              <div className="grid-3">
                {watchlist.map(a => <AuctionCard key={a._id || a} auction={a} />)}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default Profile;
