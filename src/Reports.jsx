
import { useEffect, useMemo, useState } from 'react'
import './Reports.css'

const SALES_API_URL = '/api/sales'
const LOW_STOCK_LIMIT = 20

function formatCurrency(value) {
  return `₹${Number(value || 0).toFixed(2)}`
}

function formatDate(value) {
  if (!value) return 'Not available'

  const dateValue = String(value).slice(0, 10)
  const date = new Date(`${dateValue}T00:00:00`)

  if (Number.isNaN(date.getTime())) return 'Not available'

  return date.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })
}

function getDateOnly(value) {
  if (!value) return ''
  return String(value).slice(0, 10)
}

function getDaysUntilExpiry(expiryValue) {
  const expiryDateValue = getDateOnly(expiryValue)

  if (!expiryDateValue) return null

  const expiryDate = new Date(`${expiryDateValue}T00:00:00`)
  const today = new Date()
  today.setHours(0, 0, 0, 0)

  if (Number.isNaN(expiryDate.getTime())) return null

  return Math.ceil((expiryDate - today) / (1000 * 60 * 60 * 24))
}

function Reports({ medicines = [], purchases = [], getAuthHeaders, currentUser }) {
  const [activeReport, setActiveReport] = useState('Stock')
  const [dateFilter, setDateFilter] = useState('all')
  const [customStartDate, setCustomStartDate] = useState('')
  const [customEndDate, setCustomEndDate] = useState('')
  const [sales, setSales] = useState([])
  const [salesLoading, setSalesLoading] = useState(true)
  const [salesError, setSalesError] = useState('')

  useEffect(() => {
    let isMounted = true

    async function loadSales() {
      try {
        setSalesLoading(true)
        setSalesError('')

        const response = await fetch(SALES_API_URL, {
          headers: getAuthHeaders ? getAuthHeaders() : {},
        })

        if (!response.ok) {
          throw new Error(`Sales data could not be loaded (${response.status}).`)
        }

        const data = await response.json()

        if (isMounted) {
          setSales(Array.isArray(data) ? data : [])
        }
      } catch (error) {
        if (isMounted) {
          setSalesError(error.message || 'Unable to load sales data.')
        }
      } finally {
        if (isMounted) {
          setSalesLoading(false)
        }
      }
    }

    loadSales()

    return () => {
      isMounted = false
    }
  }, [])

  const today = new Date()
  const todayString = [
    today.getFullYear(),
    String(today.getMonth() + 1).padStart(2, '0'),
    String(today.getDate()).padStart(2, '0'),
  ].join('-')

  const monthStartString = [
    today.getFullYear(),
    String(today.getMonth() + 1).padStart(2, '0'),
    '01',
  ].join('-')

  function isWithinDateFilter(dateValue) {
    const date = getDateOnly(dateValue)

    if (!date) return false
    if (dateFilter === 'all') return true
    if (dateFilter === 'today') return date === todayString

    if (dateFilter === 'month') {
      return date >= monthStartString && date <= todayString
    }

    if (dateFilter === 'custom') {
      if (customStartDate && date < customStartDate) return false
      if (customEndDate && date > customEndDate) return false
      return true
    }

    return true
  }

  const filteredPurchases = useMemo(
    () => purchases.filter((purchase) => isWithinDateFilter(purchase.purchaseDate)),
    [purchases, dateFilter, customStartDate, customEndDate]
  )

  const completedSales = useMemo(
    () => sales.filter((sale) => String(sale.status || '').toUpperCase() === 'COMPLETED'),
    [sales]
  )

  const filteredSales = useMemo(
    () => completedSales.filter((sale) => isWithinDateFilter(sale.billDate)),
    [completedSales, dateFilter, customStartDate, customEndDate]
  )

  const totalStock = medicines.reduce(
    (total, medicine) => total + Number(medicine.quantity || 0),
    0
  )

  const lowStockMedicines = medicines.filter(
    (medicine) => Number(medicine.quantity || 0) <= LOW_STOCK_LIMIT
  )

  const expiredMedicines = medicines.filter((medicine) => {
    const days = getDaysUntilExpiry(medicine.expiryDate || medicine.expiry)
    return days !== null && days < 0
  })

  const expiringSoonMedicines = medicines.filter((medicine) => {
    const days = getDaysUntilExpiry(medicine.expiryDate || medicine.expiry)
    return days !== null && days >= 0 && days <= 30
  })

  const totalPurchaseAmount = filteredPurchases.reduce(
    (total, purchase) => total + Number(purchase.totalAmount || 0),
    0
  )

  const totalSalesAmount = filteredSales.reduce(
    (total, sale) => total + Number(sale.grandTotal || 0),
    0
  )

  const totalSalesBills = filteredSales.length

  const totalSalesQuantity = filteredSales.reduce(
    (total, sale) =>
      total +
      (Array.isArray(sale.items)
        ? sale.items.reduce((itemTotal, item) => itemTotal + Number(item.quantity || 0), 0)
        : 0),
    0
  )

  const reportTabs = [
    { id: 'Stock', label: 'Medicine Stock' },
    { id: 'Purchases', label: 'Purchase Report' },
    { id: 'Sales', label: 'Sales Report' },
    { id: 'Expiry', label: 'Expiry Report' },
  ]

  function renderDateFilters() {
    return (
      <div className="reports-date-filter">
        <label htmlFor="reports-date-range">Date Range</label>

        <select
          id="reports-date-range"
          value={dateFilter}
          onChange={(event) => setDateFilter(event.target.value)}
        >
          <option value="all">All Time</option>
          <option value="today">Today</option>
          <option value="month">This Month</option>
          <option value="custom">Custom Date Range</option>
        </select>

        {dateFilter === 'custom' && (
          <div className="reports-custom-dates">
            <div>
              <label htmlFor="reports-start-date">From</label>
              <input
                id="reports-start-date"
                type="date"
                value={customStartDate}
                max={customEndDate || undefined}
                onChange={(event) => setCustomStartDate(event.target.value)}
              />
            </div>

            <div>
              <label htmlFor="reports-end-date">To</label>
              <input
                id="reports-end-date"
                type="date"
                value={customEndDate}
                min={customStartDate || undefined}
                onChange={(event) => setCustomEndDate(event.target.value)}
              />
            </div>
          </div>
        )}
      </div>
    )
  }

  function renderSummaryCard(label, value, description) {
    return (
      <div className="reports-summary-card" key={label}>
        <span className="reports-summary-label">{label}</span>
        <strong>{value}</strong>
        <small>{description}</small>
      </div>
    )
  }

  function renderStockReport() {
    return (
      <>
        <div className="reports-note">
          Current medicine stock details. The date filter does not apply to this report.
        </div>

        <div className="reports-summary-grid">
          {renderSummaryCard('Total Medicines', medicines.length, 'Medicine records')}
          {renderSummaryCard('Total Stock', totalStock, 'Units available')}
          {renderSummaryCard('Low Stock', lowStockMedicines.length, 'At or below 20 units')}
        </div>

        <div className="reports-table-wrapper">
          <table className="reports-table">
            <thead>
              <tr>
                <th>Medicine</th>
                <th>Category</th>
                <th>Batch Number</th>
                <th>Quantity</th>
                <th>Unit Price</th>
                <th>Stock Status</th>
              </tr>
            </thead>
            <tbody>
              {medicines.length === 0 ? (
                <tr>
                  <td colSpan="6" className="reports-empty">No medicine records found.</td>
                </tr>
              ) : (
                medicines.map((medicine) => {
                  const quantity = Number(medicine.quantity || 0)
                  const status = quantity <= 0
                    ? 'Out of Stock'
                    : quantity <= LOW_STOCK_LIMIT
                      ? 'Low Stock'
                      : 'Available'

                  return (
                    <tr key={medicine.id}>
                      <td>{medicine.medicineName || medicine.name || 'N/A'}</td>
                      <td>{medicine.category || 'N/A'}</td>
                      <td>{medicine.batchNumber || 'N/A'}</td>
                      <td>{quantity}</td>
                      <td>{formatCurrency(medicine.price)}</td>
                      <td>
                        <span className={`reports-status ${quantity <= 0 ? 'danger' : quantity <= LOW_STOCK_LIMIT ? 'warning' : 'success'}`}>
                          {status}
                        </span>
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>
      </>
    )
  }

  function renderPurchaseReport() {
    return (
      <>
        <div className="reports-summary-grid">
          {renderSummaryCard('Total Purchases', filteredPurchases.length, 'Purchase records')}
          {renderSummaryCard('Purchase Amount', formatCurrency(totalPurchaseAmount), 'Filtered total')}
          {renderSummaryCard(
            'Items Purchased',
            filteredPurchases.reduce((total, item) => total + Number(item.quantity || 0), 0),
            'Total units purchased'
          )}
        </div>

        <div className="reports-table-wrapper">
          <table className="reports-table">
            <thead>
              <tr>
                <th>Invoice Number</th>
                <th>Date</th>
                <th>Supplier</th>
                <th>Medicine</th>
                <th>Quantity</th>
                <th>Unit Price</th>
                <th>Total Amount</th>
              </tr>
            </thead>
            <tbody>
              {filteredPurchases.length === 0 ? (
                <tr>
                  <td colSpan="7" className="reports-empty">No purchase records found for this date range.</td>
                </tr>
              ) : (
                filteredPurchases.map((purchase) => (
                  <tr key={purchase.id}>
                    <td>{purchase.invoiceNumber || 'N/A'}</td>
                    <td>{formatDate(purchase.purchaseDate)}</td>
                    <td>{purchase.supplierName || 'N/A'}</td>
                    <td>{purchase.medicineName || 'N/A'}</td>
                    <td>{Number(purchase.quantity || 0)}</td>
                    <td>{formatCurrency(purchase.unitPrice)}</td>
                    <td>{formatCurrency(purchase.totalAmount)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </>
    )
  }

  function renderSalesReport() {
    return (
      <>
        <div className="reports-summary-grid">
          {renderSummaryCard('Completed Bills', totalSalesBills, 'Completed sales only')}
          {renderSummaryCard('Sales Amount', formatCurrency(totalSalesAmount), 'Filtered total')}
          {renderSummaryCard('Items Sold', totalSalesQuantity, 'Total units sold')}
        </div>

        {salesLoading ? (
          <div className="reports-message">Loading sales report...</div>
        ) : salesError ? (
          <div className="reports-error">{salesError}</div>
        ) : (
          <div className="reports-table-wrapper">
            <table className="reports-table">
              <thead>
                <tr>
                  <th>Bill Number</th>
                  <th>Bill Date</th>
                  <th>Medicines</th>
                  <th>Quantity</th>
                  <th>Grand Total</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {filteredSales.length === 0 ? (
                  <tr>
                    <td colSpan="6" className="reports-empty">No completed sales found for this date range.</td>
                  </tr>
                ) : (
                  filteredSales.map((sale) => {
                    const items = Array.isArray(sale.items) ? sale.items : []
                    const medicineNames = items
                      .map((item) => item.medicineName)
                      .filter(Boolean)
                      .join(', ')

                    const quantity = items.reduce(
                      (total, item) => total + Number(item.quantity || 0),
                      0
                    )

                    return (
                      <tr key={sale.id}>
                        <td>{sale.billNumber || 'N/A'}</td>
                        <td>{formatDate(sale.billDate)}</td>
                        <td>{medicineNames || 'N/A'}</td>
                        <td>{quantity}</td>
                        <td>{formatCurrency(sale.grandTotal)}</td>
                        <td>
                          <span className="reports-status success">COMPLETED</span>
                        </td>
                      </tr>
                    )
                  })
                )}
              </tbody>
            </table>
          </div>
        )}
      </>
    )
  }

  function renderExpiryReport() {
    const expiryMedicines = [...medicines].filter(
      (medicine) => medicine.expiryDate || medicine.expiry
    ).sort((a, b) =>
      getDateOnly(a.expiryDate || a.expiry).localeCompare(
        getDateOnly(b.expiryDate || b.expiry)
      )
    )

    return (
      <>
        <div className="reports-note">
          Current medicine expiry details. The date filter does not apply to this report.
        </div>

        <div className="reports-summary-grid">
          {renderSummaryCard('Expired Medicines', expiredMedicines.length, 'Already expired')}
          {renderSummaryCard('Expiring Soon', expiringSoonMedicines.length, 'Within 30 days')}
          {renderSummaryCard('Total Medicines', expiryMedicines.length, 'With expiry date')}
        </div>

        <div className="reports-table-wrapper">
          <table className="reports-table">
            <thead>
              <tr>
                <th>Medicine</th>
                <th>Batch Number</th>
                <th>Quantity</th>
                <th>Expiry Date</th>
                <th>Days Remaining</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {expiryMedicines.length === 0 ? (
                <tr>
                  <td colSpan="6" className="reports-empty">No expiry records found.</td>
                </tr>
              ) : (
                expiryMedicines.map((medicine) => {
                  const days = getDaysUntilExpiry(medicine.expiryDate || medicine.expiry)

                  let status = 'Valid'
                  let statusClass = 'success'

                  if (days !== null && days < 0) {
                    status = 'Expired'
                    statusClass = 'danger'
                  } else if (days !== null && days <= 30) {
                    status = 'Expiring Soon'
                    statusClass = 'warning'
                  }

                  return (
                    <tr key={medicine.id}>
                      <td>{medicine.medicineName || medicine.name || 'N/A'}</td>
                      <td>{medicine.batchNumber || 'N/A'}</td>
                      <td>{Number(medicine.quantity || 0)}</td>
                      <td>{formatDate(medicine.expiryDate || medicine.expiry)}</td>
                      <td>{days === null ? 'N/A' : days < 0 ? `${Math.abs(days)} days ago` : `${days} days`}</td>
                      <td>
                        <span className={`reports-status ${statusClass}`}>{status}</span>
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>
      </>
    )
  }

  return (
    <section className="reports-page">
      <div className="reports-header">
        <div>
          <h2>Reports & Analytics</h2>
          <p>View medicine stock, purchases, sales and expiry reports.</p>
        </div>
        <div className="reports-user">
          {currentUser?.fullName || currentUser?.email || ''}
        </div>
      </div>

      <div className="reports-tabs">
        {reportTabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            className={activeReport === tab.id ? 'active' : ''}
            onClick={() => setActiveReport(tab.id)}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {(activeReport === 'Purchases' || activeReport === 'Sales') && renderDateFilters()}

      <div className="reports-content">
        {activeReport === 'Stock' && renderStockReport()}
        {activeReport === 'Purchases' && renderPurchaseReport()}
        {activeReport === 'Sales' && renderSalesReport()}
        {activeReport === 'Expiry' && renderExpiryReport()}
      </div>
    </section>
  )
}

export default Reports
