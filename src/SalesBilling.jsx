
import { useEffect, useState } from 'react'
import './SalesBilling.css'

const MEDICINE_API_URL = 'http://localhost:8080/api/medicines'
const SALES_API_URL = 'http://localhost:8080/api/sales'

function SalesBilling({ getAuthHeaders, currentUser }) {

    const [medicines, setMedicines] = useState([])
    const [sales, setSales] = useState([])
    const [loading, setLoading] = useState(false)
    const [saving, setSaving] = useState(false)
    const [error, setError] = useState('')
    const [success, setSuccess] = useState('')

    const [customerName, setCustomerName] = useState('')
    const [customerPhone, setCustomerPhone] = useState('')
    const [paymentMode, setPaymentMode] = useState('CASH')
    const [discount, setDiscount] = useState('0')

    const [items, setItems] = useState([
        { medicineId: '', quantity: '1' }
    ])

    const userRole = String(currentUser?.role || '').toUpperCase()

    const canCompleteBill =
        userRole === 'ADMIN' || userRole === 'PHARMACIST'

    const authHeaders = () => {
        return typeof getAuthHeaders === 'function'
            ? getAuthHeaders()
            : {}
    }

    async function apiRequest(url, options = {}) {

        const response = await fetch(url, {
            ...options,
            headers: {
                ...authHeaders(),
                ...(options.headers || {})
            }
        })

        const responseText = await response.text()

        if (!response.ok) {
            throw new Error(
                responseText || `Request failed: ${response.status}`
            )
        }

        return responseText ? JSON.parse(responseText) : null
    }

    async function loadData() {

        setLoading(true)
        setError('')

        try {

            const [medicineData, salesData] = await Promise.all([
                apiRequest(MEDICINE_API_URL),
                apiRequest(SALES_API_URL)
            ])

            setMedicines(
                Array.isArray(medicineData) ? medicineData : []
            )

            setSales(
                Array.isArray(salesData) ? salesData : []
            )

        } catch (err) {

            setError(err.message || 'Unable to load Sales data.')

        } finally {

            setLoading(false)
        }
    }

    useEffect(() => {
        loadData()
    }, [])

    function handleItemChange(index, field, value) {

        setItems(previousItems =>
            previousItems.map((item, itemIndex) =>
                itemIndex === index
                    ? { ...item, [field]: value }
                    : item
            )
        )
    }

    function addMedicineRow() {

        setItems(previousItems => [
            ...previousItems,
            { medicineId: '', quantity: '1' }
        ])
    }

    function removeMedicineRow(index) {

        setItems(previousItems =>
            previousItems.filter(
                (_, itemIndex) => itemIndex !== index
            )
        )
    }

    const totalAmount = items.reduce((total, item) => {

        const medicine = medicines.find(
            med => String(med.id) === String(item.medicineId)
        )

        return total +
            (Number(medicine?.price || 0) *
                Number(item.quantity || 0))

    }, 0)

    const discountAmount = Number(discount || 0)

    const grandTotal = totalAmount - discountAmount

    async function createDraftBill(event) {

        event.preventDefault()

        setError('')
        setSuccess('')

        if (items.length === 0) {
            setError('Please add at least one medicine.')
            return
        }

        const invalidItem = items.some(item =>
            !item.medicineId ||
            !Number.isInteger(Number(item.quantity)) ||
            Number(item.quantity) <= 0
        )

        if (invalidItem) {
            setError('Please select medicines and valid quantities.')
            return
        }

        if (
            !Number.isFinite(discountAmount) ||
            discountAmount < 0 ||
            discountAmount > totalAmount
        ) {
            setError('Please enter a valid discount amount.')
            return
        }

        const requestData = {
            customerName: customerName.trim(),
            customerPhone: customerPhone.trim(),
            discount: discountAmount,
            paymentMode,
            items: items.map(item => ({
                medicineId: Number(item.medicineId),
                quantity: Number(item.quantity)
            }))
        }

        setSaving(true)

        try {

            const response = await apiRequest(
                `${SALES_API_URL}/drafts`,
                {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify(requestData)
                }
            )

            setSuccess(
                `Draft Bill ${response.billNumber} created successfully.`
            )

            setCustomerName('')
            setCustomerPhone('')
            setPaymentMode('CASH')
            setDiscount('0')

            setItems([
                { medicineId: '', quantity: '1' }
            ])

            await loadData()

        } catch (err) {

            setError(err.message || 'Unable to create draft bill.')

        } finally {

            setSaving(false)
        }
    }

    async function completeBill(saleId) {

        const confirmed = window.confirm(
            'Are you sure you want to complete this bill? Medicine stock will be reduced.'
        )

        if (!confirmed) {
            return
        }

        setError('')
        setSuccess('')

        try {

            const response = await apiRequest(
                `${SALES_API_URL}/${saleId}/complete`,
                {
                    method: 'POST'
                }
            )

            setSuccess(
                `Bill ${response.billNumber} completed successfully.`
            )

            await loadData()

        } catch (err) {

            setError(err.message || 'Unable to complete bill.')

        }
    }

    function formatDate(dateValue) {

        if (!dateValue) {
            return '-'
        }

        return new Date(dateValue).toLocaleString()
    }

    return (
        <div className="sales-billing-page">

            <div className="sales-page-header">
                <div>
                    <h2>Sales & Billing</h2>
                    <p>Create bills and manage pharmacy sales.</p>
                </div>

                <button
                    type="button"
                    className="sales-refresh-btn"
                    onClick={loadData}
                    disabled={loading}
                >
                    {loading ? 'Loading...' : 'Refresh'}
                </button>
            </div>

            {error && (
                <div className="sales-message sales-error">
                    {error}
                </div>
            )}

            {success && (
                <div className="sales-message sales-success">
                    {success}
                </div>
            )}

            <div className="sales-billing-layout">

                <section className="sales-form-card">

                    <h3>Create New Bill</h3>

                    <form onSubmit={createDraftBill}>

                        <div className="sales-form-row">

                            <div className="sales-field">
                                <label>Customer Name (Optional)</label>

                                <input
                                    type="text"
                                    value={customerName}
                                    onChange={event =>
                                        setCustomerName(event.target.value)
                                    }
                                    placeholder="Enter customer name"
                                />
                            </div>

                            <div className="sales-field">
                                <label>Phone Number (Optional)</label>

                                <input
                                    type="tel"
                                    value={customerPhone}
                                    onChange={event =>
                                        setCustomerPhone(event.target.value)
                                    }
                                    placeholder="Enter phone number"
                                />
                            </div>

                        </div>

                        <h4>Medicine Details</h4>

                        {items.map((item, index) => (

                            <div
                                className="sales-medicine-row"
                                key={index}
                            >

                                <div className="sales-field">
                                    <label>Medicine</label>

                                    <select
                                        value={item.medicineId}
                                        onChange={event =>
                                            handleItemChange(
                                                index,
                                                'medicineId',
                                                event.target.value
                                            )
                                        }
                                        required
                                    >
                                        <option value="">
                                            Select Medicine
                                        </option>

                                        {medicines.map(medicine => (

                                            <option
                                                key={medicine.id}
                                                value={medicine.id}
                                            >
                                                {medicine.medicineName}
                                                {' - ₹'}
                                                {medicine.price}
                                                {' | Stock: '}
                                                {medicine.quantity}
                                            </option>

                                        ))}

                                    </select>
                                </div>

                                <div className="sales-field sales-quantity-field">
                                    <label>Quantity</label>

                                    <input
                                        type="number"
                                        min="1"
                                        step="1"
                                        value={item.quantity}
                                        onChange={event =>
                                            handleItemChange(
                                                index,
                                                'quantity',
                                                event.target.value
                                            )
                                        }
                                        required
                                    />
                                </div>

                                {items.length > 1 && (
                                    <button
                                        type="button"
                                        className="sales-remove-btn"
                                        onClick={() =>
                                            removeMedicineRow(index)
                                        }
                                        title="Remove medicine"
                                    >
                                        Remove
                                    </button>
                                )}

                            </div>

                        ))}

                        <button
                            type="button"
                            className="sales-add-btn"
                            onClick={addMedicineRow}
                        >
                            + Add Medicine
                        </button>

                        <div className="sales-form-row">

                            <div className="sales-field">
                                <label>Payment Mode</label>

                                <select
                                    value={paymentMode}
                                    onChange={event =>
                                        setPaymentMode(event.target.value)
                                    }
                                >
                                    <option value="CASH">Cash</option>
                                    <option value="UPI">UPI</option>
                                    <option value="CARD">Card</option>
                                </select>
                            </div>

                            <div className="sales-field">
                                <label>Discount (₹)</label>

                                <input
                                    type="number"
                                    min="0"
                                    step="0.01"
                                    value={discount}
                                    onChange={event =>
                                        setDiscount(event.target.value)
                                    }
                                />
                            </div>

                        </div>

                        <div className="sales-total-section">

                            <div>
                                <span>Total Amount</span>
                                <strong>
                                    ₹{totalAmount.toFixed(2)}
                                </strong>
                            </div>

                            <div>
                                <span>Discount</span>
                                <strong>
                                    ₹{discountAmount.toFixed(2)}
                                </strong>
                            </div>

                            <div className="sales-grand-total">
                                <span>Grand Total</span>
                                <strong>
                                    ₹{grandTotal.toFixed(2)}
                                </strong>
                            </div>

                        </div>

                        <button
                            type="submit"
                            className="sales-submit-btn"
                            disabled={saving || loading}
                        >
                            {saving ? 'Saving...' : 'Create Draft Bill'}
                        </button>

                    </form>

                </section>

                <section className="sales-list-card">

                    <div className="sales-list-header">
                        <h3>Sales Bills</h3>
                        <span>{sales.length} Bills</span>
                    </div>

                    {loading && sales.length === 0 ? (

                        <p className="sales-empty">
                            Loading sales...
                        </p>

                    ) : sales.length === 0 ? (

                        <p className="sales-empty">
                            No sales bills available.
                        </p>

                    ) : (

                        <div className="sales-bills-list">

                            {sales.map(sale => (

                                <div
                                    className="sales-bill-card"
                                    key={sale.id}
                                >

                                    <div className="sales-bill-top">

                                        <strong>
                                            {sale.billNumber}
                                        </strong>

                                        <span
                                            className={
                                                sale.status === 'COMPLETED'
                                                    ? 'sales-status completed'
                                                    : 'sales-status draft'
                                            }
                                        >
                                            {sale.status}
                                        </span>

                                    </div>

                                    <p>
                                        Date: {formatDate(sale.billDate)}
                                    </p>

                                    {sale.customerName && (
                                        <p>
                                            Customer: {sale.customerName}
                                        </p>
                                    )}

                                    {sale.items?.map(item => (

                                        <div
                                            className="sales-bill-item"
                                            key={item.id}
                                        >
                                            <span>
                                                {item.medicineName}
                                                {' × '}
                                                {item.quantity}
                                            </span>

                                            <strong>
                                                ₹{Number(
                                                    item.totalPrice || 0
                                                ).toFixed(2)}
                                            </strong>
                                        </div>

                                    ))}

                                    <div className="sales-bill-total">
                                        Grand Total:
                                        <strong>
                                            ₹{Number(
                                                sale.grandTotal || 0
                                            ).toFixed(2)}
                                        </strong>
                                    </div>

                                    {sale.status === 'DRAFT' &&
                                        canCompleteBill && (

                                        <button
                                            type="button"
                                            className="sales-complete-btn"
                                            onClick={() =>
                                                completeBill(sale.id)
                                            }
                                        >
                                            Complete Bill
                                        </button>

                                    )}

                                </div>

                            ))}

                        </div>

                    )}

                </section>

            </div>

        </div>
    )
}

export default SalesBilling
