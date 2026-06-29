import React from "react";

// Simple 2-disk CSS-keyframe animation only.
// React component wrapper keeps the import consistent with Splash.js.
export default function ThumbnailTower() {
  return (
    <div className="thumbnail-tower" aria-hidden="true">
      <div className="thumb-peg p1" />
      <div className="thumb-peg p2" />
      <div className="thumb-peg p3" />
      <div className="thumb-disk big" />
      <div className="thumb-disk small" />
      <div className="thumb-base" />
    </div>
  );
}
