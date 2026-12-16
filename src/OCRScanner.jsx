
import { useEffect, useRef, useState } from 'react'
import { createWorker } from 'tesseract.js'

function OCRScanner({ onUseExtractedDetails }) {
  const [image, setImage] = useState(null)
  const [recognizedText, setRecognizedText] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [cameraOn, setCameraOn] = useState(false)
  const [cropRect, setCropRect] = useState(null)
  const [dragging, setDragging] = useState(false)

  const videoRef = useRef(null)
  const streamRef = useRef(null)
  const startPointRef = useRef(null)

  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(track => track.stop())
      }
    }
  }, [])

  const startCamera = async () => {
    try {
      setError('')

      if (!navigator.mediaDevices?.getUserMedia) {
        setError('Camera is not supported by this browser.')
        return
      }

      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
        audio: false
      })

      streamRef.current = stream

      if (videoRef.current) {
        videoRef.current.srcObject = stream
        await videoRef.current.play()
        setCameraOn(true)
      }
    } catch (err) {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(track => track.stop())
        streamRef.current = null
      }

      setCameraOn(false)
      setError('Camera access failed. Please allow camera permission.')
      console.error(err)
    }
  }

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop())
      streamRef.current = null
    }

    if (videoRef.current) {
      videoRef.current.pause()
      videoRef.current.srcObject = null
    }

    setCameraOn(false)
  }

  const capturePhoto = () => {
    const video = videoRef.current

    if (!video || !video.videoWidth) {
      setError('Camera is not ready. Please try again.')
      return
    }

    const canvas = document.createElement('canvas')
    canvas.width = video.videoWidth
    canvas.height = video.videoHeight

    const context = canvas.getContext('2d')
    context.drawImage(video, 0, 0)

    setImage(canvas.toDataURL('image/png'))
    setCropRect(null)
    setRecognizedText('')
    setError('')
    stopCamera()
  }

  const handleImageUpload = event => {
    const file = event.target.files[0]
    if (!file) return

    setImage(URL.createObjectURL(file))
    setCropRect(null)
    setRecognizedText('')
    setError('')
  }

  // Get pointer position inside the image
  const getPoint = event => {
    const rect = event.currentTarget.getBoundingClientRect()

    return {
      x: Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width)),
      y: Math.max(0, Math.min(1, (event.clientY - rect.top) / rect.height))
    }
  }

  // Start selecting crop area
  const handleCropStart = event => {
    if (!image || loading) return

    event.preventDefault()
    event.currentTarget.setPointerCapture(event.pointerId)

    const point = getPoint(event)

    startPointRef.current = point
    setCropRect({
      x: point.x,
      y: point.y,
      width: 0,
      height: 0
    })
    setDragging(true)
    setRecognizedText('')
    setError('')
  }

  // Resize crop area while dragging
  const handleCropMove = event => {
    if (!dragging || !startPointRef.current) return

    const point = getPoint(event)
    const start = startPointRef.current

    setCropRect({
      x: Math.min(start.x, point.x),
      y: Math.min(start.y, point.y),
      width: Math.abs(point.x - start.x),
      height: Math.abs(point.y - start.y)
    })
  }

  const handleCropEnd = () => {
    setDragging(false)
    startPointRef.current = null
  }

  const clearCrop = () => {
    setCropRect(null)
    setRecognizedText('')
    setError('')
  }

  // Prepare selected image area for OCR
  const prepareImageForOCR = async () => {
    const sourceImage = new Image()
    sourceImage.src = image

    await new Promise((resolve, reject) => {
      sourceImage.onload = resolve
      sourceImage.onerror = reject
    })

    const validCrop =
      cropRect &&
      cropRect.width > 0.02 &&
      cropRect.height > 0.02

    const sourceX = validCrop
      ? Math.round(cropRect.x * sourceImage.naturalWidth)
      : 0

    const sourceY = validCrop
      ? Math.round(cropRect.y * sourceImage.naturalHeight)
      : 0

    const sourceWidth = validCrop
      ? Math.round(cropRect.width * sourceImage.naturalWidth)
      : sourceImage.naturalWidth

    const sourceHeight = validCrop
      ? Math.round(cropRect.height * sourceImage.naturalHeight)
      : sourceImage.naturalHeight

    const scale = 2
    const canvas = document.createElement('canvas')

    canvas.width = sourceWidth * scale
    canvas.height = sourceHeight * scale

    const context = canvas.getContext('2d')

    context.filter = 'grayscale(100%) contrast(140%)'

    context.drawImage(
      sourceImage,
      sourceX,
      sourceY,
      sourceWidth,
      sourceHeight,
      0,
      0,
      canvas.width,
      canvas.height
    )

    return canvas
  }

  const scanImage = async () => {
    if (!image) {
      setError('Please upload an image or capture a photo first.')
      return
    }

    if (
      cropRect &&
      (cropRect.width <= 0.02 || cropRect.height <= 0.02)
    ) {
      setError('Please select a larger crop area or clear the selection.')
      return
    }

    setLoading(true)
    setError('')
    setRecognizedText('')

    let worker

    try {
      const canvas = await prepareImageForOCR()

      worker = await createWorker('eng')

      await worker.setParameters({
        tessedit_pageseg_mode: '6',
        preserve_interword_spaces: '1'
      })

      const result = await worker.recognize(canvas)
      const text = result.data.text.trim()

      setRecognizedText(text)

      if (!text) {
        setError('No text detected. Please select a clearer area.')
      }
    } catch (err) {
      setError('Unable to read this image. Please try again.')
      console.error(err)
    } finally {
      if (worker) {
        await worker.terminate()
      }

      setLoading(false)
    }
  }

  const useDetails = () => {
    if (!recognizedText.trim()) {
      setError('First scan an image to recognize its text.')
      return
    }

    onUseExtractedDetails(recognizedText)
  }

  return (
    <div className="ocr-page">
      <div className="page-header">
        <div>
          <h2>OCR Medicine Scanner</h2>
          <p>Upload a medicine label or scan it using your camera.</p>
        </div>
      </div>

      <div className="ocr-card">
        <h3>1. Upload Medicine Image</h3>

        <input
          type="file"
          accept="image/*"
          onChange={handleImageUpload}
        />

        <h3>2. Live Camera Scanner</h3>

        <div className="ocr-actions">
          <button
            type="button"
            onClick={startCamera}
            disabled={cameraOn || loading}
          >
            Start Camera
          </button>

          <button
            type="button"
            onClick={capturePhoto}
            disabled={!cameraOn || loading}
          >
            Capture Photo
          </button>

          <button
            type="button"
            onClick={stopCamera}
            disabled={!cameraOn}
          >
            Stop Camera
          </button>
        </div>

        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted
          className="ocr-preview"
          style={{ display: cameraOn ? 'block' : 'none' }}
        />

        {image && (
          <>
            <h3>3. Select the Label Area to Scan</h3>

            <p>
              Use your mouse or finger to drag over the text
              area containing MRP, Batch, MFG and EXP.
            </p>

            <div
              style={{
                position: 'relative',
                width: '100%',
                cursor: 'crosshair',
                touchAction: 'none',
                border: '1px solid #ccc',
                borderRadius: '8px',
                overflow: 'hidden'
              }}
              onPointerDown={handleCropStart}
              onPointerMove={handleCropMove}
              onPointerUp={handleCropEnd}
              onPointerCancel={handleCropEnd}
            >
              <img
                src={image}
                alt="Medicine label for cropping"
                style={{
                  display: 'block',
                  width: '100%',
                  height: 'auto',
                  userSelect: 'none',
                  pointerEvents: 'none'
                }}
              />

              {cropRect && (
                <div
                  style={{
                    position: 'absolute',
                    left: `${cropRect.x * 100}%`,
                    top: `${cropRect.y * 100}%`,
                    width: `${cropRect.width * 100}%`,
                    height: `${cropRect.height * 100}%`,
                    border: '3px solid #16a6a1',
                    background: 'rgba(22, 166, 161, 0.15)',
                    boxSizing: 'border-box',
                    pointerEvents: 'none'
                  }}
                />
              )}
            </div>

            <div className="ocr-actions" style={{ marginTop: '12px' }}>
              <button
                type="button"
                onClick={clearCrop}
                disabled={!cropRect || loading}
              >
                Clear Crop / Use Full Image
              </button>
            </div>

            <p>
              {cropRect
                ? 'Selected area will be scanned.'
                : 'No crop selected. The full image will be scanned.'}
            </p>
          </>
        )}

        <h3>4. Recognize Medicine Text</h3>

        <button
          type="button"
          onClick={scanImage}
          disabled={!image || loading}
        >
          {loading ? 'Scanning...' : 'Scan Image'}
        </button>

        {loading && <p>Reading selected image area. Please wait...</p>}

        {error && <p className="ocr-error">{error}</p>}

        {recognizedText && (
          <div className="ocr-result">
            <h3>Recognized Text</h3>

            <pre>{recognizedText}</pre>

            <p>Please verify the recognized text before using it.</p>

            <button type="button" onClick={useDetails}>
              Use Details in Medicine Form
            </button>
          </div>
        )}
      </div>
    </div>
  )
}

export default OCRScanner
