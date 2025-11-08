"use client";

import React, { useState, useRef } from "react";
import JSZip from "jszip";
import dynamic from "next/dynamic";

// React D3 Tree only runs on client, so load it dynamically (no SSR)
const Tree = dynamic(() => import("react-d3-tree").then((mod) => mod.Tree), {
  ssr: false,
});

export default function XmindViewer() {
  const [data, setData] = useState<any | null>(null);
  const treeContainer = useRef<HTMLDivElement>(null);

  const handleLoadXmind = async () => {
    const response = await fetch("/statics/Central-Topic.xmind");
    const blob = await response.blob();
    const zip = await JSZip.loadAsync(blob);

    const contentFile = zip.file("content.json");
    if (!contentFile) {
      alert("No content.json found inside XMind file!");
      return;
    }

    const contentText = await contentFile.async("string");
    const contentData = JSON.parse(contentText)[0];
    const rootTopic = contentData.rootTopic;

    const convert = (topic: any) => ({
      name: topic.title,
      children:
        topic.children?.attached?.map((child: any) => convert(child)) || [],
    });

    const treeData = convert(rootTopic);
    setData(treeData);
  };

  return (
    <div style={{ width: "100%", height: "90vh" }}>
      <button
        onClick={handleLoadXmind}
        style={{
          padding: "10px 16px",
          background: "#1976d2",
          color: "white",
          border: "none",
          borderRadius: "6px",
          marginBottom: "10px",
          cursor: "pointer",
        }}
      >
        Open XMind File
      </button>

      <div
        ref={treeContainer}
        style={{
          width: "100%",
          height: "85vh",
          border: "1px solid #ccc",
        }}
      >
        {data && (
          <Tree
            data={data}
            translate={{ x: 300, y: 300 }}
            orientation="vertical"
            zoomable
            collapsible
            
          />
        )}
      </div>
    </div>
  );
}
