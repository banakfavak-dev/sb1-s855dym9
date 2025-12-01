import { useState, useEffect } from 'react';
import { UserPlus, Trash2, Award, Plus, CheckCircle, XCircle, ExternalLink, Download } from 'lucide-react';
import bcrypt from 'bcryptjs';
import { supabase } from '../lib/supabase';
import { getAuthenticatedAdminClient } from '../utils/adminAuth';
import { fetchTwitterProfile } from '../utils/twitterScraper';

interface AdminUser {
  id: string;
  email: string;
  created_at: string;
}

interface KOLAccount {
  id: string;
  account_handle: string;
  account_name: string;
  follower_count: number;
  account_url: string;
  is_active: boolean;
  created_at: string;
}

interface KOLRequest {
  id: string;
  account_handle: string;
  requester_name: string;
  requester_email: string;
  reason: string | null;
  status: 'pending' | 'approved' | 'rejected';
  reviewed_at: string | null;
  reviewed_by: string | null;
  rejection_reason: string | null;
  created_at: string;
  updated_at: string;
}

interface AdminPanelProps {
  currentAdminEmail: string;
  onKOLUpdate?: () => void;
}

export function AdminPanel({ currentAdminEmail, onKOLUpdate }: AdminPanelProps) {
  const [adminUsers, setAdminUsers] = useState<AdminUser[]>([]);
  const [showAddAdmin, setShowAddAdmin] = useState(false);
  const [newEmail, setNewEmail] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [kolAccounts, setKolAccounts] = useState<KOLAccount[]>([]);
  const [showAddKOL, setShowAddKOL] = useState(false);
  const [newKOL, setNewKOL] = useState({
    account_handle: '',
    account_name: '',
    follower_count: 0,
    account_url: ''
  });
  const [kolRequests, setKolRequests] = useState<KOLRequest[]>([]);
  const [requestFilter, setRequestFilter] = useState<'all' | 'pending' | 'approved' | 'rejected'>('pending');
  const [isFetchingTwitterData, setIsFetchingTwitterData] = useState(false);
  const [twitterFetchError, setTwitterFetchError] = useState('');

  useEffect(() => {
    fetchAdminUsers();
    fetchKOLAccounts();
    fetchKOLRequests();
  }, []);

  const fetchAdminUsers = async () => {
    try {
      const { data, error } = await supabase
        .from('admin_users')
        .select('id, email, created_at')
        .order('created_at', { ascending: true });

      if (error) throw error;
      if (data) setAdminUsers(data);
    } catch (err) {
      console.error('Failed to fetch admin users:', err);
    }
  };

  const handleAddAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    try {
      const adminClient = getAuthenticatedAdminClient();
      if (!adminClient) {
        setError('Admin session expired. Please log in again.');
        setIsLoading(false);
        return;
      }

      const existingAdmin = await supabase
        .from('admin_users')
        .select('email')
        .eq('email', newEmail.toLowerCase())
        .maybeSingle();

      if (existingAdmin.data) {
        setError('An admin with this email already exists');
        setIsLoading(false);
        return;
      }

      const passwordHash = await bcrypt.hash(newPassword, 10);

      const { error: insertError } = await adminClient
        .from('admin_users')
        .insert([
          {
            email: newEmail.toLowerCase(),
            password_hash: passwordHash,
          },
        ]);

      if (insertError) throw insertError;

      await fetchAdminUsers();
      setNewEmail('');
      setNewPassword('');
      setShowAddAdmin(false);
    } catch (err) {
      console.error('Failed to add admin:', err);
      setError('Failed to add admin. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleDeleteAdmin = async (id: string, email: string) => {
    if (email === currentAdminEmail) {
      alert('You cannot delete your own account');
      return;
    }

    if (!confirm(`Are you sure you want to remove admin access for ${email}?`)) {
      return;
    }

    try {
      const adminClient = getAuthenticatedAdminClient();
      if (!adminClient) {
        alert('Admin session expired. Please log in again.');
        return;
      }

      const { error } = await adminClient
        .from('admin_users')
        .delete()
        .eq('id', id);

      if (error) throw error;
      await fetchAdminUsers();
    } catch (err) {
      console.error('Failed to delete admin:', err);
      alert('Failed to delete admin');
    }
  };

  const fetchKOLAccounts = async () => {
    try {
      const { data, error } = await supabase
        .from('kol_accounts')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      if (data) setKolAccounts(data);
    } catch (err) {
      console.error('Failed to fetch KOL accounts:', err);
    }
  };

  const handleFetchTwitterData = async () => {
    if (!newKOL.account_handle.trim()) {
      setTwitterFetchError('Please enter a username first');
      return;
    }

    setIsFetchingTwitterData(true);
    setTwitterFetchError('');

    try {
      const twitterData = await fetchTwitterProfile(newKOL.account_handle);
      setNewKOL({
        account_handle: twitterData.account_handle,
        account_name: twitterData.account_name,
        follower_count: twitterData.follower_count,
        account_url: twitterData.account_url
      });
    } catch (err) {
      console.error('Failed to fetch Twitter data:', err);
      setTwitterFetchError(err instanceof Error ? err.message : 'Failed to fetch Twitter data');
    } finally {
      setIsFetchingTwitterData(false);
    }
  };

  const handleAddKOL = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    try {
      const adminClient = getAuthenticatedAdminClient();
      if (!adminClient) {
        setError('Admin session expired. Please log in again.');
        setIsLoading(false);
        return;
      }

      const { error: insertError } = await adminClient
        .from('kol_accounts')
        .insert([{
          account_handle: newKOL.account_handle.replace('@', ''),
          account_name: newKOL.account_name,
          follower_count: newKOL.follower_count,
          account_url: newKOL.account_url,
          is_active: true
        }]);

      if (insertError) throw insertError;

      await fetchKOLAccounts();
      setNewKOL({
        account_handle: '',
        account_name: '',
        follower_count: 0,
        account_url: ''
      });
      setShowAddKOL(false);
      setTwitterFetchError('');
      if (onKOLUpdate) onKOLUpdate();
    } catch (err) {
      console.error('Failed to add KOL:', err);
      setError('Failed to add KOL account. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleToggleKOLStatus = async (id: string, currentStatus: boolean) => {
    try {
      const adminClient = getAuthenticatedAdminClient();
      if (!adminClient) {
        alert('Admin session expired. Please log in again.');
        return;
      }

      const { error } = await adminClient
        .from('kol_accounts')
        .update({ is_active: !currentStatus })
        .eq('id', id);

      if (error) throw error;
      await fetchKOLAccounts();
      if (onKOLUpdate) onKOLUpdate();
    } catch (err) {
      console.error('Failed to update KOL status:', err);
      alert('Failed to update KOL status');
    }
  };

  const handleDeleteKOL = async (id: string, name: string) => {
    if (!confirm(`Are you sure you want to delete ${name}? This will also delete all associated calls.`)) {
      return;
    }

    try {
      const adminClient = getAuthenticatedAdminClient();
      if (!adminClient) {
        alert('Admin session expired. Please log in again.');
        return;
      }

      const { error } = await adminClient
        .from('kol_accounts')
        .delete()
        .eq('id', id);

      if (error) throw error;
      await fetchKOLAccounts();
      if (onKOLUpdate) onKOLUpdate();
    } catch (err) {
      console.error('Failed to delete KOL:', err);
      alert('Failed to delete KOL account');
    }
  };

  const fetchKOLRequests = async () => {
    try {
      const { data, error } = await supabase
        .from('kol_requests')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      if (data) setKolRequests(data);
    } catch (err) {
      console.error('Failed to fetch KOL requests:', err);
    }
  };

  const handleApproveRequest = async (request: KOLRequest) => {
    setNewKOL({
      account_handle: request.account_handle,
      account_name: '',
      follower_count: 0,
      account_url: `https://x.com/${request.account_handle}`
    });
    setShowAddKOL(true);

    try {
      const adminClient = getAuthenticatedAdminClient();
      if (!adminClient) {
        alert('Admin session expired. Please log in again.');
        return;
      }

      const { error } = await adminClient
        .from('kol_requests')
        .update({
          status: 'approved',
          reviewed_at: new Date().toISOString(),
          reviewed_by: currentAdminEmail
        })
        .eq('id', request.id);

      if (error) throw error;
      await fetchKOLRequests();
    } catch (err) {
      console.error('Failed to approve request:', err);
    }
  };

  const handleRejectRequest = async (requestId: string) => {
    const reason = prompt('Reason for rejection (optional):');

    try {
      const adminClient = getAuthenticatedAdminClient();
      if (!adminClient) {
        alert('Admin session expired. Please log in again.');
        return;
      }

      const { error } = await adminClient
        .from('kol_requests')
        .update({
          status: 'rejected',
          reviewed_at: new Date().toISOString(),
          reviewed_by: currentAdminEmail,
          rejection_reason: reason || null
        })
        .eq('id', requestId);

      if (error) throw error;
      await fetchKOLRequests();
    } catch (err) {
      console.error('Failed to reject request:', err);
      alert('Failed to reject request');
    }
  };

  return (
    <div className="p-6 bg-slate-900/50 rounded-lg border border-gray-700">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="text-lg font-semibold text-white">Admin Management</h3>
          <p className="text-sm text-gray-400">Logged in as: {currentAdminEmail}</p>
        </div>
        <button
          onClick={() => setShowAddAdmin(!showAddAdmin)}
          className="flex items-center gap-2 px-4 py-2 bg-green-400 text-black rounded-lg hover:bg-green-500 transition-colors font-semibold"
        >
          <UserPlus className="w-4 h-4" />
          Add Admin
        </button>
      </div>

      {showAddAdmin && (
        <form onSubmit={handleAddAdmin} className="mb-6 p-4 bg-gray-800/50 rounded-lg border border-gray-700">
          <h4 className="text-white font-medium mb-4">Add New Admin</h4>
          <div className="space-y-3">
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">
                Email
              </label>
              <input
                type="email"
                value={newEmail}
                onChange={(e) => setNewEmail(e.target.value)}
                required
                placeholder="admin@example.com"
                className="w-full px-4 py-2 bg-gray-800/50 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-green-400"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">
                Password
              </label>
              <input
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                required
                minLength={8}
                placeholder="Minimum 8 characters"
                className="w-full px-4 py-2 bg-gray-800/50 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-green-400"
              />
            </div>
            {error && (
              <div className="p-3 bg-red-500/20 border border-red-500/30 rounded-lg text-red-400 text-sm">
                {error}
              </div>
            )}
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => {
                  setShowAddAdmin(false);
                  setNewEmail('');
                  setNewPassword('');
                  setError('');
                }}
                className="flex-1 px-4 py-2 bg-gray-700 text-white rounded-lg hover:bg-gray-600 transition-colors font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isLoading}
                className="flex-1 px-4 py-2 bg-green-400 text-black rounded-lg hover:bg-green-500 transition-colors font-semibold disabled:opacity-50"
              >
                {isLoading ? 'Adding...' : 'Add Admin'}
              </button>
            </div>
          </div>
        </form>
      )}

      <div className="space-y-2 mb-8">
        <h4 className="text-white font-medium mb-3">Admin Users ({adminUsers.length})</h4>
        {adminUsers.map((admin) => (
          <div
            key={admin.id}
            className="flex items-center justify-between p-3 bg-gray-800/30 rounded-lg"
          >
            <div>
              <p className="text-white font-medium">{admin.email}</p>
              <p className="text-xs text-gray-400">
                Added: {new Date(admin.created_at).toLocaleDateString()}
              </p>
            </div>
            {admin.email !== currentAdminEmail && (
              <button
                onClick={() => handleDeleteAdmin(admin.id, admin.email)}
                className="text-gray-400 hover:text-red-400 transition-colors"
              >
                <Trash2 className="w-5 h-5" />
              </button>
            )}
          </div>
        ))}
      </div>

      {/* KOL Management Section */}
      <div className="border-t border-gray-700 pt-6">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-lg font-semibold text-white flex items-center gap-2">
              <Award className="w-5 h-5 text-yellow-400" />
              KOL Management
            </h3>
            <p className="text-sm text-gray-400">Manage X/Twitter crypto influencer accounts</p>
          </div>
          <button
            onClick={() => setShowAddKOL(!showAddKOL)}
            className="flex items-center gap-2 px-4 py-2 bg-yellow-400 text-black rounded-lg hover:bg-yellow-500 transition-colors font-semibold"
          >
            <Plus className="w-4 h-4" />
            Add KOL
          </button>
        </div>

        {showAddKOL && (
          <form onSubmit={handleAddKOL} className="mb-6 p-4 bg-gray-800/50 rounded-lg border border-gray-700">
            <h4 className="text-white font-medium mb-4">Add New KOL Account</h4>
            <div className="space-y-3">
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  X Username (with or without @)
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={newKOL.account_handle}
                    onChange={(e) => setNewKOL({ ...newKOL, account_handle: e.target.value })}
                    required
                    placeholder="elonmusk or @elonmusk"
                    className="flex-1 px-4 py-2 bg-gray-800/50 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-yellow-400"
                  />
                  <button
                    type="button"
                    onClick={handleFetchTwitterData}
                    disabled={isFetchingTwitterData || !newKOL.account_handle.trim()}
                    className="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors font-semibold disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                  >
                    <Download className="w-4 h-4" />
                    {isFetchingTwitterData ? 'Fetching...' : 'Auto-Fill'}
                  </button>
                </div>
                {twitterFetchError && (
                  <p className="mt-1 text-sm text-red-400">{twitterFetchError}</p>
                )}
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Display Name
                </label>
                <input
                  type="text"
                  value={newKOL.account_name}
                  onChange={(e) => setNewKOL({ ...newKOL, account_name: e.target.value })}
                  required
                  placeholder="Elon Musk"
                  className="w-full px-4 py-2 bg-gray-800/50 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-yellow-400"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Follower Count (optional)
                </label>
                <input
                  type="number"
                  value={newKOL.follower_count}
                  onChange={(e) => setNewKOL({ ...newKOL, follower_count: parseInt(e.target.value) || 0 })}
                  placeholder="1000000"
                  className="w-full px-4 py-2 bg-gray-800/50 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-yellow-400"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Profile URL
                </label>
                <input
                  type="url"
                  value={newKOL.account_url}
                  onChange={(e) => setNewKOL({ ...newKOL, account_url: e.target.value })}
                  required
                  placeholder="https://x.com/elonmusk"
                  className="w-full px-4 py-2 bg-gray-800/50 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-yellow-400"
                />
              </div>
              {error && (
                <div className="p-3 bg-red-500/20 border border-red-500/30 rounded-lg text-red-400 text-sm">
                  {error}
                </div>
              )}
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setShowAddKOL(false);
                    setNewKOL({
                      account_handle: '',
                      account_name: '',
                      follower_count: 0,
                      account_url: ''
                    });
                    setError('');
                  }}
                  className="flex-1 px-4 py-2 bg-gray-700 text-white rounded-lg hover:bg-gray-600 transition-colors font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isLoading}
                  className="flex-1 px-4 py-2 bg-yellow-400 text-black rounded-lg hover:bg-yellow-500 transition-colors font-semibold disabled:opacity-50"
                >
                  {isLoading ? 'Adding...' : 'Add KOL'}
                </button>
              </div>
            </div>
          </form>
        )}

        <div className="space-y-2">
          <h4 className="text-white font-medium mb-3">KOL Accounts ({kolAccounts.length})</h4>
          {kolAccounts.length === 0 ? (
            <p className="text-gray-500 text-center py-4">No KOL accounts added yet</p>
          ) : (
            kolAccounts.map((kol) => (
              <div
                key={kol.id}
                className="flex items-center justify-between p-3 bg-gray-800/30 rounded-lg"
              >
                <div className="flex-1">
                  <p className="text-white font-medium">{kol.account_name}</p>
                  <p className="text-sm text-blue-400">@{kol.account_handle}</p>
                  <p className="text-xs text-gray-400">
                    Added: {new Date(kol.created_at).toLocaleDateString()}
                    {kol.follower_count > 0 && ` • ${kol.follower_count.toLocaleString()} followers`}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handleToggleKOLStatus(kol.id, kol.is_active)}
                    className={`px-3 py-1 rounded text-xs font-medium transition-colors ${
                      kol.is_active
                        ? 'bg-green-400/20 text-green-400 hover:bg-green-400/30'
                        : 'bg-gray-600/20 text-gray-400 hover:bg-gray-600/30'
                    }`}
                  >
                    {kol.is_active ? 'Active' : 'Inactive'}
                  </button>
                  <button
                    onClick={() => handleDeleteKOL(kol.id, kol.account_name)}
                    className="text-gray-400 hover:text-red-400 transition-colors"
                  >
                    <Trash2 className="w-5 h-5" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* KOL Request Management Section */}
      <div className="border-t border-gray-700 pt-6 mt-6">
        <div className="mb-4">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-semibold text-white flex items-center gap-2">
              KOL Requests
              {kolRequests.filter(r => r.status === 'pending').length > 0 && (
                <span className="px-2 py-1 bg-yellow-400/20 text-yellow-400 text-xs rounded-full font-semibold">
                  {kolRequests.filter(r => r.status === 'pending').length} Pending
                </span>
              )}
            </h3>
          </div>
          <p className="text-sm text-gray-400 mt-1">Review user submissions for new KOL accounts</p>
        </div>

        {/* Filter Tabs */}
        <div className="flex items-center gap-4 mb-4 border-b border-gray-700">
          {(['pending', 'approved', 'rejected', 'all'] as const).map((filter) => (
            <button
              key={filter}
              onClick={() => setRequestFilter(filter)}
              className={`pb-3 capitalize transition-colors ${
                requestFilter === filter
                  ? 'text-yellow-400 border-b-2 border-yellow-400 font-semibold'
                  : 'text-gray-400 hover:text-gray-300'
              }`}
            >
              {filter}
              {filter !== 'all' && (
                <span className="ml-2 text-xs">
                  ({kolRequests.filter(r => r.status === filter).length})
                </span>
              )}
            </button>
          ))}
        </div>

        <div className="space-y-3">
          {kolRequests
            .filter(req => requestFilter === 'all' || req.status === requestFilter)
            .length === 0 ? (
            <p className="text-gray-500 text-center py-6">No {requestFilter !== 'all' ? requestFilter : ''} requests</p>
          ) : (
            kolRequests
              .filter(req => requestFilter === 'all' || req.status === requestFilter)
              .map((request) => (
                <div
                  key={request.id}
                  className={`p-4 rounded-lg border ${
                    request.status === 'pending'
                      ? 'bg-yellow-400/5 border-yellow-400/30'
                      : request.status === 'approved'
                      ? 'bg-green-400/5 border-green-400/30'
                      : 'bg-red-400/5 border-red-400/30'
                  }`}
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2">
                        <h4 className="text-white font-semibold">@{request.account_handle}</h4>
                        <span className={`px-2 py-1 rounded text-xs font-medium ${
                          request.status === 'pending'
                            ? 'bg-yellow-400/20 text-yellow-400'
                            : request.status === 'approved'
                            ? 'bg-green-400/20 text-green-400'
                            : 'bg-red-400/20 text-red-400'
                        }`}>
                          {request.status}
                        </span>
                        <a
                          href={`https://x.com/${request.account_handle}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-blue-400 hover:text-blue-300 flex items-center gap-1 text-xs"
                        >
                          View Profile
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      </div>
                      <div className="text-sm text-gray-400 space-y-1">
                        <p>
                          <span className="font-medium">Requested by:</span> {request.requester_name} ({request.requester_email})
                        </p>
                        {request.reason && (
                          <p>
                            <span className="font-medium">Reason:</span> {request.reason}
                          </p>
                        )}
                        <p className="text-xs">
                          Submitted: {new Date(request.created_at).toLocaleString()}
                        </p>
                        {request.reviewed_at && (
                          <p className="text-xs">
                            Reviewed by {request.reviewed_by} on {new Date(request.reviewed_at).toLocaleString()}
                          </p>
                        )}
                        {request.rejection_reason && (
                          <p className="text-xs text-red-400">
                            Rejection reason: {request.rejection_reason}
                          </p>
                        )}
                      </div>
                    </div>
                    {request.status === 'pending' && (
                      <div className="flex items-center gap-2 ml-4">
                        <button
                          onClick={() => handleApproveRequest(request)}
                          className="px-3 py-2 bg-green-400/20 text-green-400 rounded hover:bg-green-400/30 transition-colors flex items-center gap-1 text-sm font-medium"
                        >
                          <CheckCircle className="w-4 h-4" />
                          Approve
                        </button>
                        <button
                          onClick={() => handleRejectRequest(request.id)}
                          className="px-3 py-2 bg-red-400/20 text-red-400 rounded hover:bg-red-400/30 transition-colors flex items-center gap-1 text-sm font-medium"
                        >
                          <XCircle className="w-4 h-4" />
                          Reject
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              ))
          )}
        </div>
      </div>
    </div>
  );
}
