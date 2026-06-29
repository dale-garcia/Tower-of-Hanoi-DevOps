import React from "react";
import ThumbnailTower from "./ThumbnailTower";

export default function Splash({ onDismiss }) {
  return (
    <div className="splash" onClick={onDismiss}>
      <div className="splash-title-wrap">
        <div className="splash-title">Tower of Hanoi</div>
      </div>
      <div className="splash-subtitle">a game recreation by Dale G.</div>
      <ThumbnailTower />
      <div className="splash-prompt">[ PRESS ANY KEY OR CLICK TO BEGIN ]</div>
    </div>
  );
}
