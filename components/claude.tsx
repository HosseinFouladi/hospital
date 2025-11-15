'use client';

import { useState } from 'react';
import dynamic from 'next/dynamic';
import XmindViewer from './test';

// Dynamically import to avoid SSR issues
const XMindCustomViewer = dynamic(() => import('@/components/XmindViewer'), {
  ssr: false,
  loading: () => <div>Loading viewer...</div>,
});

export default function XMindViewerPage() {
  const [file, setFile] = useState<File | null>(null);
  const [showViewer, setShowViewer] = useState(false);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (selectedFile && selectedFile.name.endsWith('.xmind')) {
      setFile(selectedFile);
      setShowViewer(false); // Reset viewer when new file is selected
    } else {
      alert('Please select a valid .xmind file');
    }
  };

  const handleViewClick = () => {
    if (file) {
      setShowViewer(true);
    } else {
      alert('Please select a file first');
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="container mx-auto px-4 ">
        <h1 className="text-4xl font-bold mb-8 text-gray-800">XMind File Viewer</h1>
        
        <div className="bg-white rounded-lg shadow p-6 mb-8">
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Select XMind File (.xmind)
          </label>
          <input
            type="file"
            accept=".xmind"
            onChange={handleFileSelect}
            className="block w-full text-sm text-gray-500 border border-gray-300 rounded-lg p-3 mb-4
                       file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0
                       file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700
                       hover:file:bg-blue-100 cursor-pointer"
          />
          
          {file && (
            <div className="mb-4 text-sm text-gray-600">
              Selected: <span className="font-semibold">{file.name}</span>
            </div>
          )}
          
          <button
            onClick={handleViewClick}
            disabled={!file}
            className="px-6 py-3 bg-blue-600 text-white rounded-lg font-medium
                       hover:bg-blue-700 transition-colors
                       disabled:bg-gray-300 disabled:cursor-not-allowed"
          >
            View Mind Map
          </button>
        </div>

<XMindCustomViewer filePath={'/statics/Central-Topic.xmind'}/>
        {showViewer && file && (
          <div className="animate-fadeIn">
            <XMindCustomViewer file={file} />
          </div>
        )}
      </div>
    </div>
  );
}