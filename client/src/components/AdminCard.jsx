import React from 'react';
import StatCard from './ui/StatCard';

/** @deprecated Prefer StatCard — kept for compatibility */
const AdminCard = ({ title, value, description, accent }) => {
  const tone = accent?.includes('emerald')
    ? 'emerald'
    : accent?.includes('amber')
      ? 'amber'
      : accent?.includes('rose')
        ? 'rose'
        : accent?.includes('cyan')
          ? 'cyan'
          : 'slate';
  return <StatCard title={title} value={value} description={description} tone={tone} />;
};

export default AdminCard;
