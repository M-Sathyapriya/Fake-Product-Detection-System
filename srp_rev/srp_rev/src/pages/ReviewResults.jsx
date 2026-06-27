import React, { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import './ReviewResult.css';
import productImg from '../assets/mivi.png';

const ReviewResult = () => {
  const { state } = useLocation();
  const url = state?.url || 'Unknown';
  const [analysisData, setAnalysisData] = useState(null);

  useEffect(() => {
    // Get analysis data from navigation state or localStorage
    const data = state?.analysisData || JSON.parse(localStorage.getItem('analysisData') || 'null');
    setAnalysisData(data);
    
    // Clear localStorage after reading
    if (data) {
      localStorage.removeItem('analysisData');
    }
  }, [state]);

  return (
    <div className="review-container">
      <h2 className="review-title">Review Summary</h2>
      
      {/* NEW: ML Analysis Results Section */}
      {analysisData && analysisData.success && (
        <div className="ml-analysis-section">
          
          
          <div className="analysis-summary">
            <div className="summary-card">
              <h4>Total Analyzed</h4>
              <p className="summary-value">{analysisData.summary.total}</p>
            </div>
            <div className="summary-card genuine">
              <h4>Genuine Reviews</h4>
              <p className="summary-value">{analysisData.summary.genuine}</p>
            </div>
            <div className="summary-card fake">
              <h4>Fake Reviews</h4>
              <p className="summary-value">{analysisData.summary.fake}</p>
            </div>
            <div className="summary-card percentage">
              <h4>Fake Percentage</h4>
              <p className="summary-value">{analysisData.summary.fakePercentage}%</p>
            </div>
          </div>

          <div className="review-list">
            <h4>Individual Review Analysis:</h4>
            {analysisData.reviews.slice(0, 5).map((review) => (
              <div 
                key={review.id} 
                className={`review-item ${review.isFake ? 'fake' : 'genuine'}`}
              >
                <div className="review-header">
                  <span className={`badge ${review.isFake ? 'badge-fake' : 'badge-genuine'}`}>
                    {review.prediction}
                  </span>
                  <span className="confidence">
                    Confidence: {review.confidence.toFixed(1)}%
                  </span>
                </div>
                <p className="review-text">{review.text.substring(0, 150)}...</p>
              </div>
            ))}
            {analysisData.reviews.length > 5 && (
              <p className="more-reviews">
                + {analysisData.reviews.length - 5} more reviews analyzed
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default ReviewResult;