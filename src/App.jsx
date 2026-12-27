

import { useEffect, useState } from 'react'
import './App.css'
import OCRScanner from './OCRScanner'
import Login from './Login'
import ResetPassword from './ResetPassword'
import UsersManagement from './UsersManagement'
import SalesBilling from './SalesBilling'
import MedicineSalesAI from './MedicineSalesAI'
import Reports from './Reports'

const API_URL = '/api/medicines'
const SUPPLIER_API_URL = '/api/suppliers'
const PURCHASE_API_URL = '/api/purchases'
const ALERT_API_URL = '/api/alerts'
const LOW_STOCK_LIMIT = 20

const menuItems = [
  { name: 'Dashboard', icon: '▦' },
  { name: 'Medicines', icon: '💊' },
  { name: 'OCR Scanner', icon: '📷' },
  { name: 'Inventory', icon: '📦' },
  { name: 'Suppliers', icon: '🚚' },
  { name: 'Purchases', icon: '🛒' },
  { name: 'Sales & Billing', icon: '🧾' },
  { name: 'AI Medicine Sales', icon: '🤖' },
  { name: 'Reports', icon: '📊' },
  { name: 'Users', icon: '👥' },
]

function App() {
  const [activePage, setActivePage] = useState('Dashboard')
  const [currentUser, setCurrentUser] = useState(null)

  // Role-based permissions
  const isAdmin = currentUser?.role === 'ADMIN'
  const isPharmacist = currentUser?.role === 'PHARMACIST'
  const isStaff = currentUser?.role === 'STAFF'

  const canManageMedicines = isAdmin || isPharmacist
  const canManageSuppliers = isAdmin || isPharmacist
  const canManagePurchases = isAdmin || isPharmacist

  const visibleMenuItems = menuItems.filter((item) => {
    if (isAdmin) return true
    if (isPharmacist) return item.name !== 'Users'
    if (isStaff) return !['Suppliers', 'Users', 'AI Medicine Sales'].includes(item.name)
    return false
  })

  // Build HTTP Basic Authentication header for backend API requests.
  // Credentials remain in React memory and are not saved in localStorage.
  function getAuthHeaders() {
    if (!currentUser?.email || !currentUser?.password) {
      return {}
    }

    const credentials = `${currentUser.email}:${currentUser.password}`
    const encodedCredentials = btoa(
      new TextEncoder()
        .encode(credentials)
        .reduce((data, byte) => data + String.fromCharCode(byte), '')
    )

    return {
      Authorization: `Basic ${encodedCredentials}`,
    }
  }

  // Medicine states
  const [medicines, setMedicines] = useState([])
  const [showForm, setShowForm] = useState(false)
  const [editId, setEditId] = useState(null)
  const [loading, setLoading] = useState(false)

  const [medicineName, setMedicineName] = useState('')
  const [category, setCategory] = useState('Tablet')
  const [batchNumber, setBatchNumber] = useState('')
  const [quantity, setQuantity] = useState('')
  const [price, setPrice] = useState('')
  const [manufacturingDate, setManufacturingDate] = useState('')
  const [expiry, setExpiry] = useState('')

  // Supplier states
  const [suppliers, setSuppliers] = useState([])
  const [showSupplierForm, setShowSupplierForm] = useState(false)
  const [editSupplierId, setEditSupplierId] = useState(null)
  const [supplierLoading, setSupplierLoading] = useState(false)

  const [supplierName, setSupplierName] = useState('')
  const [contactPerson, setContactPerson] = useState('')
  const [supplierPhone, setSupplierPhone] = useState('')
  const [supplierEmail, setSupplierEmail] = useState('')
  const [supplierAddress, setSupplierAddress] = useState('')

  // Purchase states
  const [purchases, setPurchases] = useState([])
  const [showPurchaseForm, setShowPurchaseForm] = useState(false)
  const [editPurchaseId, setEditPurchaseId] = useState(null)
  const [purchaseLoading, setPurchaseLoading] = useState(false)

  const [selectedSupplierId, setSelectedSupplierId] = useState('')
  const [selectedMedicineId, setSelectedMedicineId] = useState('')
  const [invoiceNumber, setInvoiceNumber] = useState('')
  const [purchaseDate, setPurchaseDate] = useState('')
  const [purchaseQuantity, setPurchaseQuantity] = useState('')
  const [unitPrice, setUnitPrice] = useState('')

  // Alert states
  const [alerts, setAlerts] = useState([])
  const [alertLoading, setAlertLoading] = useState(false)

  // Load medicines
  async function loadMedicines() {
    try {
      const response = await fetch(API_URL, {
        headers: getAuthHeaders(),
      })

      if (!response.ok) throw new Error('Unable to load medicines.')

      const data = await response.json()

      const formattedMedicines = data.map((medicine) => ({
        ...medicine,
        name: medicine.medicineName,
        expiry: medicine.expiryDate,
      }))

      setMedicines(formattedMedicines)
    } catch (error) {
      console.error('Medicine loading error:', error)
      alert('Could not load medicines. Please check the backend.')
    }
  }

  // Load suppliers
  async function loadSuppliers() {
    try {
      const response = await fetch(SUPPLIER_API_URL, {
        headers: getAuthHeaders(),
      })

      if (!response.ok) throw new Error('Unable to load suppliers.')

      const data = await response.json()
      setSuppliers(data)
    } catch (error) {
      console.error('Supplier loading error:', error)
      alert('Could not load suppliers. Please check the backend.')
    }
  }

  // Load purchases
  async function loadPurchases() {
    try {
      const response = await fetch(PURCHASE_API_URL, {
        headers: getAuthHeaders(),
      })

      if (!response.ok) throw new Error('Unable to load purchases.')

      const data = await response.json()
      setPurchases(data)
    } catch (error) {
      console.error('Purchase loading error:', error)
      alert('Could not load purchases. Please check the backend.')
    }
  }

  // Load alerts from Spring Boot backend
  async function loadAlerts() {
    setAlertLoading(true)

    try {
      const response = await fetch(ALERT_API_URL, {
        headers: getAuthHeaders(),
      })

      if (!response.ok) throw new Error('Unable to load alerts.')

      const data = await response.json()
      setAlerts(data)
    } catch (error) {
      console.error('Alert loading error:', error)
    } finally {
      setAlertLoading(false)
    }
  }

  // Load data only after successful login
  useEffect(() => {
    if (!currentUser) return

    loadMedicines()

    if (currentUser.role === 'ADMIN' || currentUser.role === 'PHARMACIST') {
      loadSuppliers()
    } else {
      setSuppliers([])
    }

    loadPurchases()
    loadAlerts()
  }, [currentUser])

  // Logout and clear the in-memory credentials and loaded data.
  function handleLogout() {
    setCurrentUser(null)
    setActivePage('Dashboard')
    setMedicines([])
    setSuppliers([])
    setPurchases([])
    setAlerts([])
    resetForm()
    resetSupplierForm()
    resetPurchaseForm()
  }

  // Today's date
  const today = new Date()
  today.setHours(0, 0, 0, 0)

  const todayString = [
    today.getFullYear(),
    String(today.getMonth() + 1).padStart(2, '0'),
    String(today.getDate()).padStart(2, '0'),
  ].join('-')

  const totalStock = medicines.reduce(
    (total, medicine) => total + Number(medicine.quantity || 0),
    0
  )

  const lowStockMedicines = medicines.filter(
    (medicine) => Number(medicine.quantity) < LOW_STOCK_LIMIT
  )

  function getDaysUntilExpiry(expiryDateValue) {
    if (!expiryDateValue) return null

    const expiryDate = new Date(expiryDateValue + 'T00:00:00')
    if (Number.isNaN(expiryDate.getTime())) return null

    return Math.ceil((expiryDate - today) / (1000 * 60 * 60 * 24))
  }

  const expiredMedicines = medicines.filter((medicine) => {
    const days = getDaysUntilExpiry(medicine.expiry)
    return days !== null && days < 0
  })

  const expiringMedicines = medicines.filter((medicine) => {
    const days = getDaysUntilExpiry(medicine.expiry)
    return days !== null && days >= 0 && days <= 30
  })

  function formatDate(date) {
    if (!date) return 'Not added'

    const [year, month, day] = date.split('-')
    const months = [
      'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
      'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
    ]

    return `${day} ${months[Number(month) - 1]} ${year}`
  }

  function formatCurrency(value) {
    return `₹${Number(value || 0).toFixed(2)}`
  }

  function getInventoryStatus(medicine) {
    const days = getDaysUntilExpiry(medicine.expiry)

    if (days !== null && days < 0) return 'Expired'
    if (days !== null && days <= 30) return 'Expiring Soon'
    if (Number(medicine.quantity) < LOW_STOCK_LIMIT) return 'Low Stock'

    return 'Available'
  }

  function getStatusClass(status) {
    if (status === 'Expired') return 'expired'
    if (status === 'Expiring Soon') return 'expiring'
    if (status === 'Low Stock') return 'low'
    return 'available'
  }

  const formattedToday = today.toLocaleDateString('en-US', {
    month: 'long',
    day: '2-digit',
    year: 'numeric',
  })

  // Medicine form
  function resetForm() {
    setMedicineName('')
    setCategory('Tablet')
    setBatchNumber('')
    setQuantity('')
    setPrice('')
    setManufacturingDate('')
    setExpiry('')
    setEditId(null)
    setShowForm(false)
  }

  function validateMedicine() {
    if (
      !medicineName.trim() ||
      !batchNumber.trim() ||
      quantity === '' ||
      price === '' ||
      !manufacturingDate ||
      !expiry
    ) {
      alert('Please enter all medicine details.')
      return false
    }

    if (Number(quantity) < 0 || Number(price) < 0) {
      alert('Quantity and price cannot be negative.')
      return false
    }

    if (manufacturingDate >= expiry) {
      alert('Manufacturing date must be earlier than expiry date.')
      return false
    }

    return true
  }

  function getMedicinePayload() {
    return {
      medicineName: medicineName.trim(),
      category,
      batchNumber: batchNumber.trim(),
      quantity: Number(quantity),
      price: Number(price),
      manufacturingDate,
      expiryDate: expiry,
    }
  }

  async function handleAddMedicine(event) {
    event.preventDefault()
    if (!validateMedicine()) return

    setLoading(true)

    try {
      const response = await fetch(API_URL, {
        method: 'POST',
        headers: {
          ...getAuthHeaders(),
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(getMedicinePayload()),
      })

      if (!response.ok) throw new Error('Unable to add medicine.')

      await loadMedicines()
      await loadAlerts()
      resetForm()
      alert('Medicine added successfully!')
    } catch (error) {
      console.error('Add medicine error:', error)
      alert('Could not add medicine. Please check the backend.')
    } finally {
      setLoading(false)
    }
  }

  function handleEditMedicine(medicine) {
    setMedicineName(medicine.medicineName || medicine.name || '')
    setCategory(medicine.category || 'Tablet')
    setBatchNumber(medicine.batchNumber || '')
    setQuantity(String(medicine.quantity ?? ''))
    setPrice(String(medicine.price ?? ''))
    setManufacturingDate(medicine.manufacturingDate || '')
    setExpiry(medicine.expiryDate || medicine.expiry || '')
    setEditId(medicine.id)
    setShowForm(true)
  }

  async function handleUpdateMedicine(event) {
    event.preventDefault()
    if (!validateMedicine()) return

    setLoading(true)

    try {
      const response = await fetch(`${API_URL}/${editId}`, {
        method: 'PUT',
        headers: {
          ...getAuthHeaders(),
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(getMedicinePayload()),
      })

      if (!response.ok) throw new Error('Unable to update medicine.')

      await loadMedicines()
      await loadAlerts()
      resetForm()
      alert('Medicine updated successfully!')
    } catch (error) {
      console.error('Update medicine error:', error)
      alert('Could not update medicine. Please check the backend.')
    } finally {
      setLoading(false)
    }
  }

  async function handleDeleteMedicine(medicine) {
    const confirmDelete = window.confirm(
      `Are you sure you want to delete ${medicine.name}?`
    )

    if (!confirmDelete) return

    try {
      const response = await fetch(`${API_URL}/${medicine.id}`, {
        method: 'DELETE',
        headers: getAuthHeaders(),
      })

      if (!response.ok) throw new Error('Unable to delete medicine.')

      await loadMedicines()
      await loadAlerts()
      if (editId === medicine.id) resetForm()

      alert('Medicine deleted successfully!')
    } catch (error) {
      console.error('Delete medicine error:', error)
      alert('Could not delete medicine. Please check the backend.')
    }
  }

  function openAddForm() {
    resetForm()
    setShowForm(true)
  }

  // OCR extracted medicine details handler
  function handleUseExtractedDetails(extractedDetails) {
    if (!canManageMedicines) {
      alert('Only Admin or Pharmacist can transfer OCR details into Medicine records.')
      return
    }

    const details = typeof extractedDetails === 'string'
      ? parseMedicineDetails(extractedDetails)
      : (extractedDetails || {})

    function parseMedicineDetails(text) {
      const normalizedText = String(text || '').replace(/\r/g, '\n')
      const lines = normalizedText
        .split('\n')
        .map((line) => line.replace(/[|]/g, ' ').replace(/\s+/g, ' ').trim())
        .filter(Boolean)

      const findDate = (pattern) => {
        const match = normalizedText.match(pattern)
        if (!match) return ''
        const value = match[1]
        if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return value
        const parts = value.split(/[/.\-]/)
        if (parts.length !== 3) return ''
        let [first, second, third] = parts
        if (first.length === 4) return `${first}-${second.padStart(2, '0')}-${third.padStart(2, '0')}`
        // Indian medicine packaging convention: DD/MM/YYYY.
        return `${third}-${second.padStart(2, '0')}-${first.padStart(2, '0')}`
      }

      const batchMatch = normalizedText.match(/(?:batch\s*(?:no\.?|number)?|b\.?\s*no\.?|lot\s*(?:no\.?|number)?)\s*[:#.-]?\s*([A-Z0-9][A-Z0-9/-]{2,})/i)
      const priceMatch = normalizedText.match(/(?:MRP|MAXIMUM\s*RETAIL\s*PRICE|PRICE)\s*[:.-]?\s*(?:RS\.?|INR|₹)?\s*([0-9]{1,7}(?:[,.][0-9]{1,2})?)/i)
        || normalizedText.match(/(?:RS\.?|INR|₹)\s*([0-9]{1,7}(?:[,.][0-9]{1,2})?)/i)

      const ignoredLine = /sample medicine label|batch|mfg|mfd|manufactur|exp\b|expiry|expires|mrp|maximum retail|price|rs\.?\s*\d|\binr\b|\bfor\s+ocr\b/i
      const medicineLine = lines.find((line) =>
        !ignoredLine.test(line) && /[A-Z]{3,}/i.test(line) && line.length <= 70
      ) || ''

      const categoryText = normalizedText.toLowerCase()
      const category = /\b(syrup|suspension|oral solution)\b/.test(categoryText) ? 'Syrup'
        : /\b(capsule|cap\.)\b/.test(categoryText) ? 'Capsule'
        : /\b(injection|injectable|ampoule|vial)\b/.test(categoryText) ? 'Injection'
        : /\b(ointment|cream|gel)\b/.test(categoryText) ? 'Ointment'
        : /\b(tablet|tab\.)\b/.test(categoryText) ? 'Tablet'
        : 'Tablet'

      return {
        medicineName: medicineLine.replace(/\s{2,}/g, ' ').trim(),
        batchNumber: batchMatch ? batchMatch[1].replace(/[^A-Z0-9/-]/gi, '') : '',
        manufacturingDate: findDate(/(?:MFG|MFD|MANUFACTUR(?:ING)?\s*DATE)\s*[:.-]?\s*(\d{4}-\d{2}-\d{2}|\d{1,2}[/.\-]\d{1,2}[/.\-]\d{4})/i),
        expiryDate: findDate(/(?:EXP(?:IRY|IRES)?\s*(?:DATE)?)\s*[:.-]?\s*(\d{4}-\d{2}-\d{2}|\d{1,2}[/.\-]\d{1,2}[/.\-]\d{4})/i),
        price: priceMatch ? priceMatch[1].replace(',', '.') : '',
        category,
      }
    }

    setMedicineName(details.medicineName || '')
    setBatchNumber(details.batchNumber || '')
    setManufacturingDate(details.manufacturingDate || '')
    setExpiry(details.expiryDate || details.expiry || '')
    setPrice(details.price === undefined || details.price === null ? '' : String(details.price))
    setCategory(details.category || 'Tablet')
    setQuantity(details.quantity ? String(details.quantity) : '')

    setEditId(null)
    setShowForm(true)
    setActivePage('Medicines')

    alert('OCR details transferred. Please verify the medicine name, dates, batch number and price before saving. Enter quantity manually.')
  }

  // Supplier form
  function resetSupplierForm() {
    setSupplierName('')
    setContactPerson('')
    setSupplierPhone('')
    setSupplierEmail('')
    setSupplierAddress('')
    setEditSupplierId(null)
    setShowSupplierForm(false)
  }

  function validateSupplier() {
    if (
      !supplierName.trim() ||
      !contactPerson.trim() ||
      !supplierPhone.trim() ||
      !supplierEmail.trim() ||
      !supplierAddress.trim()
    ) {
      alert('Please enter all supplier details.')
      return false
    }

    if (!/^[0-9]{10}$/.test(supplierPhone.trim())) {
      alert('Please enter a valid 10-digit phone number.')
      return false
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(supplierEmail.trim())) {
      alert('Please enter a valid email address.')
      return false
    }

    return true
  }

  async function handleAddSupplier(event) {
    event.preventDefault()
    if (!validateSupplier()) return

    setSupplierLoading(true)

    const supplierData = {
      supplierName: supplierName.trim(),
      contactPerson: contactPerson.trim(),
      phone: supplierPhone.trim(),
      email: supplierEmail.trim(),
      address: supplierAddress.trim(),
    }

    try {
      const response = await fetch(SUPPLIER_API_URL, {
        method: 'POST',
        headers: {
          ...getAuthHeaders(),
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(supplierData),
      })

      if (!response.ok) throw new Error('Unable to add supplier.')

      await loadSuppliers()
      resetSupplierForm()
      alert('Supplier added successfully!')
    } catch (error) {
      console.error('Add supplier error:', error)
      alert('Could not add supplier. Please check the backend.')
    } finally {
      setSupplierLoading(false)
    }
  }

  function handleEditSupplier(supplier) {
    setSupplierName(supplier.supplierName || '')
    setContactPerson(supplier.contactPerson || '')
    setSupplierPhone(supplier.phone || '')
    setSupplierEmail(supplier.email || '')
    setSupplierAddress(supplier.address || '')
    setEditSupplierId(supplier.id)
    setShowSupplierForm(true)
  }

  async function handleUpdateSupplier(event) {
    event.preventDefault()
    if (!validateSupplier()) return

    setSupplierLoading(true)

    const supplierData = {
      supplierName: supplierName.trim(),
      contactPerson: contactPerson.trim(),
      phone: supplierPhone.trim(),
      email: supplierEmail.trim(),
      address: supplierAddress.trim(),
    }

    try {
      const response = await fetch(`${SUPPLIER_API_URL}/${editSupplierId}`, {
        method: 'PUT',
        headers: {
          ...getAuthHeaders(),
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(supplierData),
      })

      if (!response.ok) throw new Error('Unable to update supplier.')

      await loadSuppliers()
      resetSupplierForm()
      alert('Supplier updated successfully!')
    } catch (error) {
      console.error('Update supplier error:', error)
      alert('Could not update supplier. Please check the backend.')
    } finally {
      setSupplierLoading(false)
    }
  }

  async function handleDeleteSupplier(supplier) {
    const confirmDelete = window.confirm(
      `Are you sure you want to delete ${supplier.supplierName}?`
    )

    if (!confirmDelete) return

    try {
      const response = await fetch(`${SUPPLIER_API_URL}/${supplier.id}`, {
        method: 'DELETE',
        headers: getAuthHeaders(),
      })

      if (!response.ok) throw new Error('Unable to delete supplier.')

      await loadSuppliers()
      if (editSupplierId === supplier.id) resetSupplierForm()

      alert('Supplier deleted successfully!')
    } catch (error) {
      console.error('Delete supplier error:', error)
      alert('Could not delete supplier. Please check the backend.')
    }
  }

  // Purchase form
  function resetPurchaseForm() {
    setSelectedSupplierId('')
    setSelectedMedicineId('')
    setInvoiceNumber('')
    setPurchaseDate(todayString)
    setPurchaseQuantity('')
    setUnitPrice('')
    setEditPurchaseId(null)
    setShowPurchaseForm(false)
  }

  function openPurchaseForm() {
    resetPurchaseForm()
    setPurchaseDate(todayString)
    setShowPurchaseForm(true)
  }

  function handleMedicineSelection(value) {
    setSelectedMedicineId(value)

    const medicine = medicines.find(
      (item) => String(item.id) === String(value)
    )

    if (medicine) {
      setUnitPrice(String(medicine.price ?? ''))
    } else {
      setUnitPrice('')
    }
  }

  const calculatedTotal =
    Number(purchaseQuantity || 0) * Number(unitPrice || 0)

  function validatePurchase() {
    if (
      !selectedSupplierId ||
      !selectedMedicineId ||
      !invoiceNumber.trim() ||
      !purchaseDate ||
      purchaseQuantity === '' ||
      unitPrice === ''
    ) {
      alert('Please enter all purchase details.')
      return false
    }

    if (Number(purchaseQuantity) <= 0 || Number(unitPrice) < 0) {
      alert('Quantity must be greater than zero and price cannot be negative.')
      return false
    }

    if (purchaseDate > todayString) {
      alert('Purchase date cannot be in the future.')
      return false
    }

    return true
  }

  function getPurchasePayload() {
    const supplier = suppliers.find(
      (item) => String(item.id) === String(selectedSupplierId)
    )

    const medicine = medicines.find(
      (item) => String(item.id) === String(selectedMedicineId)
    )

    return {
      supplierId: Number(selectedSupplierId),
      supplierName: supplier?.supplierName || '',
      medicineId: Number(selectedMedicineId),
      medicineName: medicine?.medicineName || medicine?.name || '',
      invoiceNumber: invoiceNumber.trim(),
      purchaseDate,
      quantity: Number(purchaseQuantity),
      unitPrice: Number(unitPrice),
      totalAmount: Number(calculatedTotal.toFixed(2)),
    }
  }

  async function handleAddPurchase(event) {
    event.preventDefault()
    if (!validatePurchase()) return

    setPurchaseLoading(true)

    try {
      const response = await fetch(PURCHASE_API_URL, {
        method: 'POST',
        headers: {
          ...getAuthHeaders(),
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(getPurchasePayload()),
      })

      if (!response.ok) throw new Error('Unable to save purchase.')

      await loadPurchases()
      await loadMedicines()
      await loadAlerts()
      resetPurchaseForm()
      alert('Purchase added successfully!')
    } catch (error) {
      console.error('Add purchase error:', error)
      alert('Could not add purchase. Please check the backend.')
    } finally {
      setPurchaseLoading(false)
    }
  }

  function handleEditPurchase(purchase) {
    setSelectedSupplierId(String(purchase.supplierId ?? ''))
    setSelectedMedicineId(String(purchase.medicineId ?? ''))
    setInvoiceNumber(purchase.invoiceNumber || '')
    setPurchaseDate(purchase.purchaseDate || '')
    setPurchaseQuantity(String(purchase.quantity ?? ''))
    setUnitPrice(String(purchase.unitPrice ?? ''))
    setEditPurchaseId(purchase.id)
    setShowPurchaseForm(true)
  }

  async function handleUpdatePurchase(event) {
    event.preventDefault()
    if (!validatePurchase()) return

    setPurchaseLoading(true)

    try {
      const response = await fetch(`${PURCHASE_API_URL}/${editPurchaseId}`, {
        method: 'PUT',
        headers: {
          ...getAuthHeaders(),
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(getPurchasePayload()),
      })

      if (!response.ok) throw new Error('Unable to update purchase.')

      await loadPurchases()
      await loadMedicines()
      await loadAlerts()
      resetPurchaseForm()
      alert('Purchase updated successfully!')
    } catch (error) {
      console.error('Update purchase error:', error)
      alert('Could not update purchase. Please check the backend.')
    } finally {
      setPurchaseLoading(false)
    }
  }

  async function handleDeletePurchase(purchase) {
    const confirmDelete = window.confirm(
      `Are you sure you want to delete invoice ${purchase.invoiceNumber}?`
    )

    if (!confirmDelete) return

    try {
      const response = await fetch(`${PURCHASE_API_URL}/${purchase.id}`, {
        method: 'DELETE',
        headers: getAuthHeaders(),
      })

      if (!response.ok) throw new Error('Unable to delete purchase.')

      await loadPurchases()
      await loadMedicines()
      await loadAlerts()

      if (editPurchaseId === purchase.id) resetPurchaseForm()

      alert('Purchase deleted successfully!')
    } catch (error) {
      console.error('Delete purchase error:', error)
      alert('Could not delete purchase. Please check the backend.')
    }
  }

  // Medicine table
  function renderMedicineTable(
    showActions = false,
    limit = medicines.length,
    canDelete = false
  ) {
    const displayedMedicines = medicines.slice(0, limit)

    return (
      <div className="table-wrapper">
        <table>
          <thead>
            <tr>
              <th>Medicine Name</th>
              <th>Category</th>
              <th>Batch Number</th>
              <th>Stock</th>
              <th>Manufacturing Date</th>
              <th>Expiry Date</th>
              <th>Status</th>
              {showActions && <th>Action</th>}
            </tr>
          </thead>
          <tbody>
            {displayedMedicines.length === 0 ? (
              <tr>
                <td colSpan={showActions ? 8 : 7}>No medicines available.</td>
              </tr>
            ) : (
              displayedMedicines.map((medicine) => {
                const status = getInventoryStatus(medicine)

                return (
                  <tr key={medicine.id}>
                    <td>{medicine.name}</td>
                    <td>{medicine.category}</td>
                    <td>{medicine.batchNumber || 'Not added'}</td>
                    <td>{medicine.quantity}</td>
                    <td>{formatDate(medicine.manufacturingDate)}</td>
                    <td>{formatDate(medicine.expiry)}</td>
                    <td>
                      <span className={`status ${getStatusClass(status)}`}>
                        {status}
                      </span>
                    </td>
                    {showActions && (
                      <td>
                        <div className="action-buttons">
                          <button
                            className="edit-button"
                            onClick={() => handleEditMedicine(medicine)}
                          >
                            Edit
                          </button>
                          {canDelete && (
                            <button
                              className="delete-button"
                              onClick={() => handleDeleteMedicine(medicine)}
                            >
                              Delete
                            </button>
                          )}
                        </div>
                      </td>
                    )}
                  </tr>
                )
              })
            )}
          </tbody>
        </table>
      </div>
    )
  }

  // Inventory table
  function renderInventoryTable() {
    return (
      <div className="table-wrapper">
        <table>
          <thead>
            <tr>
              <th>Medicine Name</th>
              <th>Category</th>
              <th>Batch Number</th>
              <th>Quantity</th>
              <th>Manufacturing Date</th>
              <th>Expiry Date</th>
              <th>Days Remaining</th>
              <th>Stock Status</th>
            </tr>
          </thead>
          <tbody>
            {medicines.length === 0 ? (
              <tr>
                <td colSpan="8">No inventory records available.</td>
              </tr>
            ) : (
              medicines.map((medicine) => {
                const days = getDaysUntilExpiry(medicine.expiry)
                const status = getInventoryStatus(medicine)

                return (
                  <tr key={medicine.id}>
                    <td>{medicine.name}</td>
                    <td>{medicine.category}</td>
                    <td>{medicine.batchNumber || 'Not added'}</td>
                    <td>{medicine.quantity}</td>
                    <td>{formatDate(medicine.manufacturingDate)}</td>
                    <td>{formatDate(medicine.expiry)}</td>
                    <td>
                      {days === null
                        ? 'Not available'
                        : days < 0
                          ? `${Math.abs(days)} days overdue`
                          : `${days} days`}
                    </td>
                    <td>
                      <span className={`status ${getStatusClass(status)}`}>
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
    )
  }

  // Supplier table
  function renderSupplierTable(showActions = false, canDelete = false) {
    return (
      <div className="table-wrapper">
        <table>
          <thead>
            <tr>
              <th>ID</th>
              <th>Supplier Name</th>
              <th>Contact Person</th>
              <th>Phone</th>
              <th>Email</th>
              <th>Address</th>
              {showActions && <th>Actions</th>}
            </tr>
          </thead>
          <tbody>
            {suppliers.length === 0 ? (
              <tr>
                <td colSpan="7">No suppliers available.</td>
              </tr>
            ) : (
              suppliers.map((supplier) => (
                <tr key={supplier.id}>
                  <td>{supplier.id}</td>
                  <td>{supplier.supplierName}</td>
                  <td>{supplier.contactPerson}</td>
                  <td>{supplier.phone}</td>
                  <td>{supplier.email}</td>
                  <td>{supplier.address}</td>
                  {showActions && (
                    <td>
                      <div className="action-buttons">
                        <button
                          className="edit-button"
                          onClick={() => handleEditSupplier(supplier)}
                        >
                          Edit
                        </button>
                        {canDelete && (
                          <button
                            className="delete-button"
                            onClick={() => handleDeleteSupplier(supplier)}
                          >
                            Delete
                          </button>
                        )}
                      </div>
                    </td>
                  )}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    )
  }

  // Purchase table
  function renderPurchaseTable(showActions = false, canDelete = false) {
    return (
      <div className="table-wrapper">
        <table>
          <thead>
            <tr>
              <th>ID</th>
              <th>Invoice Number</th>
              <th>Purchase Date</th>
              <th>Supplier</th>
              <th>Medicine</th>
              <th>Quantity</th>
              <th>Unit Price</th>
              <th>Total Amount</th>
              {showActions && <th>Actions</th>}
            </tr>
          </thead>
          <tbody>
            {purchases.length === 0 ? (
              <tr>
                <td colSpan={showActions ? 9 : 8}>No purchase records available.</td>
              </tr>
            ) : (
              purchases.map((purchase) => (
                <tr key={purchase.id}>
                  <td>{purchase.id}</td>
                  <td>{purchase.invoiceNumber}</td>
                  <td>{formatDate(purchase.purchaseDate)}</td>
                  <td>{purchase.supplierName}</td>
                  <td>{purchase.medicineName}</td>
                  <td>{purchase.quantity}</td>
                  <td>{formatCurrency(purchase.unitPrice)}</td>
                  <td>{formatCurrency(purchase.totalAmount)}</td>
                  {showActions && (
                    <td>
                      <div className="action-buttons">
                        <button
                          className="edit-button"
                          onClick={() => handleEditPurchase(purchase)}
                        >
                          Edit
                        </button>
                        {canDelete && (
                          <button
                            className="delete-button"
                            onClick={() => handleDeletePurchase(purchase)}
                          >
                            Delete
                          </button>
                        )}
                      </div>
                    </td>
                  )}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    )
  }

  // Dashboard backend alert display
  function renderDashboardAlerts() {
    return (
      <div className="panel">
        <div className="panel-heading">
          <div>
            <h3>Stock Alerts</h3>
            <p>Live alerts received from the backend</p>
          </div>
          <button className="view-button" onClick={loadAlerts}>
            Refresh Alerts
          </button>
        </div>

        {alertLoading ? (
          <p className="empty-alert">Loading alerts...</p>
        ) : alerts.length === 0 ? (
          <p className="empty-alert">No stock alerts at the moment.</p>
        ) : (
          alerts.map((item, index) => (
            <div className="alert-item" key={`${item.type}-${item.medicineName}-${index}`}>
              <span className="alert-symbol">
                {item.type === 'LOW_STOCK'
                  ? '⚠️'
                  : item.type === 'EXPIRED'
                    ? '🚫'
                    : '⏰'}
              </span>
              <div>
                <strong>
                  {item.type === 'LOW_STOCK'
                    ? 'Low Stock Alert'
                    : item.type === 'EXPIRED'
                      ? 'Expired Medicine'
                      : 'Expiry Alert'}
                </strong>
                <p>{item.message}</p>
                {item.type === 'LOW_STOCK' && (
                  <p>Available quantity: {item.quantity} units</p>
                )}
                {item.expiryDate && (
                  <p>Expiry Date: {formatDate(item.expiryDate)}</p>
                )}
              </div>
            </div>
          ))
        )}
      </div>
    )
  }

  // Show Reset Password Page before Login
  if (window.location.pathname === '/reset-password') {
    return <ResetPassword />
  }

  // Show Login Page before Dashboard
  if (!currentUser) {
    return <Login onLogin={setCurrentUser} />
  }

  return (
    <div className="app-container">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-icon">✚</div>
          <div>
            <h2>SmartPharma</h2>
            <p>Management System</p>
          </div>
        </div>

        <p className="menu-heading">MAIN MENU</p>

        <nav>
          {visibleMenuItems.map((item) => (
            <button
              key={item.name}
              className={`menu-item ${activePage === item.name ? 'active' : ''}`}
              onClick={() => {
                setActivePage(item.name)
                resetForm()
                resetSupplierForm()
                resetPurchaseForm()
              }}
            >
              <span>{item.icon}</span>
              {item.name}
            </button>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <p>Smart Pharmacy</p>
          <small>Management System</small>
        </div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <div>
            <h2>{activePage}</h2>
            <p>Welcome back! Here's what's happening in your pharmacy.</p>
          </div>

          <div className="profile">
            <span className="notification">🔔</span>
            <div className="avatar">
              {currentUser.fullName?.charAt(0)?.toUpperCase() || 'U'}
            </div>
            <div>
              <strong>{currentUser.fullName || currentUser.email}</strong>
              <small>
                {currentUser.role === 'ADMIN'
                  ? 'Administrator'
                  : currentUser.role === 'PHARMACIST'
                    ? 'Pharmacist'
                    : 'Staff'}
              </small>
            </div>
            <button className="cancel-button" onClick={handleLogout}>
              Logout
            </button>
          </div>
        </header>

        {/* DASHBOARD */}
        {activePage === 'Dashboard' ? (
          <>
            <section className="welcome-section">
              <div>
                <h1>
                  Good Morning, {currentUser.fullName || currentUser.email}! 👋
                </h1>
                <p>Here's what's happening in your pharmacy today.</p>
              </div>
              <div className="date">🗓️ {formattedToday}</div>
            </section>

            <section className="stats-grid">
              <div className="stat-card">
                <div className="stat-icon blue">💊</div>
                <p>Total Medicines</p>
                <h2>{medicines.length.toLocaleString()}</h2>
                <small>Registered medicines</small>
              </div>

              <div className="stat-card">
                <div className="stat-icon green">📦</div>
                <p>Total Stock Units</p>
                <h2>{totalStock.toLocaleString()}</h2>
                <small>Across all medicines</small>
              </div>

              <div className="stat-card">
                <div className="stat-icon orange">⚠️</div>
                <p>Low Stock Items</p>
                <h2>{lowStockMedicines.length}</h2>
                <small>Need restocking</small>
              </div>

              <div className="stat-card">
                <div className="stat-icon red">⏰</div>
                <p>Expiring Soon</p>
                <h2>{expiringMedicines.length}</h2>
                <small>Within next 30 days</small>
              </div>
            </section>

            <section className="content-grid">
              <div className="panel">
                <div className="panel-heading">
                  <div>
                    <h3>Recent Medicines</h3>
                    <p>Overview of medicine stock</p>
                  </div>
                  <button
                    className="view-button"
                    onClick={() => setActivePage('Medicines')}
                  >
                    View All
                  </button>
                </div>
                {renderMedicineTable(false, 5)}
              </div>

              {renderDashboardAlerts()}
            </section>
          </>

        /* MEDICINES */
        ) : activePage === 'Medicines' ? (
          <section className="panel medicine-panel">
            <div className="panel-heading">
              <div>
                <h3>Medicine Management</h3>
                <p>View and manage your medicines</p>
              </div>
              {canManageMedicines && (
                <button className="add-button" onClick={openAddForm}>
                  + Add Medicine
                </button>
              )}
            </div>

            {canManageMedicines && showForm && (
              <form
                className="medicine-form"
                onSubmit={
                  editId === null
                    ? handleAddMedicine
                    : handleUpdateMedicine
                }
              >
                <h3>
                  {editId === null ? 'Add New Medicine' : 'Edit Medicine'}
                </h3>

                <div className="form-grid">
                  <div className="form-group">
                    <label>Medicine Name</label>
                    <input
                      type="text"
                      placeholder="Enter medicine name"
                      value={medicineName}
                      onChange={(event) => setMedicineName(event.target.value)}
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label>Category</label>
                    <select
                      value={category}
                      onChange={(event) => setCategory(event.target.value)}
                    >
                      <option value="Tablet">Tablet</option>
                      <option value="Capsule">Capsule</option>
                      <option value="Syrup">Syrup</option>
                      <option value="Injection">Injection</option>
                      <option value="Ointment">Ointment</option>
                      <option value="Other">Other</option>
                    </select>
                  </div>

                  <div className="form-group">
                    <label>Batch Number</label>
                    <input
                      type="text"
                      placeholder="Enter batch number"
                      value={batchNumber}
                      onChange={(event) => setBatchNumber(event.target.value)}
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label>Quantity</label>
                    <input
                      type="number"
                      min="0"
                      placeholder="Enter quantity"
                      value={quantity}
                      onChange={(event) => setQuantity(event.target.value)}
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label>Manufacturing Date</label>
                    <input
                      type="date"
                      value={manufacturingDate}
                      onChange={(event) => setManufacturingDate(event.target.value)}
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label>Expiry Date</label>
                    <input
                      type="date"
                      min={manufacturingDate || undefined}
                      value={expiry}
                      onChange={(event) => setExpiry(event.target.value)}
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label>Price (₹)</label>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      placeholder="Enter price"
                      value={price}
                      onChange={(event) => setPrice(event.target.value)}
                      required
                    />
                  </div>
                </div>

                <div className="form-buttons">
                  <button
                    type="submit"
                    className="add-button"
                    disabled={loading}
                  >
                    {loading
                      ? 'Please wait...'
                      : editId === null
                        ? 'Add Medicine'
                        : 'Update Medicine'}
                  </button>
                  <button
                    type="button"
                    className="cancel-button"
                    onClick={resetForm}
                    disabled={loading}
                  >
                    Cancel
                  </button>
                </div>
              </form>
            )}

            {renderMedicineTable(canManageMedicines, medicines.length, isAdmin)}
          </section>

        /* INVENTORY */
        ) : activePage === 'Inventory' ? (
          <>
            <section className="welcome-section">
              <div>
                <h1>Inventory Overview 📦</h1>
                <p>Monitor your pharmacy stock and medicine expiry details.</p>
              </div>
              <div className="date">🗓️ {formattedToday}</div>
            </section>

            <section className="stats-grid">
              <div className="stat-card">
                <div className="stat-icon blue">📦</div>
                <p>Total Stock Units</p>
                <h2>{totalStock.toLocaleString()}</h2>
                <small>Across all medicine batches</small>
              </div>

              <div className="stat-card">
                <div className="stat-icon orange">⚠️</div>
                <p>Low Stock Medicines</p>
                <h2>{lowStockMedicines.length}</h2>
                <small>Below {LOW_STOCK_LIMIT} units</small>
              </div>

              <div className="stat-card">
                <div className="stat-icon red">🚫</div>
                <p>Expired Medicines</p>
                <h2>{expiredMedicines.length}</h2>
                <small>Expiry date has passed</small>
              </div>

              <div className="stat-card">
                <div className="stat-icon green">⏰</div>
                <p>Expiring Soon</p>
                <h2>{expiringMedicines.length}</h2>
                <small>Within the next 30 days</small>
              </div>
            </section>

            <section className="panel inventory-panel">
              <div className="panel-heading">
                <div>
                  <h3>Inventory Stock Details</h3>
                  <p>Batch-wise stock, manufacturing and expiry information</p>
                </div>
                <button className="view-button" onClick={loadMedicines}>
                  Refresh Stock
                </button>
              </div>
              {renderInventoryTable()}
            </section>

            <section className="content-grid inventory-alert-grid">
              <div className="panel">
                <div className="panel-heading">
                  <div>
                    <h3>Low Stock Alerts</h3>
                    <p>Medicines that need restocking</p>
                  </div>
                </div>

                {lowStockMedicines.length === 0 ? (
                  <p className="empty-alert">No low stock medicines.</p>
                ) : (
                  lowStockMedicines.map((medicine) => (
                    <div className="alert-item" key={medicine.id}>
                      <span className="alert-symbol">⚠️</span>
                      <div>
                        <strong>{medicine.name}</strong>
                        <p>Only {medicine.quantity} units available.</p>
                      </div>
                    </div>
                  ))
                )}
              </div>

              <div className="panel">
                <div className="panel-heading">
                  <div>
                    <h3>Expiry Alerts</h3>
                    <p>Expired and soon-to-expire medicines</p>
                  </div>
                </div>

                {expiredMedicines.length === 0 &&
                expiringMedicines.length === 0 ? (
                  <p className="empty-alert">No expiry alerts at the moment.</p>
                ) : (
                  <>
                    {expiredMedicines.map((medicine) => (
                      <div
                        className="alert-item"
                        key={`inventory-expired-${medicine.id}`}
                      >
                        <span className="alert-symbol">🚫</span>
                        <div>
                          <strong>Expired: {medicine.name}</strong>
                          <p>Expired on {formatDate(medicine.expiry)}.</p>
                        </div>
                      </div>
                    ))}

                    {expiringMedicines.map((medicine) => (
                      <div
                        className="alert-item"
                        key={`inventory-expiring-${medicine.id}`}
                      >
                        <span className="alert-symbol">⏰</span>
                        <div>
                          <strong>{medicine.name}</strong>
                          <p>Expires on {formatDate(medicine.expiry)}.</p>
                        </div>
                      </div>
                    ))}
                  </>
                )}
              </div>
            </section>
          </>

        /* SUPPLIERS */
        ) : activePage === 'Suppliers' ? (
          <section className="panel medicine-panel">
            <div className="panel-heading">
              <div>
                <h3>Supplier Management</h3>
                <p>Add, view and manage your pharmacy suppliers</p>
              </div>
              {canManageSuppliers && (
                <button
                  className="add-button"
                  onClick={() => {
                    resetSupplierForm()
                    setShowSupplierForm(true)
                  }}
                >
                  + Add Supplier
                </button>
              )}
            </div>

            <section className="stats-grid">
              <div className="stat-card">
                <div className="stat-icon blue">🚚</div>
                <p>Total Suppliers</p>
                <h2>{suppliers.length}</h2>
                <small>Registered suppliers</small>
              </div>
            </section>

            {canManageSuppliers && showSupplierForm && (
              <form
                className="medicine-form"
                onSubmit={
                  editSupplierId === null
                    ? handleAddSupplier
                    : handleUpdateSupplier
                }
              >
                <h3>
                  {editSupplierId === null
                    ? 'Add New Supplier'
                    : 'Edit Supplier'}
                </h3>

                <div className="form-grid">
                  <div className="form-group">
                    <label>Supplier Name</label>
                    <input
                      type="text"
                      placeholder="Enter supplier name"
                      value={supplierName}
                      onChange={(event) => setSupplierName(event.target.value)}
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label>Contact Person</label>
                    <input
                      type="text"
                      placeholder="Enter contact person"
                      value={contactPerson}
                      onChange={(event) => setContactPerson(event.target.value)}
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label>Phone Number</label>
                    <input
                      type="tel"
                      maxLength="10"
                      placeholder="Enter 10-digit phone number"
                      value={supplierPhone}
                      onChange={(event) => setSupplierPhone(event.target.value)}
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label>Email</label>
                    <input
                      type="email"
                      placeholder="Enter email address"
                      value={supplierEmail}
                      onChange={(event) => setSupplierEmail(event.target.value)}
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label>Address</label>
                    <input
                      type="text"
                      placeholder="Enter supplier address"
                      value={supplierAddress}
                      onChange={(event) => setSupplierAddress(event.target.value)}
                      required
                    />
                  </div>
                </div>

                <div className="form-buttons">
                  <button
                    type="submit"
                    className="add-button"
                    disabled={supplierLoading}
                  >
                    {supplierLoading
                      ? 'Please wait...'
                      : editSupplierId === null
                        ? 'Add Supplier'
                        : 'Update Supplier'}
                  </button>
                  <button
                    type="button"
                    className="cancel-button"
                    onClick={resetSupplierForm}
                    disabled={supplierLoading}
                  >
                    Cancel
                  </button>
                </div>
              </form>
            )}

            {renderSupplierTable(canManageSuppliers, isAdmin)}
          </section>

        /* PURCHASES */
        ) : activePage === 'Purchases' ? (
          <section className="panel medicine-panel">
            <div className="panel-heading">
              <div>
                <h3>Purchase Management</h3>
                <p>Record and manage medicine purchases from suppliers</p>
              </div>
              {canManagePurchases && (
                <button className="add-button" onClick={openPurchaseForm}>
                  + Add Purchase
                </button>
              )}
            </div>

            <section className="stats-grid">
              <div className="stat-card">
                <div className="stat-icon blue">🛒</div>
                <p>Total Purchases</p>
                <h2>{purchases.length}</h2>
                <small>Purchase records</small>
              </div>

              <div className="stat-card">
                <div className="stat-icon green">💰</div>
                <p>Total Purchase Amount</p>
                <h2>
                  {formatCurrency(
                    purchases.reduce(
                      (total, purchase) =>
                        total + Number(purchase.totalAmount || 0),
                      0
                    )
                  )}
                </h2>
                <small>All recorded purchases</small>
              </div>
            </section>

            {canManagePurchases && showPurchaseForm && (
              <form
                className="medicine-form"
                onSubmit={
                  editPurchaseId === null
                    ? handleAddPurchase
                    : handleUpdatePurchase
                }
              >
                <h3>
                  {editPurchaseId === null
                    ? 'Add New Purchase'
                    : 'Edit Purchase'}
                </h3>

                <div className="form-grid">
                  <div className="form-group">
                    <label>Supplier</label>
                    <select
                      value={selectedSupplierId}
                      onChange={(event) =>
                        setSelectedSupplierId(event.target.value)
                      }
                      required
                    >
                      <option value="">Select Supplier</option>
                      {suppliers.map((supplier) => (
                        <option key={supplier.id} value={supplier.id}>
                          {supplier.supplierName}
                        </option>
                      ))}
                    </select>
                    {suppliers.length === 0 && (
                      <small>
                        Please add a supplier before recording a purchase.
                      </small>
                    )}
                  </div>

                  <div className="form-group">
                    <label>Medicine</label>
                    <select
                      value={selectedMedicineId}
                      onChange={(event) =>
                        handleMedicineSelection(event.target.value)
                      }
                      required
                    >
                      <option value="">Select Medicine</option>
                      {medicines.map((medicine) => (
                        <option key={medicine.id} value={medicine.id}>
                          {medicine.medicineName || medicine.name}
                        </option>
                      ))}
                    </select>
                    {medicines.length === 0 && (
                      <small>
                        Please add a medicine before recording a purchase.
                      </small>
                    )}
                  </div>

                  <div className="form-group">
                    <label>Invoice Number</label>
                    <input
                      type="text"
                      placeholder="Enter invoice number"
                      value={invoiceNumber}
                      onChange={(event) => setInvoiceNumber(event.target.value)}
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label>Purchase Date</label>
                    <input
                      type="date"
                      max={todayString}
                      value={purchaseDate}
                      onChange={(event) => setPurchaseDate(event.target.value)}
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label>Quantity</label>
                    <input
                      type="number"
                      min="1"
                      placeholder="Enter quantity"
                      value={purchaseQuantity}
                      onChange={(event) =>
                        setPurchaseQuantity(event.target.value)
                      }
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label>Unit Price (₹)</label>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      placeholder="Enter unit price"
                      value={unitPrice}
                      onChange={(event) => setUnitPrice(event.target.value)}
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label>Total Amount (₹)</label>
                    <input
                      type="text"
                      value={formatCurrency(calculatedTotal)}
                      readOnly
                    />
                  </div>
                </div>

                <div className="form-buttons">
                  <button
                    type="submit"
                    className="add-button"
                    disabled={
                      purchaseLoading ||
                      suppliers.length === 0 ||
                      medicines.length === 0
                    }
                  >
                    {purchaseLoading
                      ? 'Please wait...'
                      : editPurchaseId === null
                        ? 'Save Purchase'
                        : 'Update Purchase'}
                  </button>

                  <button
                    type="button"
                    className="cancel-button"
                    onClick={resetPurchaseForm}
                    disabled={purchaseLoading}
                  >
                    Cancel
                  </button>
                </div>
              </form>
            )}

            {renderPurchaseTable(canManagePurchases, isAdmin)}
          </section>

                /* SALES & BILLING */
        ) : activePage === 'Sales & Billing' ? (
          <SalesBilling
            getAuthHeaders={getAuthHeaders}
            currentUser={currentUser}
          />

        /* REPORTS */
        ) : activePage === 'Reports' ? (
          <Reports
            medicines={medicines}
            purchases={purchases}
            getAuthHeaders={getAuthHeaders}
            currentUser={currentUser}
          />

        /* AI MEDICINE SALES ANALYSIS */
        ) : activePage === 'AI Medicine Sales' &&
          (isAdmin || isPharmacist) ? (
          <MedicineSalesAI getAuthHeaders={getAuthHeaders} />

        /* OCR SCANNER */
        ) : activePage === 'OCR Scanner' ? (
          <OCRScanner
            onUseExtractedDetails={handleUseExtractedDetails}
          />

        /* USERS MANAGEMENT */
        ) : activePage === 'Users' && isAdmin ? (
          <UsersManagement getAuthHeaders={getAuthHeaders} />

        /* OTHER MODULES */
        ) : (
          <section className="panel coming-soon">
            <div className="coming-icon">
              {menuItems.find((item) => item.name === activePage)?.icon}
            </div>

            <h2>{activePage}</h2>

            <p>
              The {activePage} module will be developed in the upcoming development stages.
            </p>

            <button
              className="view-button"
              onClick={() => setActivePage('Dashboard')}
            >
              Back to Dashboard
            </button>
          </section>
        )}

        <footer>© 2026 SmartPharma Management System</footer>
      </main>
    </div>
  )
}

export default App