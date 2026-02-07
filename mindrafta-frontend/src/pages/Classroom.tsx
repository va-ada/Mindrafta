import React, { useState, useEffect } from 'react';
import { apiFetchClassrooms, apiCreateClassroom, apiJoinClassroom } from '../api/api';
import { Classroom } from '../types/common';
import Card from '../components/common/Card';
import Button from '../components/common/Button';
import LoadingSpinner from '../components/common/LoadingSpinner';
import toast from 'react-hot-toast';
import { motion, AnimatePresence } from 'framer-motion';
import './Classroom.css';

const ClassroomPage: React.FC = () => {
  const [classrooms, setClassrooms] = useState<Classroom[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [showJoinForm, setShowJoinForm] = useState(false);
  const [creating, setCreating] = useState(false);
  const [joining, setJoining] = useState(false);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  const [createForm, setCreateForm] = useState({
    name: '',
    description: '',
    subject: ''
  });

  const [joinCode, setJoinCode] = useState('');

  useEffect(() => {
    fetchClassrooms();
  }, []);

  const fetchClassrooms = async () => {
    try {
      const response = await apiFetchClassrooms();
      const data = response.data.success ? response.data.data : response.data;
      setClassrooms(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error('Error fetching classrooms:', error);
      setClassrooms([]);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateClassroom = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!createForm.name.trim()) return;

    setCreating(true);
    try {
      await apiCreateClassroom(createForm);
      toast.success('🏫 Classroom created successfully!');
      setShowCreateForm(false);
      setCreateForm({ name: '', description: '', subject: '' });
      fetchClassrooms();
    } catch (error: any) {
      toast.error(error.response?.data?.msg || 'Failed to create classroom');
    } finally {
      setCreating(false);
    }
  };

  const handleJoinClassroom = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!joinCode.trim()) return;

    setJoining(true);
    try {
      await apiJoinClassroom(joinCode);
      toast.success('🎉 Joined classroom successfully!');
      setShowJoinForm(false);
      setJoinCode('');
      fetchClassrooms();
    } catch (error: any) {
      toast.error(error.response?.data?.msg || 'Failed to join classroom');
    } finally {
      setJoining(false);
    }
  };

  const copyInviteCode = (code: string) => {
    navigator.clipboard.writeText(code);
    setCopiedCode(code);
    toast.success('Invite code copied! 📋');
    setTimeout(() => setCopiedCode(null), 2000);
  };

  if (loading) return <LoadingSpinner />;

  return (
    <div className="classroom-container">
      <motion.div
        className="classroom-header"
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <h1>🏫 Classrooms</h1>
        <p className="classroom-subtitle">Create or join study groups to collaborate with classmates</p>
      </motion.div>

      <motion.div
        className="classroom-actions"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
      >
        <Button onClick={() => { setShowCreateForm(true); setShowJoinForm(false); }} className="action-btn create-btn">
          ➕ Create Classroom
        </Button>
        <Button onClick={() => { setShowJoinForm(true); setShowCreateForm(false); }} variant="secondary" className="action-btn join-btn">
          🔗 Join with Code
        </Button>
      </motion.div>

      <AnimatePresence>
        {showCreateForm && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="form-container"
          >
            <Card title="➕ Create New Classroom" className="form-card">
              <form onSubmit={handleCreateClassroom}>
                <div className="form-group">
                  <label>Classroom Name *</label>
                  <input
                    type="text"
                    value={createForm.name}
                    onChange={(e) => setCreateForm({ ...createForm, name: e.target.value })}
                    placeholder="e.g., CS101 Study Group"
                    required
                  />
                </div>
                <div className="form-group">
                  <label>Subject</label>
                  <input
                    type="text"
                    value={createForm.subject}
                    onChange={(e) => setCreateForm({ ...createForm, subject: e.target.value })}
                    placeholder="e.g., Computer Science"
                  />
                </div>
                <div className="form-group">
                  <label>Description</label>
                  <textarea
                    value={createForm.description}
                    onChange={(e) => setCreateForm({ ...createForm, description: e.target.value })}
                    placeholder="What will this classroom be used for?"
                    rows={3}
                  />
                </div>
                <div className="form-actions">
                  <Button type="submit" disabled={creating}>
                    {creating ? 'Creating...' : '✓ Create Classroom'}
                  </Button>
                  <Button onClick={() => setShowCreateForm(false)} variant="secondary">
                    Cancel
                  </Button>
                </div>
              </form>
            </Card>
          </motion.div>
        )}

        {showJoinForm && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="form-container"
          >
            <Card title="🔗 Join Classroom" className="form-card">
              <form onSubmit={handleJoinClassroom}>
                <div className="form-group">
                  <label>Invite Code</label>
                  <input
                    type="text"
                    value={joinCode}
                    onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                    placeholder="Enter 8-character code"
                    maxLength={8}
                    className="invite-code-input"
                    required
                  />
                  <small className="form-hint">Ask your classmate or teacher for the invite code</small>
                </div>
                <div className="form-actions">
                  <Button type="submit" disabled={joining}>
                    {joining ? 'Joining...' : '🚀 Join Classroom'}
                  </Button>
                  <Button onClick={() => setShowJoinForm(false)} variant="secondary">
                    Cancel
                  </Button>
                </div>
              </form>
            </Card>
          </motion.div>
        )}
      </AnimatePresence>

      <motion.div
        className="classrooms-section"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
      >
        <h2>📚 Your Classrooms ({classrooms.length})</h2>

        {classrooms.length === 0 ? (
          <div className="empty-classrooms">
            <div className="empty-icon">🏫</div>
            <h3>No classrooms yet</h3>
            <p>Create a new classroom or join an existing one with an invite code!</p>
          </div>
        ) : (
          <div className="classrooms-grid">
            {classrooms.map((classroom, index) => (
              <motion.div
                key={classroom.id}
                className="classroom-card"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
                whileHover={{ scale: 1.02 }}
              >
                <div className="classroom-card-header">
                  <h3>{classroom.name}</h3>
                  <span className="member-badge">👥 {classroom.members?.length || 1}</span>
                </div>

                {classroom.subject && (
                  <span className="subject-tag">📖 {classroom.subject}</span>
                )}

                {classroom.description && (
                  <p className="classroom-description">{classroom.description}</p>
                )}

                {classroom.inviteCode && (
                  <div className="invite-code-section">
                    <label>Invite Code:</label>
                    <div className="code-display">
                      <code>{classroom.inviteCode}</code>
                      <button
                        onClick={() => copyInviteCode(classroom.inviteCode!)}
                        className="copy-btn"
                        title="Copy invite code"
                      >
                        {copiedCode === classroom.inviteCode ? '✓' : '📋'}
                      </button>
                    </div>
                  </div>
                )}

                <div className="classroom-footer">
                  <small>
                    Created {new Date(classroom.createdAt!).toLocaleDateString()}
                  </small>
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </motion.div>
    </div>
  );
};

export default ClassroomPage;
