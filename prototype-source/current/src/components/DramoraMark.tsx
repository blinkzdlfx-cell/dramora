import React from 'react';

interface DramoraMarkProps {
  className?: string;
  size?: number;
}

export const DramoraMark: React.FC<DramoraMarkProps> = ({
  className = '',
  size = 20,
}) => {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <rect
        x="2.5"
        y="4.5"
        width="19"
        height="15"
        rx="3"
        stroke="currentColor"
        strokeWidth="1.5"
      />
      <path d="M8.5 9L13.5 12L8.5 15V9Z" fill="#A8C7FA" />
      <path
        d="M16 9V15"
        stroke="#A8C7FA"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  );
};
