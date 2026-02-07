import React, { useEffect, useState } from 'react';
import { apiFetchProfile } from '../api/api';
import { useAuth } from '../context/AuthContext';
import { User } from '../types/common';
import Card from '../components/common/Card';

const Profile: React.FC = () => {
  const { user } = useAuth();
  const [profile, setProfile] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchProfileData = async () => {
      if (user) {
        try {
          const response = await apiFetchProfile();
          // Handle both success response formats
          if (response.data.success) {
            setProfile(response.data.data);
          } else {
            // Fix: Cast response.data to User type
            setProfile(response.data as unknown as User);
          }
        } catch (err: any) {
          setError(err.response?.data?.msg || 'Failed to fetch profile.');
        } finally {
          setLoading(false);
        }
      } else {
        setLoading(false);
      }
    };
    fetchProfileData();
  }, [user]);

  if (loading) return <div className="loading-spinner"></div>;
  
  return (
    <div style={{ maxWidth: '600px', margin: '0 auto' }}>
      <h1>Profile</h1>
      {error && <p className="error-message">{error}</p>}
      {profile ? (
        <>
          <Card title="Your Information">
            <p><strong>Name:</strong> {profile.name}</p>
            <p><strong>Email:</strong> {profile.email}</p>
            <p><strong>Course:</strong> {profile.course || 'Not set'}</p>
          </Card>
          
          {profile.stats && (
            <Card title="Your Activity">
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', textAlign: 'center' }}>
                <div>
                  <h3 style={{ color: 'var(--primary-color)', margin: '0' }}>{profile.stats.totalNotes || profile.stats.notes || 0}</h3>
                  <p>Notes</p>
                </div>
                <div>
                  <h3 style={{ color: 'var(--primary-color)', margin: '0' }}>{profile.stats.recordings || 0}</h3>
                  <p>Recordings</p>
                </div>
              </div>
            </Card>
          )}
        </>
      ) : (
        <Card title="Profile">
          <p>Could not load profile information.</p>
        </Card>
      )}
    </div>
  );
};

export default Profile;