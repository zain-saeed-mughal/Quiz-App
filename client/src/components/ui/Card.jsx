import React from 'react';

const Card = ({ children, className = '', glow = false, padding = true, interactive = false }) => (
  <div
    className={`glass-panel ${glow ? 'glow-border' : ''} ${interactive ? 'glass-panel-interactive' : ''} ${
      padding ? 'p-4 sm:p-6' : ''
    } ${className}`}
  >
    {children}
  </div>
);

export default Card;
