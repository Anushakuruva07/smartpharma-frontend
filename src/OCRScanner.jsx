import { useEffect, useRef, useState } from 'react'
import { createWorker } from 'tesseract.js'
import './OCRScanner.css'

const emptyDetails = {
  medicineName: '',
  category: 'Tablet',
  batchNumber: '',
  manufacturingDate: '',
  expiryDate: '',
  price: '',
}

function normalizeDate(value) {
  if (!value) return ''
  const clean = value.trim().replace(/[.]/g, '/')
  if (/^\d{4}-\d{2}-\d{2}$/.test(clean)) return clean
  const parts = clean.split(/[/-]/)
  if (parts.length !== 3) return ''
  let [day, month, year] = parts
  if (day.length === 4) [year, month, day] = parts
  if (year.length === 2) year = `20${year}`
  if (Number(day) < 1 || Number(day) > 31 || Number(month) < 1 || Number(month) > 12 || year.length !== 4) return ''
  return `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`
}

function extractMedicineDetails(text) {
  const raw = String(text || '').replace(/\r/g, '\n')
  const lines = raw.split('\n').map((line) => line.replace(/[|]/g, ' ').replace(/\s+/g, ' ').trim()).filter(Boolean)
  const batch = raw.match(/(?:BATCH\s*(?:NO\.?|NUMBER)?|B\.?\s*NO\.?|LOT\s*(?:NO\.?|NUMBER)?)\s*[:#.-]?\s*([A-Z0-9][A-Z0-9/-]{2,})/i)
  const mfg = raw.match(/(?:MFG|MFD|MANUFACTUR(?:ING)?\s*DATE)\s*[:.-]?\s*(\d{4}-\d{2}-\d{2}|\d{1,2}[/.\-]\d{1,2}[/.\-]\d{2,4})/i)
  const exp = raw.match(/(?:EXP(?:IRY|IRES)?\s*(?:DATE)?)\s*[:.-]?\s*(\d{4}-\d{2}-\d{2}|\d{1,2}[/.\-]\d{1,2}[/.\-]\d{2,4})/i)
  const mrp = raw.match(/(?:MRP|MAXIMUM\s*RETAIL\s*PRICE|PRICE)\s*[:.-]?\s*(?:RS\.?|INR|₹)?\s*([0-9]{1,7}(?:[,.][0-9]{1,2})?)/i)
    || raw.match(/(?:RS\.?|INR|₹)\s*([0-9]{1,7}(?:[,.][0-9]{1,2})?)/i)

  const ignored = /sample medicine label|batch|mfg|mfd|manufactur|exp\b|expiry|expires|mrp|maximum retail|price|rs\.?\s*\d|\binr\b|for\s+ocr/i
  const nameLine = lines.find((line) => !ignored.test(line) && /[A-Z]{3,}/i.test(line) && line.length <= 75) || ''
  const lower = raw.toLowerCase()
  const category = /\b(syrup|suspension|oral solution)\b/.test(lower) ? 'Syrup'
    : /\b(capsule|cap\.)\b/.test(lower) ? 'Capsule'
    : /\b(injection|injectable|ampoule|vial)\b/.test(lower) ? 'Injection'
    : /\b(ointment|cream|gel)\b/.test(lower) ? 'Ointment'
    : /\b(tablet|tab\.)\b/.test(lower) ? 'Tablet'
    : 'Tablet'

  return {
    medicineName: nameLine,
    category,
    batchNumber: batch ? batch[1].replace(/[^A-Z0-9/-]/gi, '') : '',
    manufacturingDate: mfg ? normalizeDate(mfg[1]) : '',
    expiryDate: exp ? normalizeDate(exp[1]) : '',
    price: mrp ? mrp[1].replace(',', '.') : '',
  }
}

function OCRScanner({ onUseExtractedDetails }) {
  const [image, setImage] = useState('')
  const [recognizedText, setRecognizedText] = useState('')
  const [details, setDetails] = useState(emptyDetails)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [cameraOn, setCameraOn] = useState(false)
  const [cropRect, setCropRect] = useState(null)
  const [dragging, setDragging] = useState(false)
  const [scanProgress, setScanProgress] = useState(0)
  const [confidence, setConfidence] = useState(null)

  const videoRef = useRef(null)
  const streamRef = useRef(null)
  const startPointRef = useRef(null)
  const imageUrlRef = useRef('')

  useEffect(() => () => {
    if (streamRef.current) streamRef.current.getTracks().forEach((track) => track.stop())
    if (imageUrlRef.current.startsWith('blob:')) URL.revokeObjectURL(imageUrlRef.current)
  }, [])

  const resetResults = () => {
    setRecognizedText('')
    setDetails(emptyDetails)
    setConfidence(null)
    setScanProgress(0)
    setError('')
  }

  const setSelectedImage = (nextImage) => {
    if (imageUrlRef.current.startsWith('blob:')) URL.revokeObjectURL(imageUrlRef.current)
    imageUrlRef.current = nextImage
    setImage(nextImage)
    setCropRect(null)
    resetResults()
  }

  const handleImageUpload = (event) => {
    const file = event.target.files?.[0]
    if (!file) return
    if (!file.type.startsWith('image/')) {
      setError('Please select a valid image file.')
      return
    }
    if (file.size > 15 * 1024 * 1024) {
      setError('Image is larger than 15 MB. Please choose a smaller image.')
      return
    }
    setSelectedImage(URL.createObjectURL(file))
    event.target.value = ''
  }

  const startCamera = async () => {
    try {
      setError('')
      if (!navigator.mediaDevices?.getUserMedia) throw new Error('Camera is not supported in this browser.')
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' } }, audio: false })
      streamRef.current = stream
      if (videoRef.current) {
        videoRef.current.srcObject = stream
        await videoRef.current.play()
        setCameraOn(true)
      }
    } catch (err) {
      if (streamRef.current) streamRef.current.getTracks().forEach((track) => track.stop())
      streamRef.current = null
      setCameraOn(false)
      setError(err.message || 'Camera access failed. Please allow camera permission.')
    }
  }

  const stopCamera = () => {
    if (streamRef.current) streamRef.current.getTracks().forEach((track) => track.stop())
    streamRef.current = null
    if (videoRef.current) {
      videoRef.current.pause()
      videoRef.current.srcObject = null
    }
    setCameraOn(false)
  }

  const capturePhoto = () => {
    const video = videoRef.current
    if (!video?.videoWidth) {
      setError('Camera is not ready yet. Please wait and try again.')
      return
    }
    const canvas = document.createElement('canvas')
    canvas.width = video.videoWidth
    canvas.height = video.videoHeight
    const context = canvas.getContext('2d')
    if (!context) return setError('Could not capture the camera image.')
    context.drawImage(video, 0, 0)
    setSelectedImage(canvas.toDataURL('image/jpeg', 0.95))
    stopCamera()
  }

  const getPoint = (event) => {
    const rect = event.currentTarget.getBoundingClientRect()
    return {
      x: Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width)),
      y: Math.max(0, Math.min(1, (event.clientY - rect.top) / rect.height)),
    }
  }

  const handleCropStart = (event) => {
    if (!image || loading) return
    event.preventDefault()
    event.currentTarget.setPointerCapture(event.pointerId)
    const point = getPoint(event)
    startPointRef.current = point
    setCropRect({ x: point.x, y: point.y, width: 0, height: 0 })
    setDragging(true)
  }

  const handleCropMove = (event) => {
    if (!dragging || !startPointRef.current) return
    const point = getPoint(event)
    const start = startPointRef.current
    setCropRect({
      x: Math.min(start.x, point.x),
      y: Math.min(start.y, point.y),
      width: Math.abs(point.x - start.x),
      height: Math.abs(point.y - start.y),
    })
  }

  const handleCropEnd = () => {
    setDragging(false)
    startPointRef.current = null
  }

  const clearCrop = () => setCropRect(null)

  const loadSourceImage = () => new Promise((resolve, reject) => {
    const source = new Image()
    source.onload = () => resolve(source)
    source.onerror = reject
    source.src = image
  })

  const prepareImageVariants = async () => {
    const source = await loadSourceImage()
    const validCrop = cropRect && cropRect.width > 0.02 && cropRect.height > 0.02
    const sx = validCrop ? Math.round(cropRect.x * source.naturalWidth) : 0
    const sy = validCrop ? Math.round(cropRect.y * source.naturalHeight) : 0
    const sw = validCrop ? Math.round(cropRect.width * source.naturalWidth) : source.naturalWidth
    const sh = validCrop ? Math.round(cropRect.height * source.naturalHeight) : source.naturalHeight
    const scale = Math.min(3, Math.max(2, 2200 / Math.max(sw, sh)))
    const base = document.createElement('canvas')
    base.width = Math.max(1, Math.round(sw * scale))
    base.height = Math.max(1, Math.round(sh * scale))
    const ctx = base.getContext('2d')
    if (!ctx) throw new Error('Image processing is not supported by this browser.')
    ctx.filter = 'grayscale(1) contrast(1.45)'
    ctx.drawImage(source, sx, sy, sw, sh, 0, 0, base.width, base.height)

    const threshold = document.createElement('canvas')
    threshold.width = base.width
    threshold.height = base.height
    const tctx = threshold.getContext('2d')
    tctx.drawImage(base, 0, 0)
    const pixels = tctx.getImageData(0, 0, threshold.width, threshold.height)
    for (let i = 0; i < pixels.data.length; i += 4) {
      const value = pixels.data[i] > 165 ? 255 : 0
      pixels.data[i] = value
      pixels.data[i + 1] = value
      pixels.data[i + 2] = value
    }
    tctx.putImageData(pixels, 0, 0)
    return [base, threshold]
  }

  const scanImage = async () => {
    if (!image) return setError('Upload an image or capture a photo first.')
    if (cropRect && (cropRect.width <= 0.02 || cropRect.height <= 0.02)) return setError('The selected crop is too small. Select a larger label area or clear the crop.')

    setLoading(true)
    setError('')
    resetResults()
    let worker
    try {
      const variants = await prepareImageVariants()
      worker = await createWorker('eng', 1, {
        logger: (message) => {
          if (message.status === 'recognizing text' && Number.isFinite(message.progress)) {
            setScanProgress(Math.round(message.progress * 100))
          }
        },
      })
      await worker.setParameters({ preserve_interword_spaces: '1' })

      let best = null
      const modes = ['6', '11']
      let completed = 0
      for (const canvas of variants) {
        for (const mode of modes) {
          await worker.setParameters({ tessedit_pageseg_mode: mode, preserve_interword_spaces: '1' })
          const result = await worker.recognize(canvas)
          const candidateText = result.data.text.trim()
          const candidateConfidence = Number(result.data.confidence || 0)
          const hasUsefulFields = /batch|mfg|mfd|exp|mrp|price|rs\.?|₹/i.test(candidateText)
          const score = candidateConfidence + (hasUsefulFields ? 8 : 0) + Math.min(candidateText.length / 80, 5)
          if (!best || score > best.score) best = { text: candidateText, confidence: candidateConfidence, score }
          completed += 1
          setScanProgress(Math.round((completed / 4) * 100))
        }
      }

      const finalText = best?.text || ''
      setRecognizedText(finalText)
      setConfidence(best ? Math.round(best.confidence) : null)
      setDetails({ ...emptyDetails, ...extractMedicineDetails(finalText) })
      if (!finalText) setError('No text was detected. Try a clearer, well-lit image with the label filling most of the frame.')
    } catch (err) {
      console.error('OCR scan error:', err)
      setError(err.message || 'Unable to read this image. Please try another clear image.')
    } finally {
      if (worker) await worker.terminate()
      setLoading(false)
    }
  }

  const updateDetail = (field, value) => setDetails((current) => ({ ...current, [field]: value }))

  const useDetails = () => {
    const hasAnyDetail = Object.values(details).some((value) => String(value || '').trim())
    if (!hasAnyDetail) return setError('No medicine details were identified. Please enter the details manually or scan again.')
    onUseExtractedDetails({ ...details, quantity: '' })
  }

  return (
    <div className="ocr-page">
      <div className="ocr-heading">
        <div>
          <span className="ocr-eyebrow">SMARTPHARMA · INTELLIGENT SCANNING</span>
          <h1>Medicine OCR Scanner</h1>
          <p>Scan a medicine pack, review the detected information, and transfer it into your medicine form.</p>
        </div>
        <div className="ocr-heading-icon" aria-hidden="true">✚</div>
      </div>

      <div className="ocr-layout">
        <section className="ocr-panel">
          <div className="ocr-section-title"><span className="ocr-step">01</span><div><h2>Add medicine image</h2><p>Upload a clear label photo or use your camera.</p></div></div>
          <label className="ocr-upload-zone">
            <span className="ocr-upload-icon">↑</span>
            <strong>Choose an image</strong>
            <span>JPG, PNG or WEBP · Maximum 15 MB</span>
            <input type="file" accept="image/*" onChange={handleImageUpload} disabled={loading} />
          </label>
          <div className="ocr-or"><span>OR USE CAMERA</span></div>
          <div className="ocr-button-row">
            <button type="button" className="ocr-button ocr-button-secondary" onClick={startCamera} disabled={cameraOn || loading}>Start camera</button>
            <button type="button" className="ocr-button ocr-button-secondary" onClick={capturePhoto} disabled={!cameraOn || loading}>Capture photo</button>
            <button type="button" className="ocr-button ocr-button-quiet" onClick={stopCamera} disabled={!cameraOn}>Stop</button>
          </div>
          <video ref={videoRef} autoPlay playsInline muted className={`ocr-video ${cameraOn ? 'is-visible' : ''}`} />
          {cameraOn && <p className="ocr-hint">Keep the label flat, steady and well-lit before capturing.</p>}
        </section>

        <section className="ocr-panel ocr-preview-panel">
          <div className="ocr-section-title"><span className="ocr-step">02</span><div><h2>Image preview</h2><p>{image ? 'Drag over the label to scan only that area, or scan the full image.' : 'Your selected medicine image will appear here.'}</p></div></div>
          {image ? (
            <>
              <div className="ocr-image-crop" onPointerDown={handleCropStart} onPointerMove={handleCropMove} onPointerUp={handleCropEnd} onPointerCancel={handleCropEnd}>
                <img src={image} alt="Selected medicine label" draggable="false" />
                {cropRect && <div className="ocr-crop-box" style={{ left: `${cropRect.x * 100}%`, top: `${cropRect.y * 100}%`, width: `${cropRect.width * 100}%`, height: `${cropRect.height * 100}%` }} />}
              </div>
              <div className="ocr-button-row ocr-preview-actions">
                <button type="button" className="ocr-button ocr-button-quiet" onClick={clearCrop} disabled={!cropRect || loading}>Clear crop</button>
                <button type="button" className="ocr-button ocr-button-primary" onClick={scanImage} disabled={loading}>{loading ? 'Scanning…' : 'Scan medicine label'}</button>
              </div>
            </>
          ) : <div className="ocr-empty-preview"><span>▧</span><strong>No image selected</strong><p>Upload a medicine strip, bottle or printed label to begin.</p></div>}
          {loading && <div className="ocr-progress-wrap"><div className="ocr-progress-label"><span>Recognizing text</span><strong>{scanProgress}%</strong></div><div className="ocr-progress"><span style={{ width: `${scanProgress}%` }} /></div><small>Image enhancement and multiple text-reading passes are running.</small></div>}
          {error && <div className="ocr-error" role="alert">{error}</div>}
        </section>
      </div>

      {recognizedText && (
        <section className="ocr-panel ocr-results-panel">
          <div className="ocr-section-title"><span className="ocr-step">03</span><div><h2>Review detected details</h2><p>Check and correct every field. OCR can misread blurred or unusual packaging.</p></div>{confidence !== null && <span className="ocr-confidence">OCR confidence: {confidence}%</span>}</div>
          <div className="ocr-fields-grid">
            <label className="ocr-field ocr-field-wide"><span>Medicine name / strength</span><input value={details.medicineName} onChange={(e) => updateDetail('medicineName', e.target.value)} placeholder="e.g. Paracetamol 500 mg" /></label>
            <label className="ocr-field"><span>Category</span><select value={details.category} onChange={(e) => updateDetail('category', e.target.value)}><option>Tablet</option><option>Capsule</option><option>Syrup</option><option>Injection</option><option>Ointment</option><option>Other</option></select></label>
            <label className="ocr-field"><span>Batch number</span><input value={details.batchNumber} onChange={(e) => updateDetail('batchNumber', e.target.value)} placeholder="Batch / Lot number" /></label>
            <label className="ocr-field"><span>Manufacturing date</span><input type="date" value={details.manufacturingDate} onChange={(e) => updateDetail('manufacturingDate', e.target.value)} /></label>
            <label className="ocr-field"><span>Expiry date</span><input type="date" value={details.expiryDate} onChange={(e) => updateDetail('expiryDate', e.target.value)} /></label>
            <label className="ocr-field"><span>MRP / Price (₹)</span><input type="number" min="0" step="0.01" value={details.price} onChange={(e) => updateDetail('price', e.target.value)} placeholder="e.g. 25.00" /></label>
          </div>
          <div className="ocr-note">Quantity is not read from this label. Enter the actual stock quantity manually in the medicine form.</div>
          <details className="ocr-raw-text"><summary>View original recognized text</summary><pre>{recognizedText}</pre></details>
          <div className="ocr-button-row ocr-result-actions"><button type="button" className="ocr-button ocr-button-secondary" onClick={scanImage} disabled={loading}>Scan again</button><button type="button" className="ocr-button ocr-button-primary" onClick={useDetails}>Use details in medicine form</button></div>
        </section>
      )}
    </div>
  )
}

export default OCRScanner
