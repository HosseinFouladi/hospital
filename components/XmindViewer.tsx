'use client';

import { useState, useEffect, useRef, JSX } from 'react';
import JSZip from 'jszip';

interface MindNode {
  id: string;
  title: string;
  children?: MindNode[];
  structureClass?: string;
}

interface XMindRawNode {
  id: string;
  title?: string;
  structureClass?: string;
  children?: {
    attached?: XMindRawNode[];
  };
}

interface XMindCustomViewerProps {
  file?: File;
  filePath?: string;
}

export default function XMindCustomViewer({ file, filePath }: XMindCustomViewerProps) {
  const [mindMapData, setMindMapData] = useState<MindNode | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [expandedNodes, setExpandedNodes] = useState<Set<string>>(new Set());
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const nodeRefs = useRef<Map<string, HTMLDivElement>>(new Map());

  useEffect(() => {
    if (file) {
      parseXMindFile(file);
    } else if (filePath) {
      loadFileFromPath(filePath);
    }
  }, [file, filePath]);

  const loadFileFromPath = async (path: string): Promise<void> => {
    setLoading(true);
    setError(null);

    try {
      const response = await fetch(path);
      if (!response.ok) {
        throw new Error(`Failed to load file: ${response.statusText}`);
      }
      const blob = await response.blob();
      const fileFromPath = new File([blob], path.split('/').pop() || 'xmind.xmind', {
        type: 'application/xmind'
      });
      await parseXMindFile(fileFromPath);
    } catch (err) {
      setError(`Error loading file from path: ${err instanceof Error ? err.message : 'Unknown error'}`);
      setLoading(false);
    }
  };

  const parseXMindFile = async (file: File): Promise<void> => {
    setLoading(true);
    setError(null);

    if (!JSZip) {
      setError('JSZip library is missing. Cannot parse XMind file. Please ensure it is loaded in the host environment.');
      setLoading(false);
      return;
    }

    try {
      const arrayBuffer = await file.arrayBuffer();
      const zip = await JSZip.loadAsync(arrayBuffer);
      
      const contentFile = zip.file('content.json');
      
      if (contentFile) {
        const content = await contentFile.async('string');
        const data = JSON.parse(content);
        
        if (data && data[0] && data[0].rootTopic) {
          const rootNode = extractNode(data[0].rootTopic);
          setMindMapData(rootNode);
          setExpandedNodes(new Set([rootNode.id]));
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

  const extractNode = (node: XMindRawNode): MindNode => {
    return {
      id: node.id,
      title: node.title || 'Untitled',
      structureClass: node.structureClass,
      children: node.children?.attached?.map(extractNode) || []
    };
  };

  const scrollToFitNode = (nodeId: string): void => {
    setTimeout(() => {
      const container = scrollContainerRef.current;
      
      if (!container) return;

      // Wait for DOM to fully render the expanded children
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          const containerRect = container.getBoundingClientRect();
          
          // Find all elements that are currently visible in the DOM
          const allNodes = container.querySelectorAll('[data-node-id]');
          let leftmostX = Infinity;
          
          // Find the leftmost point of all visible nodes
          allNodes.forEach((node) => {
            const rect = node.getBoundingClientRect();
            if (rect.left < leftmostX) {
              leftmostX = rect.left;
            }
          });
          
          // Check if the leftmost content is outside the visible area
          const padding = 50;
          const isOutsideLeft = leftmostX < containerRect.left + padding;
          
          if (isOutsideLeft && leftmostX !== Infinity) {
            // Calculate how much we need to scroll
            const targetScroll = container.scrollLeft - (containerRect.left + padding - leftmostX);
            const currentScroll = container.scrollLeft;
            const distance = targetScroll - currentScroll;
            const duration = 800;
            let startTime: number | null = null;

            const animation = (currentTime: number): void => {
              if (startTime === null) startTime = currentTime;
              const timeElapsed = currentTime - startTime;
              const progress = Math.min(timeElapsed / duration, 1);
              
              // Easing function
              const easeProgress = progress < 0.5
                ? 4 * progress * progress * progress
                : 1 - Math.pow(-2 * progress + 2, 3) / 2;
              
              container.scrollLeft = currentScroll + distance * easeProgress;
              
              if (progress < 1) {
                requestAnimationFrame(animation);
              }
            };
            
            requestAnimationFrame(animation);
          }
        });
      });
    }, 50);
  };

  const toggleNode = (nodeId: string): void => {
    const wasExpanded = expandedNodes.has(nodeId);
    
    setExpandedNodes((prev) => {
      const newSet = new Set(prev);
      if (newSet.has(nodeId)) {
        newSet.delete(nodeId);
      } else {
        newSet.add(nodeId);
      }
      return newSet;
    });

    // Scroll to fit the expanded node if it was just expanded
    if (!wasExpanded) {
      scrollToFitNode(nodeId);
    }
  };

  // const expandAll = (): void => {
  //   const allIds = new Set<string>();
  //   const collectIds = (node: MindNode): void => {
  //     allIds.add(node.id);
  //     node.children?.forEach(collectIds);
  //   };
  //   if (mindMapData) collectIds(mindMapData);
  //   setExpandedNodes(allIds);
  // };

  // const collapseAll = (): void => {
  //   if (mindMapData) {
  //     setExpandedNodes(new Set([mindMapData.id]));
  //   }
  // };

  const getNodeColor = (level: number): string => {
    if (level === 0) return 'from-blue-500 to-blue-600';
    const colors: string[] = [
      'from-purple-400 to-purple-500',
      'from-green-400 to-green-500',
      'from-orange-400 to-orange-500',
      'from-pink-400 to-pink-500',
      'from-cyan-400 to-cyan-500',
      'from-yellow-400 to-yellow-500',
      'from-red-400 to-red-500',
      'from-indigo-400 to-indigo-500',
    ];
    return colors[(level - 1) % colors.length];
  };

  const renderNode = (node: MindNode, level: number = 0): JSX.Element => {
    const hasChildren = node.children && node.children.length > 0;
    const isExpanded = expandedNodes.has(node.id);
    const isRoot = level === 0;

    return (
      <div key={node.id} className="flex items-center">
        {hasChildren && isExpanded && (
          <div className="flex items-center flex-row-reverse"> 
            <div className="w-12 h-0.5 bg-gray-400"></div>
            
            <div className="relative flex flex-col">
              {node.children!.length > 1 && (
                <div 
                  className="absolute right-0 w-0.5 bg-gray-400"
                  style={{
                    top: '50%',
                    bottom: '50%',
                    height: `calc(100% - ${100 / node.children!.length}%)`,
                    transform: 'translateY(-50%)'
                  }}
                ></div>
              )}
              
              {node.children!.map((child) => (
                <div key={child.id} className="flex items-center py-3 flex-row-reverse"> 
                  <div className="w-12 h-0.5 bg-gray-400"></div>
                  {renderNode(child, level + 1)}
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="flex items-center ml-2"> 
          <div 
            ref={(el) => {
              if (el) nodeRefs.current.set(node.id, el);
            }}
            className="relative group"
            data-node-id={node.id}
          >
            <div 
              className={`
                px-6 py-3 rounded-xl cursor-pointer transition-all duration-200
                transform hover:scale-105 hover:shadow-xl
                bg-gradient-to-r ${getNodeColor(level)}
                text-white font-semibold shadow-lg whitespace-nowrap
                ${isRoot ? 'text-xl px-8 py-4' : 'text-sm'}
              `}
              onClick={() => hasChildren && toggleNode(node.id)}
            >
              {node.title}
              {hasChildren && (
                <span className="ml-2 text-xs opacity-75">
                  ({node.children!.length})
                </span>
              )}
            </div>

            {hasChildren && (
              <button
                onClick={() => toggleNode(node.id)}
                className="absolute -left-3 top-1/2 -translate-y-1/2 z-10 
                           w-6 h-6 rounded-full bg-white border-2 border-gray-300 
                           hover:border-gray-400 shadow-md
                           flex items-center justify-center transition-all"
              >
                <span className={`transform transition-transform duration-200 text-xs text-gray-600 
                                 ${isExpanded ? 'rotate-180' : ''}`}>
                  ◀
                </span>
              </button>
            )}
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="p-6 bg-white rounded-lg shadow-xl">
      {/* <div className="flex justify-between items-center mb-6">
        <h2 className="text-3xl font-bold text-gray-800">Mind Map Viewer (Right-to-Left)</h2>
        
        {mindMapData && (
          <div className="flex gap-2">
            <button
              onClick={expandAll}
              className="px-4 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600 transition-colors text-sm font-medium"
            >
              Expand All
            </button>
            <button
              onClick={collapseAll}
              className="px-4 py-2 bg-gray-500 text-white rounded-lg hover:bg-gray-600 transition-colors text-sm font-medium"
            >
              Collapse All
            </button>
          </div>
        )}
      </div> */}
      
      {loading && (
        <div className="flex items-center gap-3 text-blue-600 justify-center py-12">
          <div className="animate-spin h-8 w-8 border-4 border-blue-600 border-t-transparent rounded-full"></div>
          <span className="text-lg font-medium">Loading XMind file...</span>
        </div>
      )}

      {error && (
        <div className="text-red-600 p-4 bg-red-50 rounded-lg border-2 border-red-200">
          <strong>Error:</strong> {error}
        </div>
      )}

      {mindMapData && !loading && (
        <div 
          ref={scrollContainerRef}
          className="overflow-x-auto overflow-y-auto bg-gradient-to-br from-gray-50 to-blue-50 rounded-lg p-12"
          style={{ maxHeight: '80vh' }}
        >
          <div className="flex items-center justify-end min-w-max"> 
            {renderNode(mindMapData)}
          </div>
        </div>
      )}
    </div>
  );
}