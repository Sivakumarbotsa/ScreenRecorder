import React, { useEffect, useState } from 'react'
import { listRecordings } from '../api'

export default function RecordingsList() {
  const [list, setList] = useState([])

  useEffect(() => {
    listRecordings().then(setList).catch(console.error)
  }, [])

  return (
    <div>
      <h2>Uploaded Recordings</h2>
      <ul>
        {list.map(r => (
          <li key={r.id}>
            <p><strong>{r.originalname}</strong> - {(r.size/1024/1024).toFixed(2)} MB</p>
            <video controls src={`http://localhost:4000${r.url}`} style={{ width: '300px' }} />
          </li>
        ))}
      </ul>
    </div>
  )
}
