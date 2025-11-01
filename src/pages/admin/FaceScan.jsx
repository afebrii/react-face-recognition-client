import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import api from '../../api';

const FaceScanComponent = () => {
  const navigate = useNavigate();
  const { mahasiswaId } = useParams();
  
  // Core state
  const [mahasiswa, setMahasiswa] = useState(null);
  const [loading, setLoading] = useState(true);
  const [scanStatus, setScanStatus] = useState('idle');
  const [currentPose, setCurrentPose] = useState(0);
  const [capturedCount, setCapturedCount] = useState(0);
  const [posePhotoCount, setPosePhotoCount] = useState(0);
  const [currentFrame, setCurrentFrame] = useState(null);
  const [error, setError] = useState(null);
  const [faceDetected, setFaceDetected] = useState(false);
  const [serverStatus, setServerStatus] = useState('unknown');

  // Refs - PISAHKAN PREVIEW DAN CAPTURE
  const realtimeIntervalRef = useRef(null);
  const capturePreviewIntervalRef = useRef(null);  // Untuk preview saat scanning (cepat)
  const captureLogicIntervalRef = useRef(null);    // Untuk logic capture (lambat)
  const embeddingsRef = useRef([]);
  const isMountedRef = useRef(true);

  // Constants
  const poseNames = ["Lurus ke Kamera", "Lihat ke Kiri", "Lihat ke Kanan", "Lihat ke Atas", "Lihat ke Bawah"];
  const photosPerPose = 5;
  const totalEmbeddings = 25;

  // TIMING CONSTANTS
  const REALTIME_PREVIEW_INTERVAL = 150;  // Preview saat idle (ms)
  const CAPTURE_PREVIEW_INTERVAL = 100;   // Preview saat scanning (ms) - BISA DIPERCEPAT
  const CAPTURE_LOGIC_INTERVAL = 2000;    // Logic capture actual (ms) - TETAP LAMBAT

  // Cleanup intervals
  const clearIntervals = () => {
    [realtimeIntervalRef, capturePreviewIntervalRef, captureLogicIntervalRef].forEach(ref => {
      if (ref.current) {
        clearInterval(ref.current);
        ref.current = null;
      }
    });
  };

  // Complete cleanup
  const cleanup = () => {
    isMountedRef.current = false;
    clearIntervals();
    
    if (scanStatus === 'scanning') {
      fetch('http://localhost:5000/api/face-scan/stop-capture', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' }
      }).catch(() => {});
    }
  };

  // Fetch mahasiswa data
  const fetchMahasiswaData = async () => {
    try {
      setLoading(true);
      const response = await api.get(`/mahasiswa/${mahasiswaId}`);
      
      if (response.data?.data) {
        setMahasiswa(response.data.data);
      } else {
        setError('Data mahasiswa tidak ditemukan');
      }
    } catch (error) {
      setError('Gagal mengambil data mahasiswa');
    } finally {
      setLoading(false);
    }
  };

  // Test camera connection
  const testCamera = async () => {
    if (!isMountedRef.current) return;
    
    try {
      setServerStatus('testing');
      const response = await fetch('http://localhost:5000/api/face-scan/camera-test');
      
      if (!isMountedRef.current) return;
      
      if (response.ok) {
        const data = await response.json();
        if (data.status === 'success') {
          setServerStatus('connected');
          startRealtimeFeed();
        } else {
          setServerStatus('error');
          setError(data.message || 'Camera test failed');
        }
      } else {
        setServerStatus('error');
        setError('Server tidak merespons');
      }
    } catch (error) {
      if (!isMountedRef.current) return;
      setServerStatus('disconnected');
      setError('Server tidak dapat dijangkau');
    }
  };

  // Realtime camera feed (saat idle)
  const startRealtimeFeed = () => {
    if (!isMountedRef.current || realtimeIntervalRef.current) return;
    
    realtimeIntervalRef.current = setInterval(async () => {
      if (!isMountedRef.current) {
        clearInterval(realtimeIntervalRef.current);
        return;
      }

      try {
        const response = await fetch('http://localhost:5000/api/face-scan/capture-frame', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            mahasiswa_id: parseInt(mahasiswaId),
            current_pose: currentPose,
            is_scanning: false,
            realtime_mode: true
          })
        });

        if (response.ok && isMountedRef.current) {
          const data = await response.json();
          if (data.status === 'success') {
            setCurrentFrame(data.frame_base64);
            setFaceDetected(data.face_detected || false);
          }
        }
      } catch (error) {
        // Ignore realtime errors
      }
    }, REALTIME_PREVIEW_INTERVAL);
  };

  const stopRealtimeFeed = () => {
    if (realtimeIntervalRef.current) {
      clearInterval(realtimeIntervalRef.current);
      realtimeIntervalRef.current = null;
    }
  };

  // Initialize models
  const initializeModels = async () => {
    if (!isMountedRef.current) return false;
    
    try {
      setScanStatus('initializing');
      const response = await fetch('http://localhost:5000/api/face-scan/init', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' }
      });
      
      if (!isMountedRef.current) return false;
      
      if (response.ok) {
        const data = await response.json();
        if (data.status === 'success') return true;
      }
      
      setError('Gagal menginisialisasi model');
      return false;
    } catch (error) {
      if (!isMountedRef.current) return false;
      setError('Gagal menginisialisasi model');
      return false;
    }
  };

  // Start scanning process
  const startScanning = async () => {
    if (!isMountedRef.current) return;
    
    stopRealtimeFeed();
    
    // Reset state
    setCurrentPose(0);
    setCapturedCount(0);
    setPosePhotoCount(0);
    setError(null);
    embeddingsRef.current = [];
    
    // Initialize and start
    const initialized = await initializeModels();
    if (!initialized) {
      startRealtimeFeed();
      return;
    }

    setScanStatus('scanning');
    setTimeout(() => startCapturingForPose(0), 100);
  };

  // PISAHKAN PREVIEW DAN CAPTURE LOGIC
  const startCapturingForPose = (poseIndex) => {
    if (!isMountedRef.current) return;
    
    // Clear existing intervals
    if (capturePreviewIntervalRef.current) {
      clearInterval(capturePreviewIntervalRef.current);
      capturePreviewIntervalRef.current = null;
    }
    if (captureLogicIntervalRef.current) {
      clearInterval(captureLogicIntervalRef.current);
      captureLogicIntervalRef.current = null;
    }
    
    const currentPoseStartIndex = poseIndex * photosPerPose;
    const targetPhotosForPose = currentPoseStartIndex + photosPerPose;
    
    // PREVIEW INTERVAL (CEPAT) - Hanya untuk update UI
    capturePreviewIntervalRef.current = setInterval(async () => {
      if (!isMountedRef.current) {
        clearInterval(capturePreviewIntervalRef.current);
        return;
      }

      try {
        const response = await fetch('http://localhost:5000/api/face-scan/capture-frame', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            mahasiswa_id: parseInt(mahasiswaId),
            current_pose: poseIndex,
            is_scanning: true,
            realtime_mode: true,  // Preview mode - tidak save
            save_images: false    // Tidak save untuk preview
          })
        });

        if (!isMountedRef.current) return;

        if (response.ok) {
          const data = await response.json();
          
          if (data.status === 'success') {
            setCurrentFrame(data.frame_base64);
            setFaceDetected(data.face_detected);
          }
        }
      } catch (error) {
        // Ignore preview errors
      }
    }, CAPTURE_PREVIEW_INTERVAL); // 100ms untuk preview yang smooth

    // CAPTURE LOGIC INTERVAL (LAMBAT) - Untuk actual capture
    captureLogicIntervalRef.current = setInterval(async () => {
      if (!isMountedRef.current || embeddingsRef.current.length >= targetPhotosForPose) {
        stopCapturingCurrentPose();
        return;
      }

      try {
        const response = await fetch('http://localhost:5000/api/face-scan/capture-frame', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            mahasiswa_id: parseInt(mahasiswaId),
            current_pose: poseIndex,
            is_scanning: true,
            realtime_mode: false,  // Capture mode
            save_images: true      // Save untuk capture
          })
        });

        if (!isMountedRef.current) return;

        if (response.ok) {
          const data = await response.json();
          
          if (data.status === 'success' && data.face_detected && data.embedding && embeddingsRef.current.length < targetPhotosForPose) {
            embeddingsRef.current.push(data.embedding);
            
            const totalCount = embeddingsRef.current.length;
            setCapturedCount(totalCount);
            setPosePhotoCount(totalCount - currentPoseStartIndex);

            console.log(`🎯 Captured embedding ${totalCount}/${totalEmbeddings} for pose ${poseIndex + 1}`);

            if (totalCount - currentPoseStartIndex >= photosPerPose) {
              stopCapturingCurrentPose();
            }
          }
        }
      } catch (error) {
        if (isMountedRef.current) {
          setError('Error capturing frame');
        }
      }
    }, CAPTURE_LOGIC_INTERVAL); // 2000ms untuk actual capture
  };

  // Stop current pose capture
  const stopCapturingCurrentPose = () => {
    // Stop both intervals
    if (capturePreviewIntervalRef.current) {
      clearInterval(capturePreviewIntervalRef.current);
      capturePreviewIntervalRef.current = null;
    }
    if (captureLogicIntervalRef.current) {
      clearInterval(captureLogicIntervalRef.current);
      captureLogicIntervalRef.current = null;
    }

    if (embeddingsRef.current.length >= totalEmbeddings || currentPose >= poseNames.length - 1) {
      finalizeScan();
    } else {
      setScanStatus('pose_complete');
    }
  };

  // Move to next pose
  const nextPose = () => {
    if (currentPose < poseNames.length - 1) {
      const newPose = currentPose + 1;
      setCurrentPose(newPose);
      setPosePhotoCount(0);
      setScanStatus('scanning');
      setTimeout(() => startCapturingForPose(newPose), 100);
    }
  };

  // Finalize and save scan
  const finalizeScan = async () => {
    if (!isMountedRef.current) return;
    
    try {
      setScanStatus('saving');
      clearIntervals();
      
      fetch('http://localhost:5000/api/face-scan/stop-capture', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' }
      }).catch(() => {});
      
      const response = await fetch('http://localhost:5000/api/face-scan/save-embeddings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mahasiswa_id: parseInt(mahasiswaId),
          embeddings: embeddingsRef.current
        })
      });

      if (!isMountedRef.current) return;

      if (response.ok) {
        const data = await response.json();
        if (data.status === 'success') {
          setScanStatus('completed');
          alert(`Scan selesai! Berhasil menyimpan ${data.embeddings_saved} embeddings.`);
          navigate('/admin/semua-mahasiswa');
        } else {
          throw new Error(data.message || 'Gagal menyimpan data');
        }
      } else {
        throw new Error('Gagal menyimpan data');
      }
    } catch (error) {
      if (!isMountedRef.current) return;
      setError(error.message || 'Gagal menyimpan data');
      setScanStatus('ready');
      startRealtimeFeed();
    }
  };

  // Reset scan
  const resetScan = () => {
    cleanup();
    setScanStatus('idle');
    setCurrentPose(0);
    setCapturedCount(0);
    setPosePhotoCount(0);
    setCurrentFrame(null);
    setError(null);
    embeddingsRef.current = [];
    isMountedRef.current = true;
    testCamera();
  };

  // Effects
  useEffect(() => {
    if (!mahasiswaId || isNaN(mahasiswaId)) {
      setError('ID mahasiswa tidak valid');
      setLoading(false);
      return;
    }

    isMountedRef.current = true;
    fetchMahasiswaData();
    testCamera();

    return cleanup;
  }, [mahasiswaId]);

  // Helper functions
  const getProgress = () => Math.min((capturedCount / totalEmbeddings) * 100, 100);
  
  const getStatusConfig = (status) => {
    const configs = {
      connected: { color: 'bg-green-500', text: 'Server Terhubung' },
      testing: { color: 'bg-yellow-500', text: 'Menguji Koneksi...' },
      error: { color: 'bg-red-500', text: 'Server Error' },
      disconnected: { color: 'bg-red-500', text: 'Server Terputus' }
    };
    return configs[status] || { color: 'bg-gray-500', text: 'Status Tidak Diketahui' };
  };

  const getPoseInstructions = (index) => {
    const instructions = [
      "Tatap lurus ke kamera dengan wajah menghadap depan",
      "Putar kepala ke kiri 30-45° sambil tetap menatap kamera",
      "Putar kepala ke kanan 30-45° sambil tetap menatap kamera",
      "Angkat dagu sedikit, lihat ke arah atas",
      "Turunkan dagu sedikit, lihat ke arah bawah"
    ];
    return instructions[index];
  };

  // Render control buttons
  const renderControls = () => {
    switch (scanStatus) {
      case 'idle':
        return serverStatus === 'connected' && (
          <button
            onClick={startScanning}
            className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
          >
            Mulai Scan
          </button>
        );
      
      case 'initializing':
        return (
          <button
            disabled
            className="px-6 py-2 bg-gray-400 text-white rounded-lg cursor-not-allowed"
          >
            Menginisialisasi...
          </button>
        );
      
      case 'scanning':
        return (
          <button
            disabled
            className="px-4 py-2 bg-orange-400 text-white rounded-lg cursor-not-allowed"
          >
            Mengambil Foto... ({posePhotoCount}/{photosPerPose})
          </button>
        );
      
      case 'pose_complete':
        return currentPose < poseNames.length - 1 ? (
          <button
            onClick={nextPose}
            className="px-6 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700"
          >
            Pose Selanjutnya →
          </button>
        ) : (
          <button
            onClick={finalizeScan}
            className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
          >
            Selesai & Simpan
          </button>
        );
      
      case 'saving':
        return (
          <button
            disabled
            className="px-6 py-2 bg-orange-400 text-white rounded-lg cursor-not-allowed"
          >
            Menyimpan...
          </button>
        );
      
      default:
        return (
          <button
            onClick={resetScan}
            className="px-6 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700"
          >
            Reset
          </button>
        );
    }
  };

  // Loading state
  if (loading) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Memuat data mahasiswa...</p>
        </div>
      </div>
    );
  }

  // Error state
  if (error && !mahasiswa) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center">
        <div className="text-center">
          <div className="bg-red-100 border border-red-400 text-red-700 px-6 py-4 rounded-lg">
            <h2 className="text-lg font-semibold mb-2">Error</h2>
            <p>{error}</p>
            <button
              onClick={() => navigate('/admin/semua-mahasiswa')}
              className="mt-4 px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
            >
              Kembali ke Daftar Mahasiswa
            </button>
          </div>
        </div>
      </div>
    );
  }

  const statusConfig = getStatusConfig(serverStatus);

  return (
    <div className="min-h-screen bg-gray-100 p-4">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="bg-white rounded-lg shadow-md p-6 mb-6">
          <div className="flex justify-between items-start">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Scan Wajah Mahasiswa</h1>
              <div className="mt-2 text-gray-600">
                <p><strong>Nama:</strong> {mahasiswa?.nama}</p>
                <p><strong>NPM:</strong> {mahasiswa?.npm}</p>
                <p><strong>Kelas:</strong> {mahasiswa?.kelas || '-'}</p>
              </div>
            </div>
            <button
              onClick={() => navigate('/admin/semua-mahasiswa')}
              className="px-4 py-2 text-gray-600 hover:text-gray-800"
            >
              ← Kembali
            </button>
          </div>
        </div>

        {/* Error Message */}
        {error && (
          <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-6">
            <div className="flex justify-between items-center">
              <p>{error}</p>
              <button
                onClick={() => setError(null)}
                className="text-red-500 hover:text-red-700"
              >
                ×
              </button>
            </div>
          </div>
        )}

        {/* Server Status */}
        <div className="bg-white rounded-lg shadow-md p-4 mb-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className={`h-3 w-3 rounded-full ${statusConfig.color}`}></div>
              <span className="font-medium">{statusConfig.text}</span>
            </div>
            {serverStatus !== 'connected' && (
              <button
                onClick={testCamera}
                className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
              >
                Coba Lagi
              </button>
            )}
          </div>
        </div>

        {/* Main Content */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Camera View */}
          <div className="bg-white rounded-lg shadow-md p-6">
            <h2 className="text-xl font-semibold mb-4">Kamera</h2>
            
            <div className="aspect-video bg-gray-200 rounded-lg overflow-hidden mb-4 relative">
              {currentFrame ? (
                <>
                  <img
                    src={`data:image/jpeg;base64,${currentFrame}`}
                    alt="Current frame"
                    className="w-full h-full object-cover"
                  />
                  
                  <div className={`absolute top-2 right-2 px-2 py-1 rounded text-sm text-white ${
                    faceDetected ? 'bg-green-500' : 'bg-red-500'
                  }`}>
                    {faceDetected ? 'Wajah Terdeteksi' : 'Wajah Tidak Terdeteksi'}
                  </div>
                  
                  {(scanStatus === 'scanning' || scanStatus === 'pose_complete') && (
                    <div className="absolute top-2 left-2 bg-blue-500 text-white px-3 py-2 rounded">
                      <div className="font-semibold">{poseNames[currentPose]}</div>
                      <div className="text-xs">{posePhotoCount}/{photosPerPose} foto</div>
                    </div>
                  )}
                </>
              ) : (
                <div className="w-full h-full flex items-center justify-center text-gray-500">
                  <p>
                    {serverStatus === 'connected' 
                      ? 'Memulai kamera...' 
                      : 'Kamera tidak aktif'
                    }
                  </p>
                </div>
              )}
            </div>
            
            {/* Controls */}
            <div className="flex justify-center">
              {renderControls()}
            </div>
            
            {/* Status Messages */}
            {scanStatus === 'pose_complete' && (
              <div className="mt-3 p-3 bg-green-50 border border-green-200 rounded-lg">
                <p className="text-green-800 text-sm text-center font-medium">
                  ✅ Pose "{poseNames[currentPose]}" selesai! ({photosPerPose} foto berhasil diambil)
                  {currentPose < poseNames.length - 1 
                    ? ' Klik "Pose Selanjutnya" untuk melanjutkan.' 
                    : ' Klik "Selesai & Simpan" untuk menyelesaikan scan.'
                  }
                </p>
              </div>
            )}
            
            {scanStatus === 'scanning' && (
              <div className="mt-3 p-3 bg-blue-50 border border-blue-200 rounded-lg">
                <p className="text-blue-800 text-sm text-center">
                  📸 Sedang mengambil foto untuk pose "{poseNames[currentPose]}" ({posePhotoCount}/{photosPerPose})
                </p>
              </div>
            )}
          </div>

          {/* Status Panel */}
          <div className="bg-white rounded-lg shadow-md p-6">
            <h2 className="text-xl font-semibold mb-4">Status Scan</h2>
            
            {/* Progress Bar */}
            <div className="mb-6">
              <div className="flex justify-between text-sm text-gray-600 mb-1">
                <span>Progress</span>
                <span>{Math.round(getProgress())}%</span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-3">
                <div
                  className="bg-blue-600 h-3 rounded-full transition-all duration-300"
                  style={{ width: `${getProgress()}%` }}
                ></div>
              </div>
            </div>

            {/* Status Info */}
            <div className="space-y-3 mb-6">
              <div className="flex justify-between">
                <span className="text-gray-600">Pose Saat Ini:</span>
                <span className="font-semibold">
                  {(scanStatus === 'scanning' || scanStatus === 'pose_complete') 
                    ? `${currentPose + 1}. ${poseNames[currentPose]}` 
                    : '-'
                  }
                </span>
              </div>
              
              <div className="flex justify-between">
                <span className="text-gray-600">Foto Pose Ini:</span>
                <span className="font-semibold">{posePhotoCount}/{photosPerPose}</span>
              </div>
              
              <div className="flex justify-between">
                <span className="text-gray-600">Total Foto:</span>
                <span className="font-semibold">{capturedCount}/{totalEmbeddings}</span>
              </div>
            </div>

            {/* Current Pose Instructions */}
            {(scanStatus === 'scanning' || scanStatus === 'pose_complete') && (
              <div className="p-4 bg-blue-50 rounded-lg mb-6">
                <h3 className="font-semibold text-blue-800 mb-2">Instruksi:</h3>
                <p className="text-blue-700 font-medium">{poseNames[currentPose]}</p>
                <p className="text-blue-600 text-sm mt-1">
                  {getPoseInstructions(currentPose)}
                </p>
                {scanStatus === 'pose_complete' && (
                  <p className="text-green-600 text-sm mt-2 font-medium">
                    ✅ Pose ini sudah selesai! Silakan lanjut ke pose berikutnya.
                  </p>
                )}
              </div>
            )}

            {/* Pose Progress */}
            {(scanStatus === 'scanning' || scanStatus === 'pose_complete') && (
              <div>
                <h3 className="font-semibold mb-3">Progress Pose:</h3>
                <div className="space-y-2">
                  {poseNames.map((pose, index) => {
                    const startPhoto = index * photosPerPose;
                    const posePhotosCount = Math.max(0, 
                      Math.min(photosPerPose, capturedCount - startPhoto)
                    );
                    const isCompleted = posePhotosCount >= photosPerPose;
                    const isCurrent = index === currentPose;
                    
                    return (
                      <div key={index} className={`flex items-center justify-between p-2 rounded ${
                        isCurrent ? 'bg-blue-100 border border-blue-300' : 
                        isCompleted ? 'bg-green-100' : 'bg-gray-50'
                      }`}>
                        <div className="flex items-center">
                          <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold mr-3 ${
                            isCompleted ? 'bg-green-500 text-white' :
                            isCurrent ? 'bg-blue-500 text-white' :
                            'bg-gray-300 text-gray-600'
                          }`}>
                            {isCompleted ? '✓' : index + 1}
                          </div>
                          <span className={`text-sm ${isCurrent ? 'font-semibold' : ''}`}>
                            {pose}
                          </span>
                        </div>
                        <div className="flex items-center space-x-2">
                          <span className="text-xs text-gray-600">{posePhotosCount}/{photosPerPose}</span>
                          <div className="w-16 bg-gray-200 rounded-full h-2">
                            <div
                              className={`h-2 rounded-full transition-all ${
                                isCompleted ? 'bg-green-500' :
                                isCurrent ? 'bg-blue-500' : 'bg-gray-400'
                              }`}
                              style={{ 
                                width: `${(posePhotosCount / photosPerPose) * 100}%` 
                              }}
                            ></div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default FaceScanComponent;