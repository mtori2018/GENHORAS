import React from 'react';

const LoadingSkeleton = ({ type = 'chart', height = 'h-64', count = 1 }) => {
  const renderChartSkeleton = () => (
    <div className={`${height} bg-gray-50 rounded-lg p-6 animate-pulse`}>
      {/* Header skeleton */}
      <div className="flex items-center gap-3 mb-4">
        <div className="w-6 h-6 bg-gray-300 rounded"></div>
        <div className="w-48 h-6 bg-gray-300 rounded"></div>
      </div>
      
      {/* Chart area skeleton */}
      <div className="flex items-end justify-between h-40 gap-2">
        {[...Array(8)].map((_, i) => (
          <div
            key={i}
            className="bg-gray-300 rounded-t"
            style={{
              height: `${Math.random() * 80 + 20}%`,
              width: '10%'
            }}
          ></div>
        ))}
      </div>
      
      {/* Legend skeleton */}
      <div className="flex gap-4 mt-4">
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 bg-gray-300 rounded"></div>
          <div className="w-16 h-4 bg-gray-300 rounded"></div>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 bg-gray-300 rounded"></div>
          <div className="w-20 h-4 bg-gray-300 rounded"></div>
        </div>
      </div>
    </div>
  );

  const renderTableSkeleton = () => (
    <div className="bg-white rounded-lg shadow-sm border overflow-hidden">
      {/* Header */}
      <div className="bg-gray-50 px-6 py-4 border-b">
        <div className="flex gap-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="w-24 h-4 bg-gray-300 rounded animate-pulse"></div>
          ))}
        </div>
      </div>
      
      {/* Rows */}
      {[...Array(5)].map((_, rowIndex) => (
        <div key={rowIndex} className="px-6 py-4 border-b border-gray-100">
          <div className="flex gap-4">
            {[...Array(4)].map((_, colIndex) => (
              <div
                key={colIndex}
                className={`bg-gray-200 rounded animate-pulse ${
                  colIndex === 0 ? 'w-32 h-4' : 'w-20 h-4'
                }`}
                style={{
                  animationDelay: `${(rowIndex * 4 + colIndex) * 100}ms`
                }}
              ></div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );

  const renderCardSkeleton = () => (
    <div className="bg-white rounded-lg shadow-sm border p-6 animate-pulse">
      <div className="flex items-center gap-3 mb-4">
        <div className="w-8 h-8 bg-gray-300 rounded"></div>
        <div className="w-32 h-6 bg-gray-300 rounded"></div>
      </div>
      <div className="space-y-3">
        <div className="w-full h-4 bg-gray-200 rounded"></div>
        <div className="w-3/4 h-4 bg-gray-200 rounded"></div>
        <div className="w-1/2 h-4 bg-gray-200 rounded"></div>
      </div>
    </div>
  );

  const renderPieChartSkeleton = () => (
    <div className={`${height} bg-gray-50 rounded-lg p-6 animate-pulse`}>
      {/* Header */}
      <div className="flex items-center gap-3 mb-6">
        <div className="w-6 h-6 bg-gray-300 rounded"></div>
        <div className="w-40 h-6 bg-gray-300 rounded"></div>
      </div>
      
      {/* Pie chart circle */}
      <div className="flex items-center justify-center h-48">
        <div className="w-32 h-32 bg-gray-300 rounded-full relative">
          <div className="absolute inset-2 bg-gray-50 rounded-full"></div>
        </div>
      </div>
      
      {/* Legend */}
      <div className="flex justify-center gap-6 mt-4">
        {[...Array(3)].map((_, i) => (
          <div key={i} className="flex items-center gap-2">
            <div className="w-3 h-3 bg-gray-300 rounded"></div>
            <div className="w-16 h-4 bg-gray-300 rounded"></div>
          </div>
        ))}
      </div>
    </div>
  );

  const renderSkeletonByType = () => {
    switch (type) {
      case 'chart':
        return renderChartSkeleton();
      case 'table':
        return renderTableSkeleton();
      case 'card':
        return renderCardSkeleton();
      case 'pie':
        return renderPieChartSkeleton();
      default:
        return renderChartSkeleton();
    }
  };

  if (count === 1) {
    return renderSkeletonByType();
  }

  return (
    <div className="space-y-6">
      {[...Array(count)].map((_, index) => (
        <div key={index} style={{ animationDelay: `${index * 200}ms` }}>
          {renderSkeletonByType()}
        </div>
      ))}
    </div>
  );
};

export default LoadingSkeleton;
