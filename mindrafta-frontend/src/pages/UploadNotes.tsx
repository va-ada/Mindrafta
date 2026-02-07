/*
-- This file contains the updated UploadNotes component.
-- It now includes subject and description fields, and uses FormData for file uploads.
*/
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { apiUploadFile } from '../api/api';
import Button from '../components/common/Button';
import Card from '../components/common/Card';
import LoadingSpinner from '../components/common/LoadingSpinner';
import toast from 'react-hot-toast';
import './UploadNotes.css';

const UploadNotes: React.FC = () => {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [subject, setSubject] = useState('');
  const [description, setDescription] = useState('');
  const [uploading, setUploading] = useState(false);
  const navigate = useNavigate();

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setSelectedFile(e.target.files[0]);
    }
  };

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!selectedFile) {
      toast.error('Please select a file to upload');
      return;
    }

    setUploading(true);

    try {
      const formData = new FormData();
      formData.append('file', selectedFile);
      formData.append('subject', subject || 'General');
      formData.append('description', description);

      await apiUploadFile(formData);
      
      toast.success('File uploaded successfully!');
      navigate('/my-notes');
    } catch (error: any) {
      toast.error(error.response?.data?.msg || 'Upload failed');
    } finally {
      setUploading(false);
    }
  };

  if (uploading) {
    return <LoadingSpinner text="Uploading and processing your file..." />;
  }

  return (
    <div className="upload-container">
      <Card title="Upload Document">
        <form onSubmit={handleUpload} className="upload-form">
          <div className="form-group">
            <label htmlFor="file">Select File</label>
            <input
              type="file"
              id="file"
              onChange={handleFileSelect}
              accept=".pdf,.doc,.docx,.txt,.pptx,.xlsx"
              required
            />
            <small>Supported formats: PDF, DOC, DOCX, TXT, PPTX, XLSX</small>
          </div>

          <div className="form-group">
            <label htmlFor="subject">Subject</label>
            <input
              type="text"
              id="subject"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="e.g., Mathematics, Biology"
            />
          </div>

          <div className="form-group">
            <label htmlFor="description">Description (Optional)</label>
            <textarea
              id="description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Brief description of the content..."
              rows={3}
            />
          </div>

          <Button type="submit" disabled={!selectedFile} size="large">
            Upload & Process
          </Button>
        </form>
      </Card>
    </div>
  );
};

export default UploadNotes;