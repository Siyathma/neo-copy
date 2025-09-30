"use client";

import React from "react";

interface YouTubeVideoProps {
  videoUrl: string;
  title?: string;
  className?: string;
}

export default function YouTubeVideo({
  videoUrl,
  title,
  className = "",
}: YouTubeVideoProps) {
  // Extract YouTube video ID from various YouTube URL formats
  const getYouTubeVideoId = (url: string): string | null => {
    const patterns = [
      /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([^&\n?#]+)/,
      /youtube\.com\/v\/([^&\n?#]+)/,
      /youtube\.com\/watch\?.*v=([^&\n?#]+)/,
    ];

    for (const pattern of patterns) {
      const match = url.match(pattern);
      if (match) {
        return match[1];
      }
    }
    return null;
  };

  const videoId = getYouTubeVideoId(videoUrl);

  if (!videoId) {
    return (
      <div
        className={`w-full max-w-4xl h-full max-h-[50vh] bg-red-50 rounded-3xl border-2 border-dashed border-red-200 flex items-center justify-center ${className}`}
      >
        <div className="text-center text-red-600">
          <p className="text-lg font-semibold">Invalid YouTube URL</p>
          <p className="text-sm mt-2">
            Please provide a valid YouTube video URL
          </p>
          <p className="text-xs mt-2 opacity-75">URL: {videoUrl}</p>
        </div>
      </div>
    );
  }

  const embedUrl = `https://www.youtube.com/embed/${videoId}`;

  return (
    <div
      className={`w-full max-w-4xl h-full max-h-[50vh] bg-gray-50 rounded-3xl border-2 border-dashed border-gray-200 overflow-hidden ${className}`}
    >
      <iframe
        src={embedUrl}
        title={title || "YouTube Video"}
        className="w-full h-full"
        frameBorder="0"
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
        allowFullScreen
      />
    </div>
  );
}
