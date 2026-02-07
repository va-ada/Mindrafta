import React, { useState, useEffect } from 'react';
import { apiFetchConceptMaps } from '../api/api';
import { ConceptMap } from '../types/common';
import Card from '../components/common/Card';
import LoadingSpinner from '../components/common/LoadingSpinner';

const ConceptMapsPage: React.FC = () => {
  const [conceptMaps, setConceptMaps] = useState<ConceptMap[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchConceptMaps();
  }, []);

  const fetchConceptMaps = async () => {
    try {
      const response = await apiFetchConceptMaps();
      const data = response.data.success ? response.data.data : response.data;
      setConceptMaps(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error('Error fetching concept maps:', error);
      setConceptMaps([]);
    } finally {
      setLoading(false);
    }
  };

  if (loading) return <LoadingSpinner />;

  return (
    <div className="concept-maps-container">
      <h1>Concept Maps</h1>
      
      {conceptMaps.length === 0 ? (
        <Card title="No Concept Maps Yet">
          <p>Generate concept maps from your notes to visualize relationships between concepts.</p>
        </Card>
      ) : (
        <div className="concept-maps-grid">
          {conceptMaps.map((map) => (
            <Card key={map.id} title={map.title}>
              <p><strong>Subject:</strong> {map.subject || 'General'}</p>
              {map.createdAt && (
                <p><strong>Created:</strong> {new Date(map.createdAt).toLocaleDateString()}</p>
              )}
              <div className="concept-map-preview">
                <pre>{JSON.stringify(map.data || map.mapData, null, 2).substring(0, 200)}...</pre>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
};

export default ConceptMapsPage;