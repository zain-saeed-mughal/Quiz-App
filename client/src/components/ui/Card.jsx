import React from 'react';

const Card = ({ children, className = '', glow = false, padding = true }) => (
  <div className={`glass-panel ${glow ? 'glow-border' : ''} ${padding ? 'p-4 sm:p-6' : ''} ${className}`}>
    {children}
  </div>
);

export default Card;
