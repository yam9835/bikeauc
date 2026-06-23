import React, { useState, useEffect, useCallback } from 'react';
import { adminAPI, auctionAPI } from '../utils/api';
import { formatPrice, formatDate, formatNumber } from '../utils/format';
import { toast } from 'react-hot-toast';
import './Admin.css';

const STATUS_OPTIONS = ['upcoming', 'live', 'ended', 'cancelled', 'sold'];
const STATUS_COLORS = {
  upcoming: 'badge-upcoming',
  live: 'badge-live',
  ended: 'badge-ended',
  sold: 'badge-sold',
  cancelled: 'badge-cancelled',
};

export default function Admin() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [auctions, setAuctions] = useState([]);
  const [auctionPage, setAuctionPage] = useState(1);
  const [auctionTotal, setAuctionTotal] = useState(0);
  const [auctionFilter, setAuctionFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState({});

  // Create auction modal
  const [showCreate, setShowCreate] = useState(false);
  const [createForm, setCreateForm] = useState({
    title: '', category: 'sport',
    'bike.make': '', 'bike.model': '', 'bike.year': '', 'bike.mileage': '',
    'bike.engineCC': '', 'bike.color': '', 'bike.condition': 'good',
    startingPrice: '', minimumBidIncrement: '500',
    startTime: '', endTime: '',
    description: '', location: '',
    images: '',
  });
  const [createLoading, setCreateLoading] = useState(false);

  const fetchStats = useCallback(async () => {
    try {
      const res = await adminAPI.getDashboardStats();
      setStats(res.data.data);
    } catch { toast.error('Failed to load stats'); }
  }, []);

  const fetchUsers = useCallback(async () => {
    try {
      const res = await adminAPI.getUsers();
      setUsers(res.data.data);
    } catch { toast.error('Failed to load users'); }
  }, []);

  const fetchAuctions = useCallback(async () => {
    try {
      const params = { page: auctionPage, limit: 10 };
      if (auctionFilter !== 'all') params.status = auctionFilter;
      const res = await auctionAPI.getAll(params);
      setAuctions(res.data.data);
      setAuctionTotal(res.data.pagination?.total || 0);
    } catch { toast.error('Failed to load auctions'); }
  }, [auctionPage, auctionFilter]);

  useEffect(() => {
    setLoading(true);
    const loads = [fetchStats()];
    if (activeTab === 'users') loads.push(fetchUsers());
    if (activeTab === 'auctions') loads.push(fetchAuctions());
    Promise.all(loads).finally(() => setLoading(false));
  }, [activeTab, fetchStats, fetchUsers, fetchAuctions]);

  const handleToggleUser = async (userId, currentStatus) => {
    setActionLoading(p => ({ ...p, [userId]: true }));
    try {
      await adminAPI.toggleUserStatus(userId);
      toast.success(`User ${currentStatus ? 'deactivated' : 'activated'}`);
      fetchUsers();
    } catch { toast.error('Failed to update user'); }
    finally { setActionLoading(p => ({ ...p, [userId]: false })); }
  };

  const handleStatusChange = async (auctionId, newStatus) => {
    setActionLoading(p => ({ ...p, [auctionId]: true }));
    try {
      await adminAPI.updateAuctionStatus(auctionId, { status: newStatus });
      toast.success(`Auction set to ${newStatus}`);
      fetchAuctions();
      fetchStats();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update status');
    } finally { setActionLoading(p => ({ ...p, [auctionId]: false })); }
  };

  const handleToggleFeature = async (auctionId, isFeatured) => {
    setActionLoading(p => ({ ...p, [`feat_${auctionId}`]: true }));
    try {
      await adminAPI.toggleFeature(auctionId);
      toast.success(isFeatured ? 'Removed from featured' : 'Marked as featured');
      fetchAuctions();
    } catch { toast.error('Failed to update featured status'); }
    finally { setActionLoading(p => ({ ...p, [`feat_${auctionId}`]: false })); }
  };

  const handleCreateChange = (e) => {
    const { name, value } = e.target;
    setCreateForm(p => ({ ...p, [name]: value }));
  };

  const handleCreateAuction = async (e) => {
    e.preventDefault();
    setCreateLoading(true);
    try {
      const payload = {
        title: createForm.title,
        description: createForm.description,
        category: createForm.category,
        location: createForm.location,
        startingPrice: Number(createForm.startingPrice),
        minimumBidIncrement: Number(createForm.minimumBidIncrement),
        startTime: new Date(createForm.startTime).toISOString(),
        endTime: new Date(createForm.endTime).toISOString(),
        bike: {
          make: createForm['bike.make'],
          model: createForm['bike.model'],
          year: Number(createForm['bike.year']),
          mileage: Number(createForm['bike.mileage']),
          engineCC: Number(createForm['bike.engineCC']),
          color: createForm['bike.color'],
          condition: createForm['bike.condition'],
        },
        images: createForm.images
          ? createForm.images.split('\n').map(s => s.trim()).filter(Boolean).map(url => ({ url, alt: createForm.title }))
          : [],
      };
      await auctionAPI.create(payload);
      toast.success('Auction created!');
      setShowCreate(false);
      setCreateForm({
        title: '', category: 'sport',
        'bike.make': '', 'bike.model': '', 'bike.year': '', 'bike.mileage': '',
        'bike.engineCC': '', 'bike.color': '', 'bike.condition': 'good',
        startingPrice: '', minimumBidIncrement: '500',
        startTime: '', endTime: '',
        description: '', location: '',
        images: '',
      });
      fetchAuctions();
      fetchStats();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create auction');
    } finally { setCreateLoading(false); }
  };

  const TABS = [
    { key: 'dashboard', label: '📊 Dashboard' },
    { key: 'auctions', label: '🏍️ Auctions' },
    { key: 'users', label: '👥 Users' },
  ];

  return (
    <div className="admin-page">
      <div className="admin-header">
        <div className="admin-header-inner">
          <div>
            <h1 className="admin-title">Admin Console</h1>
            <p className="admin-subtitle">BikeAuc Platform Management</p>
          </div>
          {activeTab === 'auctions' && (
            <button className="btn-create" onClick={() => setShowCreate(true)}>
              + New Auction
            </button>
          )}
        </div>
        <div className="admin-tabs">
          {TABS.map(t => (
            <button
              key={t.key}
              className={`admin-tab ${activeTab === t.key ? 'active' : ''}`}
              onClick={() => setActiveTab(t.key)}
            >{t.label}</button>
          ))}
        </div>
      </div>

      <div className="admin-body">
        {loading && activeTab === 'dashboard' ? (
          <div className="admin-loading"><div className="spinner" /></div>
        ) : (
          <>
            {/* ── DASHBOARD ── */}
            {activeTab === 'dashboard' && stats && (
              <div className="dashboard-grid">
                <div className="stat-card red">
                  <div className="stat-icon">🏍️</div>
                  <div className="stat-info">
                    <div className="stat-value">{stats.auctions?.total ?? 0}</div>
                    <div className="stat-label">Total Auctions</div>
                  </div>
                </div>
                <div className="stat-card green">
                  <div className="stat-icon">🔴</div>
                  <div className="stat-info">
                    <div className="stat-value">{stats.auctions?.live ?? 0}</div>
                    <div className="stat-label">Live Now</div>
                  </div>
                </div>
                <div className="stat-card blue">
                  <div className="stat-icon">👥</div>
                  <div className="stat-info">
                    <div className="stat-value">{stats.users?.total ?? 0}</div>
                    <div className="stat-label">Registered Users</div>
                  </div>
                </div>
                <div className="stat-card gold">
                  <div className="stat-icon">💰</div>
                  <div className="stat-info">
                    <div className="stat-value">{formatPrice(stats.revenue?.total ?? 0)}</div>
                    <div className="stat-label">Total Revenue</div>
                  </div>
                </div>
                <div className="stat-card purple">
                  <div className="stat-icon">🔨</div>
                  <div className="stat-info">
                    <div className="stat-value">{formatNumber(stats.bids?.total ?? 0)}</div>
                    <div className="stat-label">Total Bids</div>
                  </div>
                </div>
                <div className="stat-card teal">
                  <div className="stat-icon">📅</div>
                  <div className="stat-info">
                    <div className="stat-value">{stats.auctions?.upcoming ?? 0}</div>
                    <div className="stat-label">Upcoming</div>
                  </div>
                </div>

                <div className="breakdown-card">
                  <h3>Auction Breakdown</h3>
                  <div className="breakdown-list">
                    {['live','upcoming','ended','sold','cancelled'].map(s => (
                      <div key={s} className="breakdown-item">
                        <span className={`badge ${STATUS_COLORS[s]}`}>{s}</span>
                        <span className="breakdown-count">{stats.auctions?.[s] ?? 0}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="breakdown-card">
                  <h3>User Stats</h3>
                  <div className="breakdown-list">
                    <div className="breakdown-item">
                      <span>Total Users</span>
                      <span className="breakdown-count">{stats.users?.total ?? 0}</span>
                    </div>
                    <div className="breakdown-item">
                      <span>Active Users</span>
                      <span className="breakdown-count">{stats.users?.active ?? 0}</span>
                    </div>
                    <div className="breakdown-item">
                      <span>Admins</span>
                      <span className="breakdown-count">{stats.users?.admins ?? 0}</span>
                    </div>
                    <div className="breakdown-item">
                      <span>Avg Bids/User</span>
                      <span className="breakdown-count">{stats.bids?.averagePerAuction ?? 0}</span>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* ── AUCTIONS ── */}
            {activeTab === 'auctions' && (
              <div className="auctions-panel">
                <div className="panel-toolbar">
                  <div className="filter-tabs">
                    {['all', ...STATUS_OPTIONS].map(s => (
                      <button
                        key={s}
                        className={`filter-btn ${auctionFilter === s ? 'active' : ''}`}
                        onClick={() => { setAuctionFilter(s); setAuctionPage(1); }}
                      >{s}</button>
                    ))}
                  </div>
                  <span className="total-label">{auctionTotal} total</span>
                </div>

                {loading ? <div className="admin-loading"><div className="spinner" /></div> : (
                  <div className="admin-table-wrap">
                    <table className="admin-table">
                      <thead>
                        <tr>
                          <th>Auction</th>
                          <th>Bike</th>
                          <th>Status</th>
                          <th>Price</th>
                          <th>Bids</th>
                          <th>End Time</th>
                          <th>Featured</th>
                          <th>Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {auctions.map(a => (
                          <tr key={a._id}>
                            <td>
                              <div className="auction-cell">
                                <span className="auction-num">{a.auctionNumber}</span>
                                <span className="auction-title-sm">{a.title}</span>
                              </div>
                            </td>
                            <td>{a.bike?.make} {a.bike?.model} ({a.bike?.year})</td>
                            <td><span className={`badge ${STATUS_COLORS[a.status]}`}>{a.status}</span></td>
                            <td>{formatPrice(a.currentPrice)}</td>
                            <td>{a.bids?.length ?? 0}</td>
                            <td>{formatDate(a.endTime)}</td>
                            <td>
                              <button
                                className={`feat-btn ${a.isFeatured ? 'featured' : ''}`}
                                onClick={() => handleToggleFeature(a._id, a.isFeatured)}
                                disabled={actionLoading[`feat_${a._id}`]}
                                title={a.isFeatured ? 'Remove from featured' : 'Mark featured'}
                              >★</button>
                            </td>
                            <td>
                              <select
                                className="status-select"
                                value={a.status}
                                onChange={e => handleStatusChange(a._id, e.target.value)}
                                disabled={actionLoading[a._id]}
                              >
                                {STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                              </select>
                            </td>
                          </tr>
                        ))}
                        {auctions.length === 0 && (
                          <tr><td colSpan={8} className="empty-row">No auctions found</td></tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                )}

                {auctionTotal > 10 && (
                  <div className="pagination">
                    <button disabled={auctionPage === 1} onClick={() => setAuctionPage(p => p - 1)}>← Prev</button>
                    <span>Page {auctionPage} of {Math.ceil(auctionTotal / 10)}</span>
                    <button disabled={auctionPage >= Math.ceil(auctionTotal / 10)} onClick={() => setAuctionPage(p => p + 1)}>Next →</button>
                  </div>
                )}
              </div>
            )}

            {/* ── USERS ── */}
            {activeTab === 'users' && (
              <div className="users-panel">
                {loading ? <div className="admin-loading"><div className="spinner" /></div> : (
                  <div className="admin-table-wrap">
                    <table className="admin-table">
                      <thead>
                        <tr>
                          <th>User</th>
                          <th>Email</th>
                          <th>Role</th>
                          <th>Bids Placed</th>
                          <th>Auctions Won</th>
                          <th>Total Spent</th>
                          <th>Status</th>
                          <th>Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {users.map(u => (
                          <tr key={u._id}>
                            <td>
                              <div className="user-cell">
                                <div className="user-avatar-sm">{u.name?.[0]?.toUpperCase()}</div>
                                <span>{u.name}</span>
                              </div>
                            </td>
                            <td>{u.email}</td>
                            <td>
                              <span className={`badge ${u.role === 'admin' ? 'badge-live' : 'badge-upcoming'}`}>
                                {u.role}
                              </span>
                            </td>
                            <td>{u.bidsPlaced ?? 0}</td>
                            <td>{u.auctionsWon ?? 0}</td>
                            <td>{formatPrice(u.totalSpent ?? 0)}</td>
                            <td>
                              <span className={`badge ${u.isActive !== false ? 'badge-sold' : 'badge-cancelled'}`}>
                                {u.isActive !== false ? 'Active' : 'Inactive'}
                              </span>
                            </td>
                            <td>
                              {u.role !== 'admin' && (
                                <button
                                  className={`toggle-btn ${u.isActive !== false ? 'deactivate' : 'activate'}`}
                                  onClick={() => handleToggleUser(u._id, u.isActive !== false)}
                                  disabled={actionLoading[u._id]}
                                >
                                  {actionLoading[u._id] ? '...' : (u.isActive !== false ? 'Deactivate' : 'Activate')}
                                </button>
                              )}
                            </td>
                          </tr>
                        ))}
                        {users.length === 0 && (
                          <tr><td colSpan={8} className="empty-row">No users found</td></tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}
          </>
        )}
      </div>

      {/* ── CREATE AUCTION MODAL ── */}
      {showCreate && (
        <div className="modal-overlay" onClick={() => setShowCreate(false)}>
          <div className="modal-box create-modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2>Create New Auction</h2>
              <button className="modal-close" onClick={() => setShowCreate(false)}>✕</button>
            </div>
            <form className="create-form" onSubmit={handleCreateAuction}>
              <div className="form-section">
                <h3>Auction Details</h3>
                <div className="form-row">
                  <div className="form-group">
                    <label>Title *</label>
                    <input name="title" value={createForm.title} onChange={handleCreateChange} required placeholder="e.g. 2021 Royal Enfield Classic 350" />
                  </div>
                  <div className="form-group">
                    <label>Category *</label>
                    <select name="category" value={createForm.category} onChange={handleCreateChange}>
                      {['sport','cruiser','adventure','naked','scooter','classic','dirt','other'].map(c => (
                        <option key={c} value={c}>{c.charAt(0).toUpperCase()+c.slice(1)}</option>
                      ))}
                    </select>
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label>Starting Price (₹) *</label>
                    <input name="startingPrice" type="number" value={createForm.startingPrice} onChange={handleCreateChange} required min="1" placeholder="50000" />
                  </div>
                  <div className="form-group">
                    <label>Min Bid Increment (₹)</label>
                    <input name="minimumBidIncrement" type="number" value={createForm.minimumBidIncrement} onChange={handleCreateChange} min="100" />
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label>Start Time *</label>
                    <input name="startTime" type="datetime-local" value={createForm.startTime} onChange={handleCreateChange} required />
                  </div>
                  <div className="form-group">
                    <label>End Time *</label>
                    <input name="endTime" type="datetime-local" value={createForm.endTime} onChange={handleCreateChange} required />
                  </div>
                </div>
                <div className="form-group">
                  <label>Location</label>
                  <input name="location" value={createForm.location} onChange={handleCreateChange} placeholder="e.g. Hyderabad, Telangana" />
                </div>
                <div className="form-group">
                  <label>Description</label>
                  <textarea name="description" value={createForm.description} onChange={handleCreateChange} rows={3} placeholder="Describe the motorcycle..." />
                </div>
                <div className="form-group">
                  <label>Image URLs (one per line)</label>
                  <textarea name="images" value={createForm.images} onChange={handleCreateChange} rows={3} placeholder="https://example.com/image1.jpg&#10;https://example.com/image2.jpg" />
                </div>
              </div>

              <div className="form-section">
                <h3>Bike Specifications</h3>
                <div className="form-row">
                  <div className="form-group">
                    <label>Make *</label>
                    <input name="bike.make" value={createForm['bike.make']} onChange={handleCreateChange} required placeholder="Royal Enfield" />
                  </div>
                  <div className="form-group">
                    <label>Model *</label>
                    <input name="bike.model" value={createForm['bike.model']} onChange={handleCreateChange} required placeholder="Classic 350" />
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label>Year *</label>
                    <input name="bike.year" type="number" value={createForm['bike.year']} onChange={handleCreateChange} required min="1990" max="2025" placeholder="2021" />
                  </div>
                  <div className="form-group">
                    <label>Mileage (km)</label>
                    <input name="bike.mileage" type="number" value={createForm['bike.mileage']} onChange={handleCreateChange} min="0" placeholder="12000" />
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label>Engine (CC)</label>
                    <input name="bike.engineCC" type="number" value={createForm['bike.engineCC']} onChange={handleCreateChange} placeholder="350" />
                  </div>
                  <div className="form-group">
                    <label>Color</label>
                    <input name="bike.color" value={createForm['bike.color']} onChange={handleCreateChange} placeholder="Stealth Black" />
                  </div>
                </div>
                <div className="form-group">
                  <label>Condition</label>
                  <select name="bike.condition" value={createForm['bike.condition']} onChange={handleCreateChange}>
                    {['excellent','good','fair','poor'].map(c => (
                      <option key={c} value={c}>{c.charAt(0).toUpperCase()+c.slice(1)}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="modal-actions">
                <button type="button" className="btn-cancel" onClick={() => setShowCreate(false)}>Cancel</button>
                <button type="submit" className="btn-submit" disabled={createLoading}>
                  {createLoading ? 'Creating...' : 'Create Auction'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
