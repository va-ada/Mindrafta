import React, { useState, useEffect } from 'react';
import { apiFetchFriends, apiShareNote } from '../api/api';
import { Friend } from '../types/common';
import Button from './common/Button';
import toast from 'react-hot-toast';
import { motion, AnimatePresence } from 'framer-motion';
import './ShareModal.css';

interface ShareModalProps {
    noteId: string;
    noteTitle: string;
    isOpen: boolean;
    onClose: () => void;
}

const ShareModal: React.FC<ShareModalProps> = ({ noteId, noteTitle, isOpen, onClose }) => {
    const [friends, setFriends] = useState<Friend[]>([]);
    const [selectedFriends, setSelectedFriends] = useState<string[]>([]);
    const [loading, setLoading] = useState(true);
    const [sharing, setSharing] = useState(false);

    useEffect(() => {
        if (isOpen) {
            fetchFriends();
            setSelectedFriends([]);
        }
    }, [isOpen]);

    const fetchFriends = async () => {
        setLoading(true);
        try {
            const response = await apiFetchFriends();
            const data = response.data.success ? response.data.data : response.data;
            setFriends(Array.isArray(data) ? data : []);
        } catch (error) {
            console.error('Error fetching friends:', error);
            setFriends([]);
        } finally {
            setLoading(false);
        }
    };

    const toggleFriend = (friendId: string) => {
        setSelectedFriends(prev =>
            prev.includes(friendId)
                ? prev.filter(id => id !== friendId)
                : [...prev, friendId]
        );
    };

    const handleShare = async () => {
        if (selectedFriends.length === 0) {
            toast.error('Please select at least one friend to share with');
            return;
        }

        setSharing(true);
        try {
            await apiShareNote(noteId, selectedFriends, 'friends');
            toast.success(`Note shared with ${selectedFriends.length} friend(s)! 🎉`);
            onClose();
        } catch (error: any) {
            toast.error(error.response?.data?.msg || 'Failed to share note');
        } finally {
            setSharing(false);
        }
    };

    if (!isOpen) return null;

    return (
        <AnimatePresence>
            <motion.div
                className="share-modal-overlay"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={onClose}
            >
                <motion.div
                    className="share-modal"
                    initial={{ opacity: 0, scale: 0.9, y: 20 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.9, y: 20 }}
                    onClick={e => e.stopPropagation()}
                >
                    <div className="share-modal-header">
                        <h2>📤 Share Note</h2>
                        <button className="close-btn" onClick={onClose}>×</button>
                    </div>

                    <div className="share-modal-body">
                        <p className="share-note-title">
                            Sharing: <strong>{noteTitle}</strong>
                        </p>

                        <h3>Select Friends to Share With:</h3>

                        {loading ? (
                            <div className="share-loading">Loading friends...</div>
                        ) : friends.length === 0 ? (
                            <div className="no-friends">
                                <p>You don't have any friends yet.</p>
                                <p>Add friends first to share notes!</p>
                            </div>
                        ) : (
                            <div className="friends-checkbox-list">
                                {friends.map(friend => (
                                    <label
                                        key={friend.id}
                                        className={`friend-checkbox ${selectedFriends.includes(friend.id) ? 'selected' : ''}`}
                                    >
                                        <input
                                            type="checkbox"
                                            checked={selectedFriends.includes(friend.id)}
                                            onChange={() => toggleFriend(friend.id)}
                                        />
                                        <div className="friend-avatar">
                                            {friend.name.charAt(0).toUpperCase()}
                                        </div>
                                        <div className="friend-info">
                                            <span className="friend-name">{friend.name}</span>
                                            <span className="friend-email">{friend.email}</span>
                                        </div>
                                        {selectedFriends.includes(friend.id) && (
                                            <span className="check-icon">✓</span>
                                        )}
                                    </label>
                                ))}
                            </div>
                        )}
                    </div>

                    <div className="share-modal-footer">
                        <Button variant="secondary" onClick={onClose}>
                            Cancel
                        </Button>
                        <Button
                            onClick={handleShare}
                            disabled={sharing || selectedFriends.length === 0}
                        >
                            {sharing ? 'Sharing...' : `Share with ${selectedFriends.length > 0 ? selectedFriends.length : ''} Friend${selectedFriends.length !== 1 ? 's' : ''}`}
                        </Button>
                    </div>
                </motion.div>
            </motion.div>
        </AnimatePresence>
    );
};

export default ShareModal;
