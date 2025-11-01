import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Save, X, Calendar, Clock, Hash } from 'lucide-react';
import useAuthStore from '../../store/authStore';
import api from '../../api';

const AddPertemuan = () => {
  const [formData, setFormData] = useState({
    mata_kuliah_id: '',
    kelas_id: '',
    tanggal: '',
    hari: '',
    jam_mulai: '',
    jam_selesai: '',
    jadwal: '', // This will be generated from jam_mulai and jam_selesai
    pertemuan: '',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [mataKuliahList, setMataKuliahList] = useState([]);
  const [availableKelas, setAvailableKelas] = useState([]);

  const { logout, user } = useAuthStore();
  const navigate = useNavigate();

  // Daftar hari dan jadwal yang valid sesuai backend enum
  const validHari = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu', 'Minggu'];
  const validJadwal = ['07:30-09:30', '10:00-12:00', '13:00-15:00', '15:30-17:30'];
  
  // Daftar jam yang tersedia
  const availableJam = [
    '07:30', '08:00', '08:30', '09:00', '09:30', '10:00', '10:30', '11:00', 
    '11:30', '12:00', '12:30', '13:00', '13:30', '14:00', '14:30', '15:00', 
    '15:30', '16:00', '16:30', '17:00', '17:30', '18:00'
  ];
  
  // Daftar pertemuan yang valid (1-16)
  const validPertemuan = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12', '13', '14', '15', '16'];

  // Load mata kuliah dosen saat komponen dimount
  useEffect(() => {
    loadMataKuliahByDosen();
  }, []);

  // Update hari otomatis ketika tanggal berubah
  useEffect(() => {
    if (formData.tanggal) {
      const date = new Date(formData.tanggal);
      const dayIndex = date.getDay();
      // Convert Sunday (0) to index 6, Monday (1) to index 0, etc.
      const adjustedIndex = dayIndex === 0 ? 6 : dayIndex - 1;
      const dayName = validHari[adjustedIndex];
      
      setFormData(prev => ({
        ...prev,
        hari: dayName
      }));
    }
  }, [formData.tanggal]);

  // Update jadwal ketika jam mulai atau jam selesai berubah
  useEffect(() => {
    if (formData.jam_mulai && formData.jam_selesai) {
      const newJadwal = `${formData.jam_mulai}-${formData.jam_selesai}`;
      setFormData(prev => ({
        ...prev,
        jadwal: newJadwal
      }));
    } else {
      setFormData(prev => ({
        ...prev,
        jadwal: ''
      }));
    }
  }, [formData.jam_mulai, formData.jam_selesai]);

  // Load kelas yang tersedia berdasarkan mata kuliah yang dipilih
  useEffect(() => {
    if (formData.mata_kuliah_id) {
      loadAvailableKelas(formData.mata_kuliah_id);
      // Reset kelas selection ketika mata kuliah berubah
      setFormData(prev => ({
        ...prev,
        kelas_id: ''
      }));
    } else {
      setAvailableKelas([]);
    }
  }, [formData.mata_kuliah_id]);

  const loadMataKuliahByDosen = async () => {
    try {
      // Load mata kuliah yang diampu oleh dosen yang login
      const response = await api.get(`/mata-kuliah/by-dosen/${user?.id}`);
      setMataKuliahList(response.data?.mata_kuliah || []);
    } catch (err) {
      console.error('Error loading mata kuliah:', err);
      if (err.response?.status === 401) {
        logout();
        navigate('/login');
      }
      setError('Gagal memuat data mata kuliah');
    }
  };

  const loadAvailableKelas = async (mataKuliahId) => {
    try {
      // Load kelas yang terkait dengan mata kuliah tertentu
      const response = await api.get(`/mata-kuliah/${mataKuliahId}/kelas`);
      setAvailableKelas(response.data?.kelas || []);
    } catch (err) {
      console.error('Error loading kelas for mata kuliah:', err);
      if (err.response?.status === 401) {
        logout();
        navigate('/login');
      }
      setError('Gagal memuat data kelas untuk mata kuliah ini');
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  // Validasi jam selesai harus lebih besar dari jam mulai
  const validateTimeRange = () => {
    if (formData.jam_mulai && formData.jam_selesai) {
      const [mulaiHour, mulaiMinute] = formData.jam_mulai.split(':').map(Number);
      const [selesaiHour, selesaiMinute] = formData.jam_selesai.split(':').map(Number);
      
      const mulaiTotalMinutes = mulaiHour * 60 + mulaiMinute;
      const selesaiTotalMinutes = selesaiHour * 60 + selesaiMinute;
      
      return selesaiTotalMinutes > mulaiTotalMinutes;
    }
    return true;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    // Validasi form
    if (!formData.mata_kuliah_id || !formData.kelas_id || !formData.tanggal || !formData.hari || !formData.jam_mulai || !formData.jam_selesai || !formData.pertemuan) {
      setError('Semua field harus diisi');
      return;
    }

    // Validasi jam selesai harus lebih besar dari jam mulai
    if (!validateTimeRange()) {
      setError('Jam selesai harus lebih besar dari jam mulai');
      return;
    }

    // Validasi enum values sesuai backend
    if (!validHari.includes(formData.hari)) {
      setError(`Hari harus salah satu dari: ${validHari.join(', ')}`);
      return;
    }

    if (!validPertemuan.includes(formData.pertemuan)) {
      setError(`Pertemuan harus salah satu dari: ${validPertemuan.join(', ')}`);
      return;
    }

    // Validasi tanggal tidak boleh di masa lampau
    const selectedDate = new Date(formData.tanggal);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    if (selectedDate < today) {
      setError('Tanggal pertemuan tidak boleh di masa lampau');
      return;
    }

    try {
      setLoading(true);
      setError('');
      setSuccess('');

      // Data yang akan dikirim ke backend sesuai dengan attendance routes
      const submitData = {
        mata_kuliah_id: parseInt(formData.mata_kuliah_id),
        kelas_id: parseInt(formData.kelas_id),
        tanggal: formData.tanggal,
        hari: formData.hari,
        jadwal: formData.jadwal, // Format: "07:30-09:30"
        pertemuan: formData.pertemuan
      };

      console.log('Sending data:', submitData); // Debug log

      // Gunakan endpoint attendance/create-session
      const response = await api.post('/presensi/create-session', submitData);
      
      if (response.data) {
        setSuccess('Sesi presensi berhasil dibuat! Semua mahasiswa di kelas telah ditambahkan ke daftar presensi dengan status awal "Alpha".');
        
        // Reset form
        setFormData({
          mata_kuliah_id: '',
          kelas_id: '',
          tanggal: '',
          hari: '',
          jam_mulai: '',
          jam_selesai: '',
          jadwal: '',
          pertemuan: '',
        });

        // Redirect setelah 3 detik
        setTimeout(() => {
          navigate('/lecturer-dashboard');
        }, 3000);
      }
      
    } catch (err) {
      console.error('Error creating attendance session:', err);
      console.error('Error response:', err.response?.data); // Debug log
      
      if (err.response?.status === 401) {
        setError('Sesi expired. Silakan login kembali.');
        logout();
        navigate('/login');
      } else if (err.response?.status === 409) {
        setError('Sesi presensi untuk mata kuliah dan kelas ini pada tanggal tersebut sudah ada');
      } else if (err.response?.status === 404) {
        if (err.response?.data?.message?.includes('Tidak ada mahasiswa')) {
          setError('Tidak ada mahasiswa yang terdaftar di kelas ini');
        } else if (err.response?.data?.message?.includes('Kelas tidak ditemukan')) {
          setError('Kelas tidak ditemukan');
        } else if (err.response?.data?.message?.includes('Mata kuliah tidak ditemukan')) {
          setError('Mata kuliah tidak ditemukan');
        } else {
          setError('Data tidak ditemukan');
        }
      } else if (err.response?.status === 400) {
        setError(err.response?.data?.message || 'Data tidak valid');
      } else {
        setError('Gagal membuat sesi presensi: ' + (err.response?.data?.message || err.message));
      }
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = () => {
    navigate('/lecturer-dashboard');
  };

  return (
    <div className="min-h-screen bg-gray-100 p-8">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="flex items-center mb-6">
          <button
            onClick={handleCancel}
            className="mr-4 p-2 text-gray-600 hover:text-gray-900 transition-colors"
          >
            <ArrowLeft className="w-6 h-6" />
          </button>
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Buat Sesi Presensi Baru</h1>
            <p className="text-gray-600 mt-1">Buat sesi presensi baru dan otomatis generate daftar kehadiran untuk semua mahasiswa</p>
          </div>
        </div>

        {/* Success Message */}
        {success && (
          <div className="mb-6 p-4 bg-green-100 border border-green-400 text-green-700 rounded-lg">
            <div className="flex items-center">
              <svg className="w-5 h-5 mr-2" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
              </svg>
              {success}
            </div>
          </div>
        )}

        {/* Error Message */}
        {error && (
          <div className="mb-6 p-4 bg-red-100 border border-red-400 text-red-700 rounded-lg">
            <div className="flex items-center">
              <svg className="w-5 h-5 mr-2" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
              </svg>
              {error}
            </div>
          </div>
        )}

        {/* Form */}
        <div className="bg-white rounded-lg shadow p-6">
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Mata Kuliah - PERTAMA */}
            <div>
              <label htmlFor="mata_kuliah_id" className="block text-sm font-medium text-gray-700 mb-2">
                Mata Kuliah <span className="text-red-500">*</span>
              </label>
              <select
                id="mata_kuliah_id"
                name="mata_kuliah_id"
                value={formData.mata_kuliah_id}
                onChange={handleInputChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                required
              >
                <option value="">Pilih Mata Kuliah</option>
                {mataKuliahList.map(mk => (
                  <option key={mk.id} value={mk.id}>
                    {mk.kode} - {mk.nama} ({mk.sks} SKS) - Sem {mk.semester} ({mk.tahun_ajaran})
                  </option>
                ))}
              </select>
              <p className="mt-1 text-sm text-gray-500">
                Pilih mata kuliah yang akan diadakan sesi presensi
              </p>
            </div>

            {/* Kelas - KEDUA */}
            <div>
              <label htmlFor="kelas_id" className="block text-sm font-medium text-gray-700 mb-2">
                Kelas <span className="text-red-500">*</span>
              </label>
              <select
                id="kelas_id"
                name="kelas_id"
                value={formData.kelas_id}
                onChange={handleInputChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                required
                disabled={!formData.mata_kuliah_id}
              >
                <option value="">Pilih Kelas</option>
                {availableKelas.map(kelas => (
                  <option key={kelas.id} value={kelas.id}>
                    {kelas.nama_kelas} - Semester {kelas.semester} ({kelas.tahun_ajaran})
                  </option>
                ))}
              </select>
              <p className="mt-1 text-sm text-gray-500">
                {!formData.mata_kuliah_id ? 'Pilih mata kuliah terlebih dahulu' : 
                 availableKelas.length === 0 ? 'Tidak ada kelas yang mengikuti mata kuliah ini' : 
                 'Kelas yang mengikuti mata kuliah yang dipilih'}
              </p>
            </div>

            {/* Pertemuan - KETIGA */}
            <div>
              <label htmlFor="pertemuan" className="block text-sm font-medium text-gray-700 mb-2">
                Pertemuan Ke- <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <select
                  id="pertemuan"
                  name="pertemuan"
                  value={formData.pertemuan}
                  onChange={handleInputChange}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 pl-10"
                  required
                >
                  <option value="">Pilih Pertemuan</option>
                  {validPertemuan.map(pertemuan => (
                    <option key={pertemuan} value={pertemuan}>
                      Pertemuan {pertemuan}
                    </option>
                  ))}
                </select>
                <Hash className="w-5 h-5 absolute left-3 top-2.5 text-gray-400" />
              </div>
              <p className="mt-1 text-sm text-gray-500">
                Pilih nomor pertemuan (1-16) sesuai dengan jadwal mata kuliah
              </p>
            </div>

            {/* Tanggal */}
            <div>
              <label htmlFor="tanggal" className="block text-sm font-medium text-gray-700 mb-2">
                Tanggal Pertemuan <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <input
                  type="date"
                  id="tanggal"
                  name="tanggal"
                  value={formData.tanggal}
                  onChange={handleInputChange}
                  min={new Date().toISOString().split('T')[0]}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 pl-10"
                  required
                />
                <Calendar className="w-5 h-5 absolute left-3 top-2.5 text-gray-400" />
              </div>
              {formData.hari && (
                <p className="mt-1 text-sm text-blue-600">
                  Hari: {formData.hari}
                </p>
              )}
            </div>

            {/* Jadwal - KELIMA - Dengan 2 Kolom */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Jadwal <span className="text-red-500">*</span>
              </label>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Jam Mulai */}
                <div>
                  <label htmlFor="jam_mulai" className="block text-xs font-medium text-gray-600 mb-1">
                    Jam Mulai
                  </label>
                  <div className="relative">
                    <select
                      id="jam_mulai"
                      name="jam_mulai"
                      value={formData.jam_mulai}
                      onChange={handleInputChange}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 pl-10"
                      required
                    >
                      <option value="">Pilih Jam Mulai</option>
                      {availableJam.map(jam => (
                        <option key={jam} value={jam}>{jam}</option>
                      ))}
                    </select>
                    <Clock className="w-4 h-4 absolute left-3 top-2.5 text-gray-400" />
                  </div>
                </div>

                {/* Jam Selesai */}
                <div>
                  <label htmlFor="jam_selesai" className="block text-xs font-medium text-gray-600 mb-1">
                    Jam Selesai
                  </label>
                  <div className="relative">
                    <select
                      id="jam_selesai"
                      name="jam_selesai"
                      value={formData.jam_selesai}
                      onChange={handleInputChange}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 pl-10"
                      required
                    >
                      <option value="">Pilih Jam Selesai</option>
                      {availableJam.map(jam => (
                        <option key={jam} value={jam}>{jam}</option>
                      ))}
                    </select>
                    <Clock className="w-4 h-4 absolute left-3 top-2.5 text-gray-400" />
                  </div>
                </div>
              </div>

              {/* Preview Jadwal */}
              {formData.jadwal && (
                <div className="mt-2 p-2 bg-blue-50 border border-blue-200 rounded text-sm">
                  <span className="text-blue-800">
                    <strong>Format Jadwal:</strong> {formData.jadwal}
                  </span>
                  {!validateTimeRange() && (
                    <div className="text-red-600 mt-1">
                      ⚠️ Jam selesai harus lebih besar dari jam mulai
                    </div>
                  )}
                </div>
              )}

              <p className="mt-1 text-sm text-gray-500">
                Pilih jam mulai dan jam selesai untuk membentuk jadwal pertemuan
              </p>
            </div>

            {/* Session Preview */}
            {formData.pertemuan && formData.hari && formData.jadwal && validateTimeRange() && (
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                <h4 className="text-sm font-medium text-blue-900 mb-2">Preview Sesi Presensi:</h4>
                <div className="text-blue-800 space-y-1">
                  <p><strong>Pertemuan:</strong> {formData.pertemuan}</p>
                  <p><strong>Hari & Jadwal:</strong> {formData.hari} - {formData.jadwal}</p>
                  <p><strong>Tanggal:</strong> {formData.tanggal}</p>
                  <p><strong>Durasi:</strong> {formData.jam_mulai} sampai {formData.jam_selesai}</p>
                </div>
              </div>
            )}

            {/* Action Buttons */}
            <div className="flex justify-end space-x-4 pt-6 border-t">
              <button
                type="button"
                onClick={handleCancel}
                className="px-6 py-2 text-gray-600 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors flex items-center"
              >
                <X className="w-4 h-4 mr-2" />
                Batal
              </button>
              <button
                type="submit"
                disabled={loading || !validateTimeRange()}
                className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors flex items-center disabled:opacity-50"
              >
                <Save className="w-4 h-4 mr-2" />
                {loading ? 'Membuat...' : 'Buat Sesi Presensi'}
              </button>
            </div>
          </form>
        </div>

        {/* Info Card */}
        <div className="mt-6 bg-blue-50 border border-blue-200 rounded-lg p-4">
          <h3 className="text-sm font-medium text-blue-900 mb-2">Yang Akan Terjadi Setelah Sesi Presensi Dibuat:</h3>
          <ul className="text-sm text-blue-800 space-y-1">
            <li>• Sistem akan otomatis membuat record presensi untuk semua mahasiswa di kelas yang dipilih</li>
            <li>• Status awal semua mahasiswa akan diset sebagai "Alpha" dan status presensi "Not Present"</li>
            <li>• Nomor pertemuan akan tercatat untuk tracking kemajuan mata kuliah</li>
            <li>• Anda dapat mengubah status kehadiran mahasiswa melalui dashboard presensi</li>
            <li>• Mahasiswa dapat melakukan absensi melalui sistem face recognition</li>
            <li>• Hanya kelas yang mengikuti mata kuliah yang dipilih yang akan muncul di dropdown</li>
            <li>• Jadwal akan terbentuk otomatis dari jam mulai dan jam selesai yang dipilih</li>
          </ul>
        </div>

        {/* Valid Schedule Info */}
        <div className="mt-4 bg-gray-50 border border-gray-200 rounded-lg p-4">
          <h3 className="text-sm font-medium text-gray-900 mb-2">Contoh Jadwal Yang Umum Digunakan:</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-sm text-gray-700">
            {validJadwal.map(jadwal => (
              <div key={jadwal} className="bg-white px-3 py-2 rounded border">
                {jadwal}
              </div>
            ))}
          </div>
          <p className="text-xs text-gray-500 mt-2">
            Anda dapat membuat jadwal custom dengan memilih jam mulai dan jam selesai sesuai kebutuhan.
          </p>
        </div>

        {/* Meeting Numbers Info */}
        <div className="mt-4 bg-gray-50 border border-gray-200 rounded-lg p-4">
          <h3 className="text-sm font-medium text-gray-900 mb-2">Pertemuan Yang Tersedia:</h3>
          <div className="grid grid-cols-4 md:grid-cols-8 gap-2 text-sm text-gray-700">
            {validPertemuan.map(pertemuan => (
              <div key={pertemuan} className="bg-white px-2 py-1 rounded border text-center">
                {pertemuan}
              </div>
            ))}
          </div>
          <p className="text-xs text-gray-500 mt-2">
            Pilih nomor pertemuan sesuai dengan progress mata kuliah (1-16 pertemuan per semester).
          </p>
        </div>
      </div>
    </div>
  );
};

export default AddPertemuan;