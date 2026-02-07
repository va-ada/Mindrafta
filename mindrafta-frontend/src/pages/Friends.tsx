import React, { useState, useEffect } from 'react';
import { apiFetchFriends, apiSendFriendRequest, apiGetFriendRequests, apiRespondToFriendRequest } from '../api/api';
import { Friend } from '../types/common';
import Card from '../components/common/Card';
import Button from '../components/common/Button';
import LoadingSpinner from '../components/common/LoadingSpinner';
import toast from 'react-hot-toast';
import { motion, AnimatePresence } from 'framer-motion';
import './Friends.css';

interface FriendRequest {
  id: string;
  fromUser: {
    id: string;
    name: string;
    email: string;
    course?: string;
  };
  createdAt: string;
}

const FriendsPage: React.FC = () => {
  const [friends, setFriends] = useState<Friend[]>([]);
  const [pendingRequests, setPendingRequests] = useState<FriendRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [newFriendEmail, setNewFriendEmail] = useState('');
  const [sendingRequest, setSendingRequest] = useState(false);
  const [processingId, setProcessingId] = useState<string | null>(null);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [friendsRes, requestsRes] = await Promise.all([
        apiFetchFriends(),
        apiGetFriendRequests()
      ]);

      const friendsData = friendsRes.data.success ? friendsRes.data.data : friendsRes.data;
      setFriends(Array.isArray(friendsData) ? friendsData : []);

      const requestsData = requestsRes.data.success ? requestsRes.data.data : requestsRes.data;
      setPendingRequests(Array.isArray(requestsData) ? requestsData : []);
    } catch (error) {
      console.error('Error fetching data:', error);
      setFriends([]);
      setPendingRequests([]);
    } finally {
      setLoading(false);
    }
  };

  const handleSendRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFriendEmail.trim()) return;

    setSendingRequest(true);
    try {
      await apiSendFriendRequest(newFriendEmail);
      toast.success('Friend request sent! 📬');
      setNewFriendEmail('');
    } catch (error: any) {
      toast.error(error.response?.data?.msg || 'Failed to send friend request');
    } finally {
      setSendingRequest(false);
    }
  };

  const handleRespondToRequest = async (requestId: string, action: 'accept' | 'decline') => {
    setProcessingId(requestId);
    try {
      await apiRespondToFriendRequest(requestId, action);
      toast.success(action === 'accept' ? 'Friend added! 🎉' : 'Request declined');

      // Remove from pending and refresh if accepted
      setPendingRequests(prev => prev.filter(r => r.id !== requestId));
      if (action === 'accept') {
        fetchData(); // Refresh friends list
      }
    } catch (error: any) {
      toast.error(error.response?.data?.msg || 'Failed to respond to request');
    } finally {
      setProcessingId(null);
    }
  };

  if (loading) return <LoadingSpinner />;

  return (
    <div className="friends-container">
      <motion.div
        className="friends-header"
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <h1>👥 Friends</h1>
        <p className="friends-subtitle">Connect with classmates and share your learning journey</p>
      </motion.div>

      {/* Pending Friend Requests */}
      {pendingRequests.length > 0 && (
        <motion.div
          className="pending-requests-section"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
        >
          <h2>📬 Friend Requests ({pendingRequests.length})</h2>
          <div className="requests-list">
            <AnimatePresence>
              {pendingRequests.map((request) => (
                <motion.div
                  key={request.id}
                  className="request-card"
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 20 }}
                  layout
                >
                  <div className="request-avatar">
                    {request.fromUser.name.charAt(0).toUpperCase()}
                  </div>
                  <div className="request-info">
                    <h3>{request.fromUser.name}</h3>
                    <p>{request.fromUser.email}</p>
                    {request.fromUser.course && (
                      <span className="request-course">{request.fromUser.course}</span>
                    )}
                  </div>
                  <div className="request-actions">
                    <Button
                      onClick={() => handleRespondToRequest(request.id, 'accept')}
                      disabled={processingId === request.id}
                      className="accept-btn"
                    >
                      ✓ Accept
                    </Button>
                    <Button
                      variant="secondary"
                      onClick={() => handleRespondToRequest(request.id, 'decline')}
                      disabled={processingId === request.id}
                      className="decline-btn"
                    >
                      ✕ Decline
                    </Button>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        </motion.div>
      )}

      {/* Add New Friend */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
      >
        <Card title="➕ Add New Friend" className="add-friend-card">
          <form onSubmit={handleSendRequest} className="add-friend-form">
            <div className="form-row">
              <input
                type="email"
                value={newFriendEmail}
                onChange={(e) => setNewFriendEmail(e.target.value)}
                placeholder="Enter friend's email address"
                required
                className="friend-email-input"
              />
              <Button type="submit" disabled={sendingRequest}>
                {sendingRequest ? 'Sending...' : '📤 Send Request'}
              </Button>
            </div>
          </form>
        </Card>
      </motion.div>

      {/* Friends List */}
      <motion.div
        className="friends-list-section"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
      >
        <h2>🤝 Your Friends ({friends.length})</h2>

        {friends.length === 0 ? (
          <div className="empty-friends">
            <div className="empty-icon">👋</div>
            <h3>No friends yet</h3>
            <p>Add friends to share study materials and collaborate!</p>
          </div>
        ) : (
          <div className="friends-grid">
            {friends.map((friend) => (
              <motion.div
                key={friend.id}
                className="friend-card"
                whileHover={{ scale: 1.02 }}
                transition={{ type: 'spring', stiffness: 300 }}
              >
                <div className="friend-avatar">
                  {friend.name.charAt(0).toUpperCase()}
                </div>
                <div className="friend-details">
                  <h3>{friend.name}</h3>
                  <p className="friend-email">{friend.email}</p>
                  {friend.course && (
                    <span className="friend-course">📚 {friend.course}</span>
                  )}
                  {friend.friendshipDate && (
                    <span className="friend-since">
                      Friends since {new Date(friend.friendshipDate).toLocaleDateString()}
                    </span>
                  )}
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </motion.div>
    </div>
  );
};

export default FriendsPage;