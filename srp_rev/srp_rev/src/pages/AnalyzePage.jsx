import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import './AnalyzePage.css';

import tick from '../assets/CheckMark.png';
import errorImage from '../assets/ErrorImg.png';

const supportedSites = [
  'Amazon',
  'BestBuy',
  'SnapDeal',
  'FlipKart',
  'AliExpress',
  'Walmart',
];

const isValidURL = (url) => {
  try {
    const parsed = new URL(url);
    return ['http:', 'https:'].includes(parsed.protocol);
  } catch {
    return false;
  }
};

const AnalyzePage = () => {
  const [url, setUrl] = useState('');
  const [showError, setShowError] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleAnalyze = async () => {
    // Validate URL
    if (!url.trim()) {
      setErrorMessage('Please enter a URL');
      setShowError(true);
      return;
    }

    if (!isValidURL(url.trim())) {
      setErrorMessage('Please enter a valid URL (must start with http:// or https://)');
      setShowError(true);
      return;
    }

    setShowError(false);
    setLoading(true);

    try {
      console.log('Sending request to:', 'http://localhost:3001/api/analyze');
      
      // Call Node.js backend
      const response = await fetch('http://localhost:3001/api/analyze', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ url: url.trim() }),
      });

      const data = await response.json();
      console.log('Response from backend:', data);

      if (response.ok && data.success) {
        // Store analysis data in localStorage for the ReviewResult page to use
        localStorage.setItem('analysisData', JSON.stringify(data));
        
        // Navigate to results page
        navigate('/review-result', { 
          state: { 
            url: url.trim(),
            analysisData: data
          } 
        });
      } else {
        // Handle API errors
        setErrorMessage(data.error || 'Failed to analyze the product');
        setShowError(true);
      }
    } catch (error) {
      console.error('Error analyzing product:', error);
      setErrorMessage('Failed to connect to the analysis service. Please make sure both servers are running.');
      setShowError(true);
    } finally {
      setLoading(false);
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !loading) {
      handleAnalyze();
    }
  };

  return (
    <div className="analyze-container">
      {showError ? (
        <div className="full-error-view">
          <img src={errorImage} alt="Error" className="error-img" />
          <h2 className="error-title">Oops!</h2>
          <p className="error-message">{errorMessage}</p>
          <button 
            className="analyze-button" 
            onClick={() => {
              setShowError(false);
              setErrorMessage('');
            }}
            style={{ marginTop: '20px' }}
          >
            Try Again
          </button>
        </div>
      ) : (
        <div className="analyze-content">
          <h1 className="analyze-title">Analyze a Product</h1>
          <p className="analyze-subtext">
            Enter the URL of a product from one of the supported websites below to begin analyzing its reviews.
            <br /><br />
            We'll extract and evaluate customer feedback using intelligent machine learning techniques.
          </p>

          <div className="input-group">
            <input
              type="text"
              className="analyze-input"
              placeholder="Enter Product URL (e.g., https://www.amazon.in/dp/B001GVISJM)"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              onKeyPress={handleKeyPress}
              disabled={loading}
            />
            <button 
              className="analyze-button" 
              onClick={handleAnalyze}
              disabled={loading}
            >
              {loading ? (
                <>
                  <span className="spinner"></span>
                  Analyzing...
                </>
              ) : (
                'Analyze'
              )}
            </button>
          </div>

          {loading && (
            <p className="loading-text">
              ⏳ Analyzing reviews... This may take a few seconds.
            </p>
          )}

          <h3 className="supported-title">OUR SUPPORTED WEBSITES:</h3>
          <div className="supported-grid">
            {supportedSites.map((site, i) => (
              <div key={i} className="site-item">
                <img src={tick} alt="Supported" className="tick-icon" />
                <span className="site-name">{site}</span>
              </div>
            ))}
          </div>

          <div className="sample-url-section">
            <p className="sample-text">
              <strong>Try this sample URL:</strong>
            </p>
            <code className="sample-url">
              https://www.amazon.in/dp/B001GVISJM
            </code>
          </div>
        </div>
      )}
    </div>
  );
};

export default AnalyzePage;