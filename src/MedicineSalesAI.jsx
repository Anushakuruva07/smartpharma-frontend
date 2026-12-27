
import { useState } from 'react'
import './MedicineSalesAI.css'

const AI_API_URL = '/api/ai/medicine-sales-analysis'

function MedicineSalesAI({ getAuthHeaders }) {
  const [results, setResults] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [analyzed, setAnalyzed] = useState(false)

  async function handleAnalyze() {
    setLoading(true)
    setError('')
    setResults([])
    setAnalyzed(false)

    try {
      const response = await fetch(AI_API_URL, {
        method: 'POST',
        headers: getAuthHeaders(),
      })

      const data = await response.json()

      if (!response.ok || !data.success) {
        throw new Error(
          data.message || 'Unable to analyze medicine sales.'
        )
      }

      setResults(data.results || [])
      setAnalyzed(true)
    } catch (err) {
      console.error('AI analysis error:', err)
      setError(
        err.message || 'Could not connect to the AI service.'
      )
    } finally {
      setLoading(false)
    }
  }

  const fastMoving = results.filter(
    (item) => item.category === 'Fast Moving'
  )

  const moderateMoving = results.filter(
    (item) => item.category === 'Moderate Moving'
  )

  const slowMoving = results.filter(
    (item) => item.category === 'Slow Moving'
  )

  return (
    <section className="ai-analysis-page">
      <div className="ai-analysis-header">
        <div>
          <h2>AI Medicine Sales Analysis</h2>
          <p>
            Analyze completed medicine sales using K-Means Clustering.
          </p>
        </div>

        <button
          className="ai-analyze-button"
          onClick={handleAnalyze}
          disabled={loading}
        >
          {loading ? 'Analyzing...' : 'Analyze Sales'}
        </button>
      </div>

      {error && (
        <div className="ai-error-message">
          {error}
        </div>
      )}

      {analyzed && (
        <>
          <div className="ai-summary-grid">
            <div className="ai-summary-card fast-card">
              <span>Fast Moving</span>
              <h3>{fastMoving.length}</h3>
              <small>Medicines</small>
            </div>

            <div className="ai-summary-card moderate-card">
              <span>Moderate Moving</span>
              <h3>{moderateMoving.length}</h3>
              <small>Medicines</small>
            </div>

            <div className="ai-summary-card slow-card">
              <span>Slow Moving</span>
              <h3>{slowMoving.length}</h3>
              <small>Medicines</small>
            </div>
          </div>

          <div className="ai-results-panel">
            <div className="ai-results-heading">
              <h3>Medicine-wise Analysis Results</h3>
              <span>
                Total Analyzed: {results.length}
              </span>
            </div>

            {results.length === 0 ? (
              <p className="ai-empty-message">
                No medicine sales results available.
              </p>
            ) : (
              <div className="ai-table-wrapper">
                <table className="ai-results-table">
                  <thead>
                    <tr>
                      <th>Medicine Name</th>
                      <th>Quantity Sold</th>
                      <th>Sales Count</th>
                      <th>AI Category</th>
                    </tr>
                  </thead>

                  <tbody>
                    {results.map((item) => (
                      <tr key={item.medicineId}>
                        <td>{item.medicineName}</td>
                        <td>{item.totalQuantitySold}</td>
                        <td>{item.salesCount}</td>
                        <td>
                          <span
                            className={`ai-category-badge ${
                              item.category === 'Fast Moving'
                                ? 'fast-badge'
                                : item.category === 'Moderate Moving'
                                  ? 'moderate-badge'
                                  : 'slow-badge'
                            }`}
                          >
                            {item.category}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            <p className="ai-algorithm-note">
              Algorithm: K-Means Clustering
            </p>
          </div>
        </>
      )}

      {!analyzed && !loading && !error && (
        <div className="ai-empty-state">
          <div className="ai-empty-icon">📊</div>
          <h3>Ready to Analyze Medicine Sales</h3>
          <p>
            Click Analyze Sales to classify medicines based on
            completed sales records.
          </p>
        </div>
      )}
    </section>
  )
}

export default MedicineSalesAI
