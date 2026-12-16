
import { useEffect, useState } from 'react'

function UsersManagement({ getAuthHeaders }) {
  const API_URL = 'http://localhost:8080/api/auth'

  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')
  const [roleFilter, setRoleFilter] = useState('ALL')
  const [showForm, setShowForm] = useState(false)
  const [saving, setSaving] = useState(false)

  const [form, setForm] = useState({
    fullName: '',
    email: '',
    password: '',
    role: 'STAFF',
  })

  const loadUsers = async () => {
    try {
      setLoading(true)
      setError('')

      const response = await fetch(`${API_URL}/users`, {
        headers: getAuthHeaders(),
      })

      if (!response.ok) {
        throw new Error(
          response.status === 403
            ? 'Only Admin can manage employees.'
            : 'Unable to load employees.'
        )
      }

      const data = await response.json()
      setUsers(data)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadUsers()
  }, [])

  const handleFormChange = (event) => {
    setForm({
      ...form,
      [event.target.name]: event.target.value,
    })
  }

  const createEmployee = async (event) => {
    event.preventDefault()

    try {
      setSaving(true)
      setMessage('')
      setError('')

      const response = await fetch(`${API_URL}/create-employee`, {
        method: 'POST',
        headers: {
          ...getAuthHeaders(),
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(form),
      })

      const data = await response.json().catch(() => null)

      if (!response.ok) {
        throw new Error(data?.message || 'Unable to create employee.')
      }

      setMessage('Employee created successfully!')
      setForm({
        fullName: '',
        email: '',
        password: '',
        role: 'STAFF',
      })
      setShowForm(false)
      await loadUsers()
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  const changeRole = async (user) => {
    if (user.role === 'ADMIN') return

    const newRole =
      user.role === 'STAFF' ? 'PHARMACIST' : 'STAFF'

    const confirmed = window.confirm(
      `Change ${user.fullName}'s role to ${newRole}?`
    )

    if (!confirmed) return

    try {
      setMessage('')
      setError('')

      const response = await fetch(
        `${API_URL}/users/${user.id}/role`,
        {
          method: 'PUT',
          headers: {
            ...getAuthHeaders(),
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ role: newRole }),
        }
      )

      if (!response.ok) {
        throw new Error('Unable to change employee role.')
      }

      setMessage('Employee role updated successfully!')
      await loadUsers()
    } catch (err) {
      setError(err.message)
    }
  }

  const toggleStatus = async (user) => {
    if (user.role === 'ADMIN') return

    const newStatus = !user.active

    const confirmed = window.confirm(
      `${newStatus ? 'Activate' : 'Deactivate'} ${user.fullName}'s account?`
    )

    if (!confirmed) return

    try {
      setMessage('')
      setError('')

      const response = await fetch(
        `${API_URL}/users/${user.id}/status`,
        {
          method: 'PUT',
          headers: {
            ...getAuthHeaders(),
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ active: newStatus }),
        }
      )

      if (!response.ok) {
        throw new Error('Unable to update employee status.')
      }

      setMessage(
        `Employee ${newStatus ? 'activated' : 'deactivated'} successfully!`
      )
      await loadUsers()
    } catch (err) {
      setError(err.message)
    }
  }

  const filteredUsers = users.filter((user) => {
    const matchesSearch =
      user.fullName?.toLowerCase().includes(search.toLowerCase()) ||
      user.email?.toLowerCase().includes(search.toLowerCase())

    const matchesRole =
      roleFilter === 'ALL' || user.role === roleFilter

    return matchesSearch && matchesRole
  })

  const totalUsers = users.length
  const activeUsers = users.filter((user) => user.active).length
  const inactiveUsers = totalUsers - activeUsers

  return (
    <div className="users-management">
      <section className="panel">
        <div className="panel-heading">
          <div>
            <h2>Employee Management</h2>
            <p>Manage pharmacy staff and their access permissions.</p>
          </div>

          <button
            className="add-button"
            onClick={() => setShowForm(!showForm)}
          >
            {showForm ? 'Close Form' : '+ Add Employee'}
          </button>
        </div>

        {message && (
          <p style={{ color: 'green', margin: '12px 0' }}>
            {message}
          </p>
        )}

        {error && (
          <p style={{ color: 'red', margin: '12px 0' }}>
            {error}
          </p>
        )}

        <div className="users-summary">
          <div className="user-summary-card">
            <span>Total Users</span>
            <h2>{totalUsers}</h2>
          </div>

          <div className="user-summary-card">
            <span>Active Users</span>
            <h2>{activeUsers}</h2>
          </div>

          <div className="user-summary-card">
            <span>Inactive Users</span>
            <h2>{inactiveUsers}</h2>
          </div>
        </div>

        {showForm && (
          <form className="medicine-form" onSubmit={createEmployee}>
            <h3>Add New Employee</h3>

            <div className="form-grid">
              <div className="form-group">
                <label>Full Name</label>
                <input
                  name="fullName"
                  value={form.fullName}
                  onChange={handleFormChange}
                  placeholder="Enter full name"
                  required
                />
              </div>

              <div className="form-group">
                <label>Email Address</label>
                <input
                  type="email"
                  name="email"
                  value={form.email}
                  onChange={handleFormChange}
                  placeholder="Enter email address"
                  required
                />
              </div>

              <div className="form-group">
                <label>Password</label>
                <input
                  type="password"
                  name="password"
                  value={form.password}
                  onChange={handleFormChange}
                  placeholder="Create password"
                  minLength="8"
                  required
                />
              </div>

              <div className="form-group">
                <label>Employee Role</label>
                <select
                  name="role"
                  value={form.role}
                  onChange={handleFormChange}
                >
                  <option value="STAFF">STAFF</option>
                  <option value="PHARMACIST">PHARMACIST</option>
                </select>
              </div>
            </div>

            <div className="form-buttons">
              <button
                type="submit"
                className="add-button"
                disabled={saving}
              >
                {saving ? 'Creating...' : 'Create Employee'}
              </button>

              <button
                type="button"
                className="cancel-button"
                onClick={() => setShowForm(false)}
              >
                Cancel
              </button>
            </div>
          </form>
        )}

        <div className="users-filters">
          <input
            type="text"
            placeholder="Search by name or email..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />

          <select
            value={roleFilter}
            onChange={(event) => setRoleFilter(event.target.value)}
          >
            <option value="ALL">All Roles</option>
            <option value="ADMIN">Admin</option>
            <option value="PHARMACIST">Pharmacist</option>
            <option value="STAFF">Staff</option>
          </select>
        </div>

        {loading ? (
          <p>Loading employees...</p>
        ) : (
          <div className="table-wrapper">
            <table>
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Employee Name</th>
                  <th>Email</th>
                  <th>Role</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>

              <tbody>
                {filteredUsers.length === 0 ? (
                  <tr>
                    <td colSpan="6" style={{ textAlign: 'center' }}>
                      No employees found.
                    </td>
                  </tr>
                ) : (
                  filteredUsers.map((user) => (
                    <tr key={user.id}>
                      <td>{user.id}</td>
                      <td>{user.fullName}</td>
                      <td>{user.email}</td>
                      <td>
                        <span className={`role-badge ${user.role.toLowerCase()}`}>
                          {user.role}
                        </span>
                      </td>
                      <td>
                        <span
                          className={`employee-status ${
                            user.active ? 'active' : 'inactive'
                          }`}
                        >
                          {user.active ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      <td>
                        {user.role === 'ADMIN' ? (
                          <span>Protected</span>
                        ) : (
                          <div className="action-buttons">
                            <button
                              className="edit-button"
                              onClick={() => changeRole(user)}
                            >
                              Change Role
                            </button>

                            <button
                              className="delete-button"
                              onClick={() => toggleStatus(user)}
                            >
                              {user.active ? 'Deactivate' : 'Activate'}
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  )
}

export default UsersManagement
