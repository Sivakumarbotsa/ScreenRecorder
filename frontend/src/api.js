import axios from 'axios'
const API_BASE = import.meta.env.VITE_API_BASE || 'http://localhost:5000'

export const uploadRecording = async (file, title) => {
  const form = new FormData()
  form.append('recording', file, file.name)   // ✅ match backend
  if (title) form.append('title', title)
  const res = await axios.post(`${API_BASE}/api/recordings`, form, {
    headers: { 'Content-Type': 'multipart/form-data' }
  })
  return res.data
}

export const listRecordings = async () => {
  const res = await axios.get(`${API_BASE}/api/recordings`)
  return res.data
}
