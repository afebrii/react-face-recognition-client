import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../../api';
// Import audio file
import beepSound from '../../assets/audio/beep.mp3';

const PresensiMataKuliah = () => {
  const { subjectCode, pertemuan, kelasId } = useParams();
  const [totalMahasiswaDiKelas, setTotalMahasiswaDiKelas] = useState(0);
  const navigate = useNavigate();

  // State management
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [isScanning, setIsScanning] = useState(false);
  const [backendCameraActive, setBackendCameraActive] = useState(false);
  const [isStartingCamera, setIsStartingCamera] = useState(false);

  // Subject and attendance data
  const [subjectData, setSubjectData] = useState(null);
  const [kelasMataKuliahData, setKelasMataKuliahData] = useState(null);
  const [attendanceList, setAttendanceList] = useState([]);
  const [attendanceStats, setAttendanceStats] = useState({ total: 0, hadir: 0, alpha: 0 });
  
  // NEW: Add state for pertemuan schedule and selected date
  const [pertemuanSchedule, setPertemuanSchedule] = useState([]);
  const [selectedDate, setSelectedDate] = useState('');
  const [loadingSchedule, setLoadingSchedule] = useState(false);
  
  // Real-time recognition states
  const [cameraFrame, setCameraFrame] = useState(null);
  const [recognitionResult, setRecognitionResult] = useState(null);
  const [systemInfo, setSystemInfo] = useState(null);
  const [serverStatus, setServerStatus] = useState('unknown');

  // Refs for real-time processing
  const intervalRef = useRef(null);
  const cameraActiveRef = useRef(false);
  const isMountedRef = useRef(true);
  const recognitionTimeoutRef = useRef(null);

  //Audio - UPDATED to use imported MP3 file
  const audioRef = useRef(null);

  // Metrics reporting
  const [detectionMetrics, setDetectionMetrics] = useState(null);
  const [antiSpoofingMetrics, setAntiSpoofingMetrics] = useState(null);
  const [performanceMetrics, setPerformanceMetrics] = useState(null);
  const [showMetricsModal, setShowMetricsModal] = useState(false);

  // Debug logging
  useEffect(() => {
    console.log('🔍 PresensiMataKuliah - subjectCode:', subjectCode);
    console.log('🔍 PresensiMataKuliah - pertemuan:', pertemuan);
    console.log('🔍 PresensiMataKuliah - kelasId (kelas_mata_kuliah_id):', kelasId);
    console.log('🔍 PresensiMataKuliah - selectedDate:', selectedDate);
    console.log('🔍 PresensiMataKuliah - subjectData:', subjectData);
    console.log('🔍 PresensiMataKuliah - kelasMataKuliahData:', kelasMataKuliahData);
    console.log('🔍 PresensiMataKuliah - totalMahasiswaDiKelas:', totalMahasiswaDiKelas);
    console.log('🔍 PresensiMataKuliah - attendanceStats:', attendanceStats);
    console.log('🔍 PresensiMataKuliah - attendanceList length:', attendanceList.length);
  }, [subjectCode, pertemuan, kelasId, selectedDate, subjectData, kelasMataKuliahData, totalMahasiswaDiKelas, attendanceStats, attendanceList]);

  // Validate pertemuan parameter
  const validatePertemuan = (pertemuanParam) => {
    const pertemuanInt = parseInt(pertemuanParam);
    return pertemuanInt >= 1 && pertemuanInt <= 16;
  };

  // Function to fetch pertemuan schedule
  const fetchPertemuanSchedule = async () => {
    if (!kelasMataKuliahData?.id) {
      console.warn('Cannot fetch schedule: kelasMataKuliahData not available yet');
      return;
    }

    try {
      setLoadingSchedule(true);
      console.log('📅 Fetching pertemuan schedule for kelas mata kuliah ID:', kelasMataKuliahData.id);
      
      const response = await api.get(`/kelas-mata-kuliah/${kelasMataKuliahData.id}/jadwal-pertemuan`);
      const scheduleData = response.data.jadwal_pertemuan || [];
      
      console.log('📅 Schedule data received:', scheduleData);
      setPertemuanSchedule(scheduleData);
      
      // Find the date for current pertemuan
      const currentPertemuanSchedule = scheduleData.find(
        schedule => schedule.pertemuan === parseInt(pertemuan)
      );
      
      if (currentPertemuanSchedule) {
        setSelectedDate(currentPertemuanSchedule.tanggal);
        console.log('📅 Found date for pertemuan', pertemuan, ':', currentPertemuanSchedule.tanggal);
      } else {
        // Fallback: use today's date if schedule not found
        const today = new Date().toISOString().split('T')[0];
        setSelectedDate(today);
        console.warn('⚠️ No schedule found for pertemuan', pertemuan, ', using today:', today);
      }
      
    } catch (err) {
      console.error('❌ Error fetching pertemuan schedule:', err);
      
      // Fallback: use today's date if API fails
      const today = new Date().toISOString().split('T')[0];
      setSelectedDate(today);
      console.warn('⚠️ Using fallback date (today):', today);
      
      // Don't show error to user for schedule fetch failure
      // setError('Gagal memuat jadwal pertemuan: ' + (err.response?.data?.message || err.message));
    } finally {
      setLoadingSchedule(false);
    }
  };

  // Load data when component mounts
  useEffect(() => {
    isMountedRef.current = true;
    
    if (subjectCode && pertemuan && kelasId) {
      // Validate pertemuan parameter
      if (!validatePertemuan(pertemuan)) {
        console.error('❌ Invalid pertemuan parameter:', pertemuan);
        setError(`Parameter pertemuan tidak valid: ${pertemuan}. Harus antara 1-16.`);
        return;
      }
      
      console.log('🚀 Starting data load for subjectCode:', subjectCode, 'pertemuan:', pertemuan, 'kelasId:', kelasId);
      const loadData = async () => {
        await fetchSubjectData();
        await fetchKelasMataKuliahData();
        await testBackendCamera();
      };
      loadData();
    } else {
      console.error('❌ Missing required parameters!', { subjectCode, pertemuan, kelasId });
      setError('Kode mata kuliah, pertemuan, atau ID kelas mata kuliah tidak ditemukan');
    }
  }, [subjectCode, pertemuan, kelasId]);

  // Load schedule when kelas mata kuliah data is ready
  useEffect(() => {
    if (kelasMataKuliahData?.id) {
      fetchPertemuanSchedule();
    }
  }, [kelasMataKuliahData, pertemuan]);

  // Load attendance when kelas mata kuliah data and selectedDate are ready
  useEffect(() => {
    if (kelasMataKuliahData?.id && kelasMataKuliahData?.kelas?.id && pertemuan && selectedDate) {
      console.log('📚 Loading data for kelas mata kuliah ID:', kelasMataKuliahData.id, 'pertemuan:', pertemuan, 'date:', selectedDate);
      
      const loadAttendanceData = async () => {
        try {
          // 1. Fetch total mahasiswa terlebih dahulu
          const total = await fetchTotalMahasiswa(kelasMataKuliahData.kelas.id);
          
          // 2. Setelah total mahasiswa ter-update, fetch attendance for specific pertemuan
          await fetchTodayAttendance(total);
        } catch (error) {
          console.error('Error loading attendance data:', error);
        }
      };
      
      loadAttendanceData();
    }
  }, [kelasMataKuliahData, pertemuan, selectedDate]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      console.log('🧹 Cleanup: stopping camera and clearing intervals');
      isMountedRef.current = false;
      cleanup();
    };
  }, []);

  // Audio setup using imported MP3 file
  useEffect(() => {
    // Create audio element for success beep using imported MP3 file
    audioRef.current = new Audio(beepSound);
    audioRef.current.preload = 'auto';
    audioRef.current.volume = 0.8; // Set volume to 80%
    
    // Optional: Add event listeners for debugging
    audioRef.current.addEventListener('canplaythrough', () => {
      console.log('🔊 Audio file loaded successfully');
    });
    
    audioRef.current.addEventListener('error', (e) => {
      console.error('🔊 Audio loading error:', e);
    });
    
    return () => {
      if (audioRef.current) {
        // Remove event listeners
        audioRef.current.removeEventListener('canplaythrough', () => {});
        audioRef.current.removeEventListener('error', () => {});
        audioRef.current = null;
      }
    };
  }, []);

  // Enhanced playSuccessBeep function
  const playSuccessBeep = () => {
    if (audioRef.current) {
      // Reset audio to beginning
      audioRef.current.currentTime = 0;
      
      // Play the audio
      audioRef.current.play()
        .then(() => {
          console.log('🔊 Success beep played successfully');
        })
        .catch(err => {
          console.warn('🔊 Could not play beep sound:', err);
          // Fallback: you could show a visual notification if audio fails
        });
    } else {
      console.warn('🔊 Audio element not available');
    }
  };

  // Cleanup function
  const cleanup = () => {
    console.log('Cleaning up real-time recognition...');
    isMountedRef.current = false;
    
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }

    if (recognitionTimeoutRef.current) {
      clearTimeout(recognitionTimeoutRef.current);
      recognitionTimeoutRef.current = null;
    }
    
    // Stop camera on backend
    if (cameraActiveRef.current || backendCameraActive || isScanning) {
      stopBackendCamera();
    }
  };

  const fetchTotalMahasiswa = async (kelasIdOrKelasId) => {
    // Debug: Check what we're actually passing
    console.log('🔍 fetchTotalMahasiswa called with:', kelasIdOrKelasId);
    console.log('🔍 kelasId from params:', kelasId);
    console.log('🔍 kelasMataKuliahData:', kelasMataKuliahData);
    
    // Determine which ID to use
    let targetKelasId;
    
    if (kelasIdOrKelasId) {
      // If a specific kelas_id is passed, use that
      targetKelasId = kelasIdOrKelasId;
      console.log('🔍 Using passed kelas_id:', targetKelasId);
    } else if (kelasMataKuliahData?.kelas?.id) {
      // Use kelas.id from kelasMataKuliahData
      targetKelasId = kelasMataKuliahData.kelas.id;
      console.log('🔍 Using kelasMataKuliahData.kelas.id:', targetKelasId);
    } else {
      // Last resort: try using kelasId from params (this might be kelas_mata_kuliah_id)
      targetKelasId = kelasId;
      console.log('🔍 Using kelasId from params (might be wrong):', targetKelasId);
    }
    
    if (!targetKelasId) {
      console.warn('⚠️ fetchTotalMahasiswa: No valid kelas_id available');
      return 0;
    }
    
    try {
      // IMPORTANT: We need to use the kelas_mata_kuliah_id (kelasId from params) for the API call
      // But we need the actual kelas_id for the database query
      console.log(`📊 Fetching total mahasiswa for kelas_mata_kuliah_id: ${kelasId}`);
      
      // Use kelasId (which is kelas_mata_kuliah_id) for the API route
      const response = await api.get(`/kelas-mata-kuliah/${kelasId}/mahasiswa/count`);
      
      console.log('📊 API Response:', response.data);
      const total = response.data.total_mahasiswa || 0;
      
      console.log(`📊 Total mahasiswa found: ${total}`);
      setTotalMahasiswaDiKelas(total);
      
      return total;
    } catch (err) {
      console.error("❌ Gagal mengambil total mahasiswa:", err);
      console.error("❌ Error details:", {
        status: err.response?.status,
        statusText: err.response?.statusText,
        data: err.response?.data,
        url: err.config?.url
      });
      
      // If 404, the route might not be registered or the ID is wrong
      if (err.response?.status === 404) {
        console.error("❌ 404 Error - Check:");
        console.error("   1. Is the route registered in Flask?");
        console.error("   2. Is the kelas_mata_kuliah_id correct?");
        console.error("   3. Does the kelas_mata_kuliah exist in database?");
      }
      
      setTotalMahasiswaDiKelas(0);
      return 0;
    }
  };

  const fetchSubjectData = async () => {
    try {
      console.log('📡 Fetching subject data for code:', subjectCode);
      setLoading(true);
      setError(''); 
      
      const response = await api.get(`/mata-kuliah/kode/${subjectCode}`);
      console.log('📡 Subject data response:', response.data);
      
      const subject = response.data.mataKuliah || response.data || null;
      setSubjectData(subject);
      
      if (!subject) {
        throw new Error('Data mata kuliah tidak ditemukan');
      }
      
      console.log('✅ Subject data loaded:', subject);
    } catch (err) {
      console.error('❌ Error fetching subject data:', err);
      const errorMessage = err.response?.data?.message || err.message || 'Gagal memuat data mata kuliah';
      setError('Gagal memuat data mata kuliah: ' + errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const fetchKelasMataKuliahData = async () => {
    try {
      console.log('📡 Fetching kelas mata kuliah data for ID:', kelasId);
      setLoading(true);
      setError(''); 
      
      const response = await api.get(`/kelas-mata-kuliah/${kelasId}`);
      console.log('📡 Kelas mata kuliah data response:', response.data);
      
      const kelasMataKuliah = response.data.kelas_mata_kuliah || response.data || null;
      setKelasMataKuliahData(kelasMataKuliah);
      
      if (!kelasMataKuliah) {
        throw new Error('Data kelas mata kuliah tidak ditemukan');
      }
      
      console.log('✅ Kelas mata kuliah data loaded:', kelasMataKuliah);
    } catch (err) {
      console.error('❌ Error fetching kelas mata kuliah data:', err);
      const errorMessage = err.response?.data?.message || err.message || 'Gagal memuat data kelas mata kuliah';
      setError('Gagal memuat data kelas mata kuliah: ' + errorMessage);
    } finally {
      setLoading(false);
    }
  };

  // UPDATED: fetchTodayAttendance with proper date handling
  const fetchTodayAttendance = async (totalMahasiswaOverride = null) => {
    // Guard clause: Ensure data needed for the API call is ready
    if (!kelasMataKuliahData?.kelas?.id || !kelasMataKuliahData?.mata_kuliah?.id || !pertemuan || !selectedDate) {
      console.warn('Cannot fetch attendance: kelas_id, mata_kuliah_id, pertemuan, or selectedDate is not available yet.');
      return;
    }

    try {
      // Prepare parameters for the API call - UPDATED with selectedDate
      const idKelasSpesifik = kelasMataKuliahData.kelas.id;
      const idMataKuliahSpesifik = kelasMataKuliahData.mata_kuliah.id;

      console.log(`📡 Fetching attendance for kelas_id: ${idKelasSpesifik}, mata_kuliah_id: ${idMataKuliahSpesifik}, pertemuan: ${pertemuan}, tanggal: ${selectedDate}`);

      // Call the API with specific filters including pertemuan and selectedDate
      const resp = await api.get('/presensi/list', {
        params: {
          kelas_id: idKelasSpesifik,
          mata_kuliah_id: idMataKuliahSpesifik,
          pertemuan: pertemuan,
          tanggal: selectedDate // Use selectedDate instead of today
        }
      });

      const data = resp.data;
      // Filter only for students who are marked as 'Hadir' for this specific pertemuan
      const present = data.presensi ? data.presensi.filter(p => 
        p.status_kehadiran === 'Hadir' && p.pertemuan === pertemuan
      ) : [];

      // Deduplication using a Map to ensure each student appears only once
      const attendanceMap = new Map();
      present.forEach(item => {
        const key = item.mahasiswa?.npm;
        // Only add to map if the student has an NPM and is not already in the list
        if (key && !attendanceMap.has(key)) {
          attendanceMap.set(key, item);
        }
      });
      const uniquePresentList = Array.from(attendanceMap.values());

      // Update the list of students who have attended
      setAttendanceList(uniquePresentList);

      // PERBAIKAN: Gunakan totalMahasiswaOverride jika disediakan, atau state yang ada
      const currentTotal = totalMahasiswaOverride !== null ? totalMahasiswaOverride : totalMahasiswaDiKelas;
      const hadirCount = uniquePresentList.length;
      const alphaCount = Math.max(0, currentTotal - hadirCount);

      // Update statistics
      setAttendanceStats({ 
        total: currentTotal, 
        hadir: hadirCount, 
        alpha: alphaCount 
      });

      console.log('✅ Attendance loaded for specific class and pertemuan:', { 
        total: currentTotal, 
        present: hadirCount, 
        alpha: alphaCount,
        pertemuan: pertemuan,
        date: selectedDate
      });

    } catch (err) {
      console.error('❌ Error fetching specific attendance:', err);
      setError('Gagal memuat data presensi: ' + (err.response?.data?.message || err.message));
    }
  };

  const testBackendCamera = async () => {
    try {
      console.log('📷 Testing backend camera...');
      setServerStatus('testing');
      
      const resp = await api.get('/presensi/camera-test');
      console.log('📷 Camera test response:', resp.data);
      
      if (resp.data.success) {
        setSystemInfo(resp.data.system_info);
        setServerStatus('connected');
        console.log('✅ Backend camera available');
      } else {
        setServerStatus('error');
        throw new Error(resp.data.message || 'Backend camera tidak tersedia');
      }
    } catch (err) {
      console.error('❌ Backend camera test failed:', err);
      setServerStatus('disconnected');
      setError('Gagal menghubungi backend camera: ' + (err.response?.data?.message || err.message));
    }
  };

  // Start real-time recognition
  const startRealTimeRecognition = async () => {
    if (!isMountedRef.current) return;
    
    console.log('🔄 Starting real-time recognition...');
    setError('');
    setSuccess('');
    setIsStartingCamera(true);
    
    try {
      console.log('📡 API call: starting camera...');
      const resp = await api.post('/presensi/camera-start');
      console.log('📡 Camera start response:', resp.data);
      
      if (resp.data.success) {
        cameraActiveRef.current = true;
        setBackendCameraActive(true);
        setIsScanning(true);
        console.log('✅ Camera started, launching real-time capture...');
        startRealTimeCapture();
      } else {
        throw new Error(resp.data.message || 'Gagal mengaktifkan kamera');
      }
    } catch (err) {
      console.error('❌ Failed to start camera:', err);
      setError('Gagal mengaktifkan kamera: ' + (err.response?.data?.message || err.message));
      setBackendCameraActive(false);
    } finally {
      setIsStartingCamera(false);
    }
  };

  // Clear recognition result after timeout
  const clearRecognitionResult = () => {
    if (recognitionTimeoutRef.current) {
      clearTimeout(recognitionTimeoutRef.current);
    }
    
    recognitionTimeoutRef.current = setTimeout(() => {
      if (isMountedRef.current) {
        setRecognitionResult(null);
      }
    }, 3000); // Clear after 3 seconds
  };

  // startRealTimeCapture with proper date handling
  const startRealTimeCapture = () => {
    if (!isMountedRef.current) return;
    
    intervalRef.current = setInterval(async () => {
      if (!isMountedRef.current || !cameraActiveRef.current) {
        stopRealTimeRecognition();
        return;
      }

      if (!subjectCode || !kelasId || !pertemuan || !selectedDate) {
        console.error('No subject code, kelas mata kuliah ID, pertemuan, or selectedDate available for frame capture');
        setError('Informasi mata kuliah, kelas mata kuliah, pertemuan, atau tanggal tidak lengkap.');
        stopRealTimeRecognition();
        return;
      }

      try {
        // Capture frame and perform real-time multi-face recognition
        const formData = new FormData();
        formData.append('mata_kuliah_kode', subjectCode);
        formData.append('kelas_id', kelasMataKuliahData?.kelas_id || kelasId);
        formData.append('pertemuan', pertemuan);
        formData.append('tanggal', selectedDate);
        formData.append('real_time', 'true');

        const response = await api.post('/presensi/camera-capture-frame', formData, { 
          headers: { 'Content-Type': 'multipart/form-data' }, 
          timeout: 10000 
        });

        if (!isMountedRef.current) return;

        if (response.data.success && response.data.frame_base64) {
          setCameraFrame(response.data.frame_base64);

          // Store metrics data when available
          if (response.data.detection_metrics) {
            setDetectionMetrics(response.data.detection_metrics);
          }

          // Process multi-face results
          const facesDetected = response.data.faces_detected || 0;
          const recognizedFaces = response.data.recognized_faces || [];
          const batchSummary = response.data.batch_summary || {};

          if (facesDetected > 0) {
            // Check for any successful attendance recordings
            const successfulAttendance = recognizedFaces.filter(face => face.attendance_recorded);
            const alreadyAttended = recognizedFaces.filter(face => face.already_attended);
            const antiSpoofingFailed = recognizedFaces.filter(face => face.recognized && !face.liveness_passed);
            const recognizedButNotRecorded = recognizedFaces.filter(face => 
              face.recognized && face.liveness_passed && !face.attendance_recorded && !face.already_attended
            );

            // Play success beep if any attendance was recorded
            if (successfulAttendance.length > 0) {
              playSuccessBeep();
              
              // Show success result
              setRecognitionResult({
                success: true,
                batchMode: true,
                totalFaces: facesDetected,
                successfulAttendance: successfulAttendance,
                alreadyAttended: alreadyAttended,
                antiSpoofingFailed: antiSpoofingFailed,
                message: `✅ ${successfulAttendance.length} presensi berhasil dicatat dari ${facesDetected} wajah terdeteksi!`,
                detection_metrics: response.data.detection_metrics,
                batch_summary: batchSummary
              });
              
              // Refresh attendance data
              await fetchTodayAttendance();
              
              // Clear after showing success
              clearRecognitionResult();
              
            } else if (alreadyAttended.length > 0) {
              // Some students already attended
              setRecognitionResult({
                success: false,
                batchMode: true,
                totalFaces: facesDetected,
                alreadyAttended: alreadyAttended,
                antiSpoofingFailed: antiSpoofingFailed,
                recognizedButNotRecorded: recognizedButNotRecorded,
                message: `ℹ️ ${alreadyAttended.length} mahasiswa sudah melakukan presensi dari ${facesDetected} wajah`,
                detection_metrics: response.data.detection_metrics,
                batch_summary: batchSummary
              });
              
              // Refresh data even for already attended
              await fetchTodayAttendance();
              
              // Shorter timeout for already attended
              if (recognitionTimeoutRef.current) {
                clearTimeout(recognitionTimeoutRef.current);
              }
              recognitionTimeoutRef.current = setTimeout(() => {
                if (isMountedRef.current) {
                  setRecognitionResult(null);
                }
              }, 2000);
              
            } else if (antiSpoofingFailed.length > 0) {
              // Anti-spoofing failed for some faces
              setRecognitionResult({
                success: false,
                batchMode: true,
                totalFaces: facesDetected,
                antiSpoofingFailed: antiSpoofingFailed,
                recognizedButNotRecorded: recognizedButNotRecorded,
                message: `❌ ${antiSpoofingFailed.length} wajah gagal anti-spoofing dari ${facesDetected} wajah terdeteksi`,
                detection_metrics: response.data.detection_metrics,
                batch_summary: batchSummary
              });
              
              await fetchTodayAttendance();
              
              if (recognitionTimeoutRef.current) {
                clearTimeout(recognitionTimeoutRef.current);
              }
              recognitionTimeoutRef.current = setTimeout(() => {
                if (isMountedRef.current) {
                  setRecognitionResult(null);
                }
              }, 3000);
              
            } else if (recognizedButNotRecorded.length > 0) {
              // Some faces recognized but not recorded (non-real-time mode)
              setRecognitionResult({
                success: true,
                batchMode: true,
                totalFaces: facesDetected,
                recognizedButNotRecorded: recognizedButNotRecorded,
                message: `✓ ${recognizedButNotRecorded.length} mahasiswa teridentifikasi dari ${facesDetected} wajah`,
                detection_metrics: response.data.detection_metrics,
                batch_summary: batchSummary
              });
              
              await fetchTodayAttendance();
              
              if (recognitionTimeoutRef.current) {
                clearTimeout(recognitionTimeoutRef.current);
              }
              recognitionTimeoutRef.current = setTimeout(() => {
                if (isMountedRef.current) {
                  setRecognitionResult(null);
                }
              }, 2000);
              
            } else {
              // Faces detected but none recognized
              setRecognitionResult({
                success: false,
                batchMode: true,
                totalFaces: facesDetected,
                message: `❌ ${facesDetected} wajah terdeteksi tapi tidak ada yang dikenali atau terdaftar`,
                detection_metrics: response.data.detection_metrics,
                batch_summary: batchSummary
              });
              
              await fetchTodayAttendance();
              
              if (recognitionTimeoutRef.current) {
                clearTimeout(recognitionTimeoutRef.current);
              }
              recognitionTimeoutRef.current = setTimeout(() => {
                if (isMountedRef.current) {
                  setRecognitionResult(null);
                }
              }, 2000);
            }
          } else {
            // NO FACES DETECTED
            if (recognitionResult && !recognitionResult.success) {
              setRecognitionResult(null);
            }
          }
        }
      } catch (err) {
        if (!isMountedRef.current) return;
        
        console.error('Real-time multi-face recognition error:', err);
        if (err.response?.status === 400) {
          setError('Error: ' + (err.response?.data?.message || 'Permintaan tidak valid. Menghentikan deteksi.'));
          stopRealTimeRecognition();
        } else {
          setError('Error dalam pengenalan wajah: ' + (err.response?.data?.message || err.message));
        }
      }
    }, 100);
  };

  // Function to show detailed metrics
  const showDetailedMetrics = () => {
    // Update metrics state with data from recognitionResult if available
    if (recognitionResult) {
      if (recognitionResult.detection_metrics) {
        setDetectionMetrics(recognitionResult.detection_metrics);
      }
      
      // For batch mode, compile anti-spoofing metrics from all faces
      if (recognitionResult.batchMode) {
        const allFaces = [
          ...(recognitionResult.successfulAttendance || []),
          ...(recognitionResult.alreadyAttended || []),
          ...(recognitionResult.antiSpoofingFailed || []),
          ...(recognitionResult.recognizedButNotRecorded || [])
        ];
        
        if (allFaces.length > 0) {
          // Calculate aggregate metrics
          const aggregateMetrics = {
            total_faces_processed: allFaces.length,
            average_liveness_score: allFaces.reduce((sum, face) => sum + (face.liveness_score || 0), 0) / allFaces.length,
            liveness_passed_count: allFaces.filter(face => face.liveness_passed).length,
            liveness_failed_count: allFaces.filter(face => !face.liveness_passed).length,
            average_similarity: allFaces.reduce((sum, face) => sum + (face.similarity || 0), 0) / allFaces.length,
            individual_face_details: allFaces.map(face => ({
              face_index: face.face_index,
              student_name: face.student?.nama || 'Unknown',
              liveness_score: face.liveness_score,
              similarity: face.similarity,
              liveness_details: face.liveness_details
            }))
          };
          
          setAntiSpoofingMetrics(aggregateMetrics);
        }
      }
      
      if (recognitionResult.performance_metrics) {
        setPerformanceMetrics(recognitionResult.performance_metrics);
      }
    }
    setShowMetricsModal(true);
  };

  // Function to format metrics for display
  const formatMetricsForDisplay = () => {
    if (!detectionMetrics && !antiSpoofingMetrics && !performanceMetrics) {
      return null;
    }

    return {
      detection: detectionMetrics || {},
      antiSpoofing: antiSpoofingMetrics || {},
      performance: performanceMetrics || {}
    };
  };

  const stopRealTimeRecognition = async () => {
    console.log('🛑 Stopping real-time recognition...');
    cameraActiveRef.current = false;
    setIsScanning(false);
    
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
    
    if (recognitionTimeoutRef.current) {
      clearTimeout(recognitionTimeoutRef.current);
      recognitionTimeoutRef.current = null;
    }

    setBackendCameraActive(false);
    setCameraFrame(null);
    setRecognitionResult(null);
    
    try { 
      await api.post('/presensi/camera-stop'); 
      console.log('✅ Camera stopped');
    } catch (err) {
      console.error('⚠️ Error stopping camera:', err);
    }
  };

  const stopBackendCamera = stopRealTimeRecognition;
  
  const handleBackToDashboard = () => {
    if (backendCameraActive) {
      stopRealTimeRecognition();
    }
    navigate('/lecturer-dashboard');
  };

  const clearMessages = () => {
    setError('');
    setSuccess('');
  };

  // Reset verification
  const resetVerification = () => {
    cleanup();
    
    setIsScanning(false);
    setBackendCameraActive(false);
    setCameraFrame(null);
    setError(null);
    setRecognitionResult(null);
    
    isMountedRef.current = true;
    testBackendCamera();
  };

  // NEW: Handle date change
  const handleDateChange = (newDate) => {
    console.log('📅 Date changed to:', newDate);
    setSelectedDate(newDate);
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'connected': return 'bg-green-500';
      case 'testing': return 'bg-yellow-500';
      case 'error': return 'bg-red-500';
      case 'disconnected': return 'bg-red-500';
      default: return 'bg-gray-500';
    }
  };

  const getStatusText = (status) => {
    switch (status) {
      case 'connected': return 'Server Terhubung';
      case 'testing': return 'Menguji Koneksi...';
      case 'error': return 'Server Error';
      case 'disconnected': return 'Server Terputus';
      default: return 'Status Tidak Diketahui';
    }
  };

  const formatDateTime = (dateString) => {
    if (!dateString) return '-';
    return new Date(dateString).toLocaleString('id-ID');
  };

  const formatDate = (dateString) => {
    if (!dateString) return '-';
    return new Date(dateString).toLocaleDateString('id-ID', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  // Enhanced loading check - loading when either subject or kelas mata kuliah data is missing
  if (loading && (!subjectData || !kelasMataKuliahData)) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center">
        <div className="text-center">
          <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mb-4"></div>
          <p className="text-gray-600">Memuat data mata kuliah dan kelas...</p>
          <p className="text-sm text-gray-500 mt-2">Kode: {subjectCode}</p>
          <p className="text-sm text-gray-500">Kelas Mata Kuliah ID: {kelasId}</p>
        </div>
      </div>
    );
  }

  // Show error state if data is missing
  if (!loading && (!subjectData || !kelasMataKuliahData)) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center">
        <div className="text-center">
          <div className="text-red-600 mb-4">
            <svg className="w-16 h-16 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
          <h1 className="text-xl font-bold text-gray-900 mb-2">Data Tidak Ditemukan</h1>
          <p className="text-gray-600 mb-2">Kode mata kuliah: {subjectCode}</p>
          <p className="text-gray-600 mb-4">Kelas Mata Kuliah ID: {kelasId}</p>
          {!subjectData && <p className="text-red-600 text-sm">• Data mata kuliah tidak ditemukan</p>}
          {!kelasMataKuliahData && <p className="text-red-600 text-sm">• Data kelas mata kuliah tidak ditemukan</p>}
          <button 
            onClick={handleBackToDashboard}
            className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors mt-4"
          >
            Kembali ke Dashboard
          </button>
        </div>
      </div>
    );
  }

  const MetricsModal = ({ isOpen, onClose, metrics }) => {
    if (!isOpen || !metrics) return null;

    return (
      <div 
          className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              onClose();
            }
          }}
        >
        <div 
          className="bg-white rounded-lg max-w-5xl w-full max-h-[95vh] overflow-y-auto"
          onClick={(e) => e.stopPropagation()}
        >          
          <div className="p-6">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-2xl font-bold text-gray-900">
                Laporan Detail Deteksi {metrics.detection?.batch_processing ? '(Batch Mode)' : ''}
              </h2>
              <button
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  onClose();
                }}
                className="text-gray-400 hover:text-gray-600 text-2xl font-bold focus:outline-none hover:bg-gray-100 rounded-full w-8 h-8 flex items-center justify-center"
              >
                ×
              </button>
            </div>

            <div className="space-y-6">
              {/* Batch Processing Summary */}
              {metrics.detection?.batch_processing && (
                <div className="bg-indigo-50 rounded-lg p-4">
                  <h3 className="text-lg font-semibold text-indigo-800 mb-3">🔍 Ringkasan Batch Processing</h3>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <div className="bg-white rounded p-3 text-center">
                      <div className="text-2xl font-bold text-indigo-600">
                        {metrics.detection.faces_processed || 0}
                      </div>
                      <div className="text-sm text-gray-600">Total Wajah</div>
                    </div>
                    
                    {metrics.antiSpoofing?.liveness_passed_count !== undefined && (
                      <div className="bg-white rounded p-3 text-center">
                        <div className="text-2xl font-bold text-green-600">
                          {metrics.antiSpoofing.liveness_passed_count}
                        </div>
                        <div className="text-sm text-gray-600">Liveness Passed</div>
                      </div>
                    )}
                    
                    {metrics.antiSpoofing?.liveness_failed_count !== undefined && (
                      <div className="bg-white rounded p-3 text-center">
                        <div className="text-2xl font-bold text-red-600">
                          {metrics.antiSpoofing.liveness_failed_count}
                        </div>
                        <div className="text-sm text-gray-600">Liveness Failed</div>
                      </div>
                    )}
                    
                    {metrics.detection.average_similarity && (
                      <div className="bg-white rounded p-3 text-center">
                        <div className="text-2xl font-bold text-blue-600">
                          {(metrics.detection.average_similarity * 100).toFixed(1)}%
                        </div>
                        <div className="text-sm text-gray-600">Avg. Similarity</div>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Detection Metrics */}
              {metrics.detection && Object.keys(metrics.detection).length > 0 && (
                <div className="bg-blue-50 rounded-lg p-4">
                  <h3 className="text-lg font-semibold text-blue-800 mb-3">📊 Metrik Deteksi Wajah</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {metrics.detection.total_detection_time_seconds && (
                      <div className="bg-white rounded p-3">
                        <div className="text-sm text-gray-600">Total Waktu Deteksi</div>
                        <div className="text-lg font-semibold text-blue-600">
                          {metrics.detection.total_detection_time_seconds}s
                        </div>
                      </div>
                    )}
                    
                    {metrics.detection.face_detection_time_seconds && (
                      <div className="bg-white rounded p-3">
                        <div className="text-sm text-gray-600">Waktu Deteksi Wajah</div>
                        <div className="text-lg font-semibold text-blue-600">
                          {(metrics.detection.face_detection_time_seconds * 1000).toFixed(1)}ms
                        </div>
                      </div>
                    )}
                    
                    {metrics.detection.faces_processed && (
                      <div className="bg-white rounded p-3">
                        <div className="text-sm text-gray-600">Wajah Diproses</div>
                        <div className="text-lg font-semibold text-blue-600">
                          {metrics.detection.faces_processed} wajah
                        </div>
                      </div>
                    )}
                    
                    {metrics.detection.average_similarity && (
                      <div className="bg-white rounded p-3">
                        <div className="text-sm text-gray-600">Rata-rata Similarity</div>
                        <div className="text-lg font-semibold text-blue-600">
                          {(metrics.detection.average_similarity * 100).toFixed(2)}%
                        </div>
                      </div>
                    )}
                    
                    {metrics.detection.average_liveness_score && (
                      <div className="bg-white rounded p-3">
                        <div className="text-sm text-gray-600">Rata-rata Liveness Score</div>
                        <div className="text-lg font-semibold text-blue-600">
                          {metrics.detection.average_liveness_score.toFixed(4)}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Individual Face Details */}
              {metrics.antiSpoofing?.individual_face_details && (
                <div className="bg-green-50 rounded-lg p-4">
                  <h3 className="text-lg font-semibold text-green-800 mb-3">👥 Detail Per Wajah</h3>
                  <div className="space-y-3 max-h-96 overflow-y-auto">
                    {metrics.antiSpoofing.individual_face_details.map((face, index) => (
                      <div key={index} className="bg-white rounded p-4 border-l-4 border-green-400">
                        <div className="flex justify-between items-start mb-2">
                          <div>
                            <h4 className="font-semibold text-gray-900">
                              Wajah #{face.face_index + 1}: {face.student_name}
                            </h4>
                            <div className="text-sm text-gray-600">
                              Similarity: {(face.similarity * 100).toFixed(2)}% | 
                              Liveness: {face.liveness_score?.toFixed(4) || 'N/A'}
                            </div>
                          </div>
                          <div className={`px-2 py-1 rounded text-xs font-semibold ${
                            face.liveness_score >= 0.7 
                              ? 'bg-green-100 text-green-800' 
                              : 'bg-red-100 text-red-800'
                          }`}>
                            {face.liveness_score >= 0.7 ? 'PASSED' : 'FAILED'}
                          </div>
                        </div>
                        
                        {face.liveness_details && (
                          <div className="grid grid-cols-2 md:grid-cols-5 gap-2 mt-2">
                            {Object.entries(face.liveness_details).map(([key, value]) => (
                              <div key={key} className="text-center">
                                <div className="text-xs text-gray-500 capitalize">
                                  {key.replace('_', ' ')}
                                </div>
                                <div className="text-sm font-medium">
                                  {typeof value === 'number' ? value.toFixed(3) : value}
                                </div>
                                <div className="w-full bg-gray-200 rounded-full h-1 mt-1">
                                  <div 
                                    className="h-1 rounded-full bg-green-500"
                                    style={{ 
                                      width: `${Math.min((typeof value === 'number' ? value : 0) * 100, 100)}%` 
                                    }}
                                  ></div>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Aggregate Anti-Spoofing Metrics */}
              {metrics.antiSpoofing && Object.keys(metrics.antiSpoofing).length > 0 && (
                <div className="bg-green-50 rounded-lg p-4">
                  <h3 className="text-lg font-semibold text-green-800 mb-3">🛡️ Metrik Anti-Spoofing Agregat</h3>
                  
                  {metrics.antiSpoofing.average_liveness_score !== undefined && (
                    <div className="mb-4 bg-white rounded p-4">
                      <div className="flex justify-between items-center mb-2">
                        <span className="text-sm text-gray-600">Rata-rata Liveness Score</span>
                        <span className={`px-2 py-1 rounded text-sm font-semibold ${
                          metrics.antiSpoofing.average_liveness_score >= 0.7 
                            ? 'bg-green-100 text-green-800' 
                            : 'bg-red-100 text-red-800'
                        }`}>
                          {metrics.antiSpoofing.liveness_passed_count || 0}/{metrics.antiSpoofing.total_faces_processed || 0} PASSED
                        </span>
                      </div>
                      <div className="text-2xl font-bold text-green-600">
                        {metrics.antiSpoofing.average_liveness_score.toFixed(4)} / 0.7000
                      </div>
                      <div className="w-full bg-gray-200 rounded-full h-2 mt-2">
                        <div 
                          className={`h-2 rounded-full ${
                            metrics.antiSpoofing.average_liveness_score >= 0.7 ? 'bg-green-500' : 'bg-red-500'
                          }`}
                          style={{ 
                            width: `${Math.min((metrics.antiSpoofing.average_liveness_score / 0.7) * 100, 100)}%` 
                          }}
                        ></div>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Performance Metrics */}
              {metrics.performance && Object.keys(metrics.performance).length > 0 && (
                <div className="bg-purple-50 rounded-lg p-4">
                  <h3 className="text-lg font-semibold text-purple-800 mb-3">⚡ Metrik Performa Sistem</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                    {Object.entries(metrics.performance).map(([key, value]) => (
                      <div key={key} className="bg-white rounded p-3">
                        <div className="text-sm text-gray-600 capitalize">
                          {key.replace(/_/g, ' ').replace('mb', 'MB').replace('percent', '%')}
                        </div>
                        <div className="text-lg font-semibold text-purple-600">
                          {typeof value === 'boolean' ? (value ? 'Yes' : 'No') : value}
                          {key.includes('mb') ? ' MB' : ''}
                          {key.includes('percent') ? '%' : ''}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Technical Summary */}
              <div className="bg-gray-50 rounded-lg p-4">
                <h3 className="text-lg font-semibold text-gray-800 mb-3">📋 Ringkasan Teknis</h3>
                <div className="text-sm text-gray-600 space-y-2">
                  <p><strong>Mode Deteksi:</strong> {metrics.detection?.batch_processing ? 'Multi-Face Batch Processing' : 'Single Face Processing'}</p>
                  <p><strong>Metode Deteksi Wajah:</strong> InsightFace dengan model deep learning</p>
                  <p><strong>Algoritma Similarity:</strong> Cosine similarity pada face embedding</p>
                  <p><strong>Anti-Spoofing Methods:</strong></p>
                  <ul className="list-disc list-inside ml-4 space-y-1">
                    <li>Local Binary Pattern (LBP) untuk analisis tekstur</li>
                    <li>Motion detection menggunakan frame difference</li>
                    <li>Color distribution analysis untuk skin tone</li>
                    <li>Moire pattern detection untuk deteksi foto/layar</li>
                    <li>Depth estimation menggunakan edge density</li>
                  </ul>
                  {metrics.detection?.batch_processing && (
                    <p className="mt-2"><strong>Batch Processing:</strong> Memproses multiple wajah secara bersamaan dalam satu frame untuk efisiensi tinggi.</p>
                  )}
                </div>
              </div>
            </div>

            <div className="mt-6 flex justify-end">
              <button
                onClick={onClose}
                className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-gray-100 p-4">
      <div className="max-w-6xl mx-auto">
        
        {/* Header */}
        <div className="bg-white rounded-lg shadow-md p-6 mb-6">
          <div className="flex justify-between items-start">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Presensi Real-time Face Recognition</h1>
              {subjectData && kelasMataKuliahData && (
                <div className="mt-3">
                  {/* Main Subject Info with Pertemuan - Similar to your example format */}
                  <div className="mb-2">
                    <h2 className="text-xl font-semibold text-gray-800">
                      {subjectData.nama} ({subjectData.kode}) - Pertemuan {pertemuan}
                    </h2>
                  </div>
                  
                  {/* Class and Date Info */}
                  <div className="space-y-1">
                    <p className="text-gray-600 font-medium">
                      Kelas: {kelasMataKuliahData.kelas?.nama_kelas || 'N/A'}
                    </p>
                    <p className="text-gray-600">
                      {selectedDate ? formatDate(selectedDate) : new Date().toLocaleDateString('id-ID', { 
                        weekday: 'long', 
                        year: 'numeric', 
                        month: 'long', 
                        day: 'numeric' 
                      })}
                    </p>
                  </div>
                  
                  {/* Additional Pertemuan Badge */}
                  <div className="mt-3 inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-blue-100 text-blue-800">
                    <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.746 0 3.332.477 4.5 1.253v13C19.832 18.477 18.246 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
                    </svg>
                    Pertemuan ke-{pertemuan} dari 16 pertemuan
                  </div>
                </div>
              )}
            </div>
            <button
              onClick={handleBackToDashboard}
              className="px-4 py-2 text-gray-600 hover:text-gray-800 transition-colors hover:bg-gray-50 rounded-lg"
            >
              ← Kembali ke Dashboard
            </button>
          </div>
        </div>

        {/* Error Message */}
        {error && (
          <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-6">
            <div className="flex justify-between items-center">
              <div className="whitespace-pre-line">{error}</div>
              <button
                onClick={clearMessages}
                className="text-red-500 hover:text-red-700"
              >
                ×
              </button>
            </div>
          </div>
        )}

        {/* Server Status */}
        <div className="bg-white rounded-lg shadow-md p-6 mb-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className={`h-3 w-3 rounded-full ${getStatusColor(serverStatus)}`}></div>
              <span className="font-medium">{getStatusText(serverStatus)}</span>
              {isScanning && (
                <div className="flex items-center space-x-2 ml-4">
                  <div className="animate-pulse h-2 w-2 rounded-full bg-red-500"></div>
                  <span className="text-sm text-red-600 font-medium">LIVE</span>
                </div>
              )}
            </div>
            {serverStatus !== 'connected' && (
              <button
                onClick={testBackendCamera}
                className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
              >
                Coba Lagi
              </button>
            )}
          </div>
        </div>

        {/* Main Content */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          
          {/* Camera View */}
          <div className="lg:col-span-2 bg-white rounded-lg shadow-md p-6">
            <h2 className="text-xl font-semibold mb-4">Kamera Presensi Real-time</h2>
            <div className="aspect-video bg-gray-200 rounded-lg overflow-hidden mb-4 relative">
              {backendCameraActive && cameraFrame ? (
                <img
                  src={`data:image/jpeg;base64,${cameraFrame}`}
                  alt="Real-time camera feed"
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-gray-500">
                  <div className="text-center">
                    <svg className="w-16 h-16 mx-auto mb-4 opacity-50" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
                    </svg>
                    <p className="text-lg opacity-75">Kamera tidak aktif</p>
                  </div>
                </div>
              )}

              {/* Real-time indicator */}
              {isScanning && (
                <div className="absolute bottom-4 right-4 bg-black bg-opacity-70 text-white px-3 py-1 rounded-full text-sm flex items-center">
                  <div className="animate-pulse h-2 w-2 rounded-full bg-red-500 mr-2"></div>
                  Real-time Detection
                </div>
              )}
            </div>

            {/* Camera Controls */}
            <div className="flex justify-center space-x-4">
              {!backendCameraActive && serverStatus === 'connected' && (
                <button
                  onClick={startRealTimeRecognition}
                  disabled={isStartingCamera || !subjectData || !kelasMataKuliahData}
                  className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors font-semibold"
                >
                  {isStartingCamera ? (
                    <>
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white inline-block mr-2"></div>
                      Menginisialisasi...
                    </>
                  ) : (
                    'Mulai Deteksi Real-time'
                  )}
                </button>
              )}

              {isScanning && (
                <div className="flex space-x-3">
                  <button
                    onClick={stopRealTimeRecognition}
                    className="px-6 py-3 bg-red-600 text-white rounded-lg hover:bg-red-700 font-semibold"
                  >
                    Hentikan Deteksi
                  </button>
                  <button
                    onClick={resetVerification}
                    className="px-6 py-3 bg-gray-600 text-white rounded-lg hover:bg-gray-700"
                  >
                    Reset
                  </button>
                </div>
              )}

              {backendCameraActive && !isScanning && (
                <div className="flex space-x-3">
                  <button
                    onClick={startRealTimeRecognition}
                    className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-semibold"
                  >
                    Mulai Deteksi
                  </button>
                  <button
                    onClick={resetVerification}
                    className="px-6 py-3 bg-gray-600 text-white rounded-lg hover:bg-gray-700"
                  >
                    Reset
                  </button>
                </div>
              )}

              {(detectionMetrics || antiSpoofingMetrics || performanceMetrics) && (
                <button
                  onClick={showDetailedMetrics}
                  className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 text-sm"
                  title="Lihat detail metrik deteksi terakhir"
                >
                  📊 Detail Metrik
                </button>
              )}
            </div>
          </div>

            {/* Attendance List */}
            <div className="bg-white rounded-lg shadow-md p-6">
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-lg font-semibold">Sudah Absen</h3>
                <div className="text-sm text-gray-500">
                  {attendanceStats.hadir}/{attendanceStats.total}
                </div>
              </div>

              {/* Stats */}
              <div className="grid grid-cols-3 gap-2 mb-4">
                <div className="text-center p-2 bg-green-50 rounded">
                  <div className="text-green-600 font-bold">{attendanceStats.hadir}</div>
                  <div className="text-xs text-gray-500">Hadir</div>
                </div>
                <div className="text-center p-2 bg-red-50 rounded">
                  <div className="text-red-600 font-bold">{attendanceStats.alpha}</div>
                  <div className="text-xs text-gray-500">Alpha</div>
                </div>
                <div className="text-center p-2 bg-gray-50 rounded">
                  <div className="text-gray-600 font-bold">{attendanceStats.total}</div>
                  <div className="text-xs text-gray-500">Total</div>
                </div>
              </div>

              {/* Attendance List */}
              <div className="max-h-96 overflow-y-auto">
                {attendanceList.length > 0 ? (
                  <div className="space-y-2">
                    {attendanceList.map((attendance, index) => (
                      <div 
                        key={index} 
                        className="flex items-center justify-between p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors"
                      >
                        <div className="flex-1">
                          <div className="font-medium text-sm">
                            {attendance.mahasiswa?.nama || 'N/A'}
                          </div>
                          <div className="text-xs text-gray-500">
                            {attendance.mahasiswa?.npm || 'N/A'}
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="text-xs text-green-600 font-medium">
                            ✓ Hadir
                          </div>
                          <div className="text-xs text-gray-400">
                            {formatDateTime(attendance.waktu_presensi)}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8">
                    <svg className="w-12 h-12 mx-auto text-gray-300 mb-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                    </svg>
                    <p className="text-gray-500 text-sm">Belum ada mahasiswa yang absen</p>
                  </div>
                )}
              </div>
            </div>          
        </div>        

        {/* Success Message */}
        {success && (
          <div className="mt-6 bg-green-100 border border-green-400 text-green-700 px-4 py-3 rounded">
            <div className="flex justify-between items-center">
              <div className="whitespace-pre-line">{success}</div>
              <button
                onClick={clearMessages}
                className="text-green-500 hover:text-green-700"
              >
                ×
              </button>
            </div>
          </div>
        )}
      </div>
      <MetricsModal 
        isOpen={showMetricsModal} 
        onClose={() => setShowMetricsModal(false)} 
        metrics={formatMetricsForDisplay()} 
      />
    </div>
  );
};

export default PresensiMataKuliah;