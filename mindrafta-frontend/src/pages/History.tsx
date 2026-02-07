import React, { useEffect, useState } from 'react';
import { apiFetchHistory } from '../api/api';
import Card from '../components/common/Card';
import './History.css';

interface HistoryItem {
  userId: string;
  action: string;
  timestamp: string;
}

const History: React.FC = () => {
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const response = await apiFetchHistory();
        // Handle both success response formats
        if (response.data.success) {
          setHistory(response.data.data || []);
        } else if (Array.isArray(response.data)) {
          setHistory(response.data);
        } else {
          setHistory([]);
        }
      } catch (err: any) {
        setError(err.response?.data?.msg || 'Failed to fetch history.');
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  if (loading) return <div className="loading-spinner"></div>;

  return (
    <div className="history-container">
      <h1>Activity History</h1>
      {error && <p className="error-message">{error}</p>}
      {history.length > 0 ? (
        <ul className="history-timeline">
          {history.map((item, index) => (
            <li key={index}>
              <span className="action">{item.action}</span>
              <span className="timestamp">{new Date(item.timestamp).toLocaleString()}</span>
            </li>
          ))}
        </ul>
      ) : (
        <Card title="No Activity Yet">
          <p>Start uploading documents or recording audio to see your activity history!</p>
        </Card>
      )}
    </div>
  );
};

export default History;