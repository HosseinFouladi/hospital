'use client';

import { useState, useEffect } from 'react';
import JSZip from 'jszip';

interface MindNode {
  id: string;
  title: string;
  children?: MindNode[];
}

interface XMindCustomViewerProps {
  file: File;
}

export default function XMindCustomViewer({ file }: XMindCustomViewerProps) {
  const [mindMapData, setMindMapData] = useState<MindNode | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (file) {
      parseXMindFile(file);
    }
  }, [file]);

  const parseXMindFile = async (file: File) => {
    setLoading(true);
    setError(null);

    try {
      const arrayBuffer = await file.arrayBuffer();
      const zip = await JSZip.loadAsync(arrayBuffer);
      
      // Try to load content.json (XMind 8+)
      let contentFile = zip.file('content.json');
      
      if (contentFile) {
        const content = await contentFile.async('string');
        const data = JSON.parse(content);
        
        // Extract the root topic
        if (data && data[0] && data[0].rootTopic) {
          setMindMapData(extractNode(data[0].rootTopic));
        } else {
          setError('Invalid XMind file structure');
        }
      } else {
        setError('This XMind file format is not supported. Please use XMind 8 or newer.');
      }
    } catch (err) {
      setError(`Error parsing file: ${err instanceof Error ? err.message : 'Unknown error'}`);
    } finally {
      setLoading(false);
    }
  };

  const extractNode = (node: any): MindNode => {
    return {
      id: node.id,
      title: node.title || 'Untitled',
      children: node.children?.attached?.map(extractNode) || []
    };
  };

  const renderNode = (node: MindNode, level: number = 0): JSX.Element => {
    const marginLeft = level * 30;
    const hasChildren = node.children && node.children.length > 0;

    return (
      <div key={node.id} style={{ marginLeft: `${marginLeft}px` }} className="my-2">
        <div className="flex items-center gap-2">
          {hasChildren && (
            <span className="text-blue-600 font-bold">▸</span>
          )}
          <div className={`
            px-4 py-2 rounded-lg border-2 inline-block
            ${level === 0 ? 'bg-blue-100 border-blue-500 font-bold text-lg' : 
              level === 1 ? 'bg-green-100 border-green-500' :
              'bg-gray-100 border-gray-400'}
          `}>
            {node.title}
          </div>
        </div>
        {hasChildren && (
          <div className="mt-2">
            {node.children!.map(child => renderNode(child, level + 1))}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="p-6 bg-white rounded-lg shadow">
      <h2 className="text-2xl font-bold mb-4">Mind Map Viewer</h2>
      
      {loading && (
        <div className="flex items-center gap-2 text-blue-600">
          <div className="animate-spin h-5 w-5 border-2 border-blue-600 border-t-transparent rounded-full"></div>
          Loading XMind file...
        </div>
      )}

      {error && (
        <div className="text-red-600 p-4 bg-red-50 rounded border border-red-200">
          <strong>Error:</strong> {error}
        </div>
      )}

      {mindMapData && !loading && (
        <div className="mt-6 overflow-auto max-h-[600px] border border-gray-200 rounded p-4">
          {renderNode(mindMapData)}
        </div>
      )}
    </div>
  );
}
