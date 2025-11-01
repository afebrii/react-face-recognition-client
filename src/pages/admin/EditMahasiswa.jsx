import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Save, User, Mail, Phone, BookOpen, Calendar, GraduationCap, Camera, Eye } from 'lucide-react';
import useAuthStore from '../../store/authStore';
import api from '../../api';

const EditMahasiswa = () => {
  const [form, setForm] = useState({
    nama: '',
    npm: '',
    email: '',
    no_hp: '',
    semester: '',
    tahun_ajaran: ''
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [originalData, setOriginalData] = useState(null);
  const [faceData, setFaceData] = useState(null);
  const [loadingFaceData, setLoadingFaceData] = useState(false);

  const navigate = useNavigate();
  const { id } = useParams();
  const { logout } = useAuthStore();

  // Fetch data mahasiswa berdasarkan ID
  const fetchMahasiswa = async () => {
    try {
      setLoading(true);
      setError('');

      const response = await api.get(`/mahasiswa/${id}`);
      
      if (response.data && response.data.data) {
        const mahasiswa = response.data.data;
        const formData = {
          nama: mahasiswa.nama || '',
          npm: mahasiswa.npm || '',
          email: mahasiswa.email || '',
          no_hp: mahasiswa.no_hp || '',
          semester: mahasiswa.semester?.toString() || '',
          tahun_ajaran: mahasiswa.tahun_ajaran || ''
        };
        setForm(formData);
        setOriginalData(formData);
      } else {
        setError('Data mahasiswa tidak ditemukan');
      }
      
    } catch (err) {
      console.error('Error fetching mahasiswa:', err);
      
      if (err.response?.status === 401) {
        setError('Sesi expired. Silakan login kembali.');
        logout();
        navigate('/login');
      } else if (err.response?.status === 404) {
        setError('Mahasiswa tidak ditemukan');
      } else {
        setError('Gagal mengambil data mahasiswa: ' + (err.response?.data?.message || err.message));
      }
    } finally {
      setLoading(false);
    }
  };

  // Fetch face data - diperbaiki untuk refresh data
  const fetchFaceData = async () => {
    try {
      setLoadingFaceData(true);
      const response = await api.get(`/face-scan/face-data/${id}`);
      if (response.data && response.data.data) {
        setFaceData(response.data.data);
      } else {
        setFaceData(null); // Reset jika tidak ada data
      }
    } catch (err) {
      console.error('Error fetching face data:', err);
      setFaceData(null); // Reset jika error
    } finally {
      setLoadingFaceData(false);
    }
  };

  // Fungsi untuk refresh face data - bisa dipanggil dari luar
  const refreshFaceData = () => {
    fetchFaceData();
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm(prev => ({ ...prev, [name]: value }));
    if (error) setError('');
    if (success) setSuccess('');
  };

  const validateForm = () => {
    if (!form.nama.trim()) { 
      setError('Nama tidak boleh kosong'); 
      return false; 
    }
    if (!form.npm.trim()) { 
      setError('NPM tidak boleh kosong'); 
      return false; 
    }
    if (!form.semester.trim()) { 
      setError('Semester tidak boleh kosong'); 
      return false; 
    }
    if (!form.tahun_ajaran.trim()) { 
      setError('Tahun ajaran tidak boleh kosong'); 
      return false; 
    }
    if (form.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) {
      setError('Format email tidak valid'); 
      return false;
    }
    if (form.semester && (isNaN(form.semester) || +form.semester < 1 || +form.semester > 14)) {
      setError('Semester harus berupa angka 1-14'); 
      return false;
    }
    return true;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateForm()) return;

    try {
      setSaving(true);
      setError('');
      setSuccess('');

      const mahasiswaData = {
        nama: form.nama.trim(),
        npm: form.npm.trim(),
        email: form.email.trim() || null,
        no_hp: form.no_hp.trim() || null,
        semester: parseInt(form.semester),
        tahun_ajaran: form.tahun_ajaran.trim()
      };

      const response = await api.put(`/mahasiswa/${id}`, mahasiswaData);
      
      setSuccess('Data mahasiswa berhasil diperbarui!');
      setOriginalData(form);

      // Redirect setelah 2 detik
      setTimeout(() => {
        navigate('/admin/semua-mahasiswa');
      }, 2000);

    } catch (err) {
      console.error('Error updating mahasiswa:', err);
      
      if (err.response?.status === 401) {
        setError('Session expired. Silakan login ulang.');
        logout();
        navigate('/login');
      } else if (err.response?.status === 403) {
        setError('Akses ditolak. Hanya admin yang dapat mengubah data mahasiswa.');
      } else if (err.response?.status === 400) {
        setError(err.response.data?.message || 'Data tidak valid');
      } else if (err.response?.status === 404) {
        setError('Mahasiswa tidak ditemukan');
      } else {
        setError('Gagal memperbarui data mahasiswa. Cek koneksi Anda.');
      }
    } finally {
      setSaving(false);
    }
  };

  const handleCancel = () => {
    // Reset form ke data original
    if (originalData) {
      setForm(originalData);
      setError('');
      setSuccess('');
    }
  };

  const handleFaceScan = () => {
    // Navigate ke halaman face scan dengan mahasiswa ID
    navigate(`/admin/face-scan/${id}`);
  };

  const handleViewFaceData = () => {
    // Navigate ke halaman view face data
    navigate(`/admin/foto-scan/${id}`);
  };

  // Check if form has changes
  const hasChanges = originalData && JSON.stringify(form) !== JSON.stringify(originalData);

  // Effect untuk fetch data mahasiswa dan face data
  useEffect(() => {
    if (id) {
      fetchMahasiswa();
    }
  }, [id]);

  // Effect untuk fetch face data setelah mahasiswa data berhasil di-fetch
  useEffect(() => {
    if (id && !loading) {
      fetchFaceData();
    }
  }, [id, loading]);

  // Effect untuk refresh face data ketika kembali dari halaman lain
  useEffect(() => {
    const handleFocus = () => {
      // Refresh face data ketika window/tab menjadi fokus lagi
      if (id && !loading) {
        fetchFaceData();
      }
    };

    window.addEventListener('focus', handleFocus);
    return () => window.removeEventListener('focus', handleFocus);
  }, [id, loading]);

  // Effect untuk refresh face data ketika komponen di-mount ulang
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (!document.hidden && id && !loading) {
        // Refresh face data ketika tab menjadi visible
        fetchFaceData();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
  }, [id, loading]);

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Memuat data mahasiswa...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-100 p-8">
      <div className="max-w-4xl mx-auto">
        
        {/* Header */}
        <div className="flex justify-between items-center mb-6">
          <div className="flex items-center space-x-4">
            <button
              onClick={() => navigate('/admin/semua-mahasiswa')}
              className="flex items-center text-gray-600 hover:text-gray-800 transition-colors"
            >
              <ArrowLeft className="w-5 h-5 mr-2" />
              Kembali
            </button>
            <div>
              <h1 className="text-3xl font-bold text-gray-900">Edit Mahasiswa</h1>
              <p className="text-gray-600 mt-1">Ubah data mahasiswa dalam sistem</p>
            </div>
          </div>
          <div className="flex space-x-3">
            <button
              onClick={refreshFaceData}
              className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
              disabled={loadingFaceData}
            >
              {loadingFaceData ? 'Refresh...' : 'Refresh Data'}
            </button>
            <button
              onClick={() => navigate('/admin/semua-mahasiswa')}
              className="px-4 py-2 bg-gray-500 text-white rounded-lg hover:bg-gray-600 transition-colors"
            >
              Daftar Mahasiswa
            </button>
            <button
              onClick={() => navigate('/admin-dashboard')}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
            >
              Dashboard
            </button>
          </div>
        </div>

        {/* Success & Error Messages */}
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

        {/* Face Scan Section */}
        <div className="bg-white rounded-lg shadow-lg overflow-hidden mb-6">
          <div className="px-6 py-4 border-b border-gray-200 bg-gray-50">
            <h2 className="text-lg font-semibold text-gray-900">Data Wajah</h2>
            <p className="text-sm text-gray-600 mt-1">Kelola data wajah untuk sistem pengenalan</p>
          </div>
          
          <div className="p-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-4">
                <div className="flex items-center">
                  <Camera className="w-5 h-5 text-gray-500 mr-2" />
                  <span className="text-sm font-medium text-gray-700">Status Scan Wajah:</span>
                </div>
                {loadingFaceData ? (
                  <div className="flex items-center">
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-600 mr-2"></div>
                    <span className="text-sm text-gray-600">Memuat...</span>
                  </div>
                ) : faceData ? (
                  <div className="flex items-center">
                    <div className="w-3 h-3 bg-green-500 rounded-full mr-2"></div>
                    <span className="text-sm text-green-700 font-medium">Sudah Scan</span>
                    <span className="text-xs text-gray-500 ml-2">
                      ({faceData.total_photos || 0} foto)
                    </span>
                  </div>
                ) : (
                  <div className="flex items-center">
                    <div className="w-3 h-3 bg-red-500 rounded-full mr-2"></div>
                    <span className="text-sm text-red-700 font-medium">Belum Scan</span>
                  </div>
                )}
              </div>
              
              <div className="flex space-x-3">
                {faceData && (
                  <button
                    onClick={handleViewFaceData}
                    className="flex items-center px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors"
                  >
                    <Eye className="w-4 h-4 mr-2" />
                    Lihat Data
                  </button>
                )}
                <button
                  onClick={handleFaceScan}
                  className={`flex items-center px-4 py-2 rounded-lg transition-colors ${
                    faceData 
                      ? 'bg-yellow-100 text-yellow-700 hover:bg-yellow-200' 
                      : 'bg-blue-100 text-blue-700 hover:bg-blue-200'
                  }`}
                >
                  <Camera className="w-4 h-4 mr-2" />
                  {faceData ? 'Scan Ulang' : 'Mulai Scan'}
                </button>
              </div>
            </div>
            
            {faceData && (
              <div className="mt-4 p-3 bg-green-50 rounded-lg">
                <div className="text-sm text-green-800">
                  <p><strong>Tanggal Scan:</strong> {new Date(faceData.created_at).toLocaleDateString('id-ID')}</p>
                  <p><strong>Total Foto:</strong> {faceData.total_photos || 0} foto</p>
                  <p><strong>Status:</strong> Siap untuk pengenalan wajah</p>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="bg-white rounded-lg shadow-lg overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-200 bg-gray-50">
            <h2 className="text-lg font-semibold text-gray-900">Form Edit Data Mahasiswa</h2>
            <p className="text-sm text-gray-600 mt-1">Ubah data yang diperlukan dan simpan perubahan</p>
          </div>
          
          <div className="p-6 space-y-6">
            {/* Nama & NPM */}
            <div className="grid md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  <User className="w-4 h-4 inline mr-2" />
                  Nama Lengkap *
                </label>
                <input
                  type="text"
                  name="nama"
                  value={form.nama}
                  onChange={handleChange}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Nama lengkap mahasiswa"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  <GraduationCap className="w-4 h-4 inline mr-2" />
                  NPM *
                </label>
                <input
                  type="text"
                  name="npm"
                  value={form.npm}
                  onChange={handleChange}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Nomor Pokok Mahasiswa"
                  required
                />
              </div>
            </div>

            {/* Email & Kelas */}
            <div className="grid md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  <Mail className="w-4 h-4 inline mr-2" />
                  Email
                </label>
                <input
                  type="email"
                  name="email"
                  value={form.email}
                  onChange={handleChange}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="email@contoh.com"
                />
              </div>
            </div>

            {/* No HP & Semester */}
            <div className="grid md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  <Phone className="w-4 h-4 inline mr-2" />
                  No. HP
                </label>
                <input
                  type="text"
                  name="no_hp"
                  value={form.no_hp}
                  onChange={handleChange}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="08xxxxxxxxxx"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  <BookOpen className="w-4 h-4 inline mr-2" />
                  Semester *
                </label>
                <select
                  name="semester"
                  value={form.semester}
                  onChange={handleChange}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  required
                >
                  <option value="">Pilih Semester</option>
                  {[...Array(8)].map((_, idx) => (
                    <option key={idx + 1} value={idx + 1}>
                      Semester {idx + 1}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Tahun Ajaran */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                <Calendar className="w-4 h-4 inline mr-2" />
                Angkatan *
              </label>
              <input
                type="text"
                name="tahun_ajaran"
                value={form.tahun_ajaran}
                onChange={handleChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="Contoh: 2021"
                required
              />
            </div>

            {/* Action Buttons */}
            <div className="flex justify-end space-x-3 pt-4 border-t border-gray-200">
              <button
                type="button"
                onClick={handleCancel}
                className="px-6 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
                disabled={saving}
              >
                Reset
              </button>
              <button
                type="button"
                onClick={() => navigate('/admin/semua-mahasiswa')}
                className="px-6 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
                disabled={saving}
              >
                Batal
              </button>
              <button
                type="submit"
                className={`px-6 py-2 rounded-lg text-white font-medium transition-colors flex items-center ${
                  hasChanges && !saving
                    ? 'bg-blue-600 hover:bg-blue-700'
                    : 'bg-gray-400 cursor-not-allowed'
                }`}
                disabled={!hasChanges || saving}
              >
                {saving ? (
                  <>
                    <div className="animate-spin h-4 w-4 border-b-2 border-white rounded-full mr-2"></div>
                    Menyimpan...
                  </>
                ) : (
                  <>
                    <Save className="w-4 h-4 mr-2" />
                    Simpan Perubahan
                  </>
                )}
              </button>
            </div>
          </div>
        </form>

      </div>
    </div>
  );
};

export default EditMahasiswa;