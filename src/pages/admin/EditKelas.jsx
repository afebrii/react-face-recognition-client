import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Save, X } from 'lucide-react';
import useAuthStore from '../../store/authStore';
import api from '../../api';

const EditKelas = () => {
  const { id } = useParams(); // Mengambil ID dari URL parameter
  const [formData, setFormData] = useState({
    nama_kelas: '',
    semester: '',
    tahun_ajaran: ''
  });
  const [loading, setLoading] = useState(false);
  const [fetchingData, setFetchingData] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const { logout } = useAuthStore();
  const navigate = useNavigate();

  // Fetch data kelas saat komponen dimuat
  useEffect(() => {
    const fetchKelasData = async () => {
      try {
        setFetchingData(true);
        setError('');
        
        const response = await api.get(`/classes/${id}`);
        
        if (response.data) {
          setFormData({
            nama_kelas: response.data.nama_kelas || '',
            semester: response.data.semester || '',
            tahun_ajaran: response.data.tahun_ajaran || ''
          });
        }
      } catch (err) {
        console.error('Error fetching kelas data:', err);
        
        if (err.response?.status === 401) {
          setError('Sesi expired. Silakan login kembali.');
          logout();
          navigate('/login');
        } else if (err.response?.status === 404) {
          setError('Kelas tidak ditemukan.');
          setTimeout(() => {
            navigate('/admin/semua-kelas');
          }, 2000);
        } else {
          setError('Gagal mengambil data kelas: ' + (err.response?.data?.message || err.message));
        }
      } finally {
        setFetchingData(false);
      }
    };

    if (id) {
      fetchKelasData();
    } else {
      setError('ID kelas tidak valid');
      setFetchingData(false);
    }
  }, [id, logout, navigate]);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    // Validasi form
    if (!formData.nama_kelas || !formData.semester || !formData.tahun_ajaran) {
      setError('Semua field harus diisi');
      return;
    }

    if (formData.semester < 1 || formData.semester > 8) {
      setError('Semester harus antara 1-8');
      return;
    }

    try {
      setLoading(true);
      setError('');
      setSuccess('');

      // PERBAIKAN: Gunakan PUT request untuk update, bukan POST
      const response = await api.put(`/classes/${id}`, formData);
      
      if (response.data) {
        setSuccess('Kelas berhasil diperbarui!');
        
        // Redirect setelah 2 detik
        setTimeout(() => {
          navigate('/admin/semua-kelas');
        }, 2000);
      }
      
    } catch (err) {
      console.error('Error updating kelas:', err);
      
      if (err.response?.status === 401) {
        setError('Sesi expired. Silakan login kembali.');
        logout();
        navigate('/login');
      } else if (err.response?.status === 404) {
        setError('Kelas tidak ditemukan.');
      } else {
        setError('Gagal memperbarui kelas: ' + (err.response?.data?.message || err.message));
      }
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = () => {
    navigate('/admin/semua-kelas');
  };

  // Generate tahun ajaran options
  const generateTahunAjaranOptions = () => {
    const currentYear = new Date().getFullYear();
    const options = [];
    
    for (let i = currentYear - 5; i <= currentYear + 5; i++) {
      options.push(`${i}/${i + 1}`);
    }
    
    return options;
  };

  // Loading state saat mengambil data
  if (fetchingData) {
    return (
      <div className="min-h-screen bg-gray-100 p-8">
        <div className="max-w-4xl mx-auto">
          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center justify-center">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
              <span className="ml-2 text-gray-600">Memuat data kelas...</span>
            </div>
          </div>
        </div>
      </div>
    );
  }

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
            <h1 className="text-3xl font-bold text-gray-900">Edit Kelas</h1>
            <p className="text-gray-600 mt-1">Perbarui informasi kelas</p>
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
            {/* Nama Kelas */}
            <div>
              <label htmlFor="nama_kelas" className="block text-sm font-medium text-gray-700 mb-2">
                Nama Kelas <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                id="nama_kelas"
                name="nama_kelas"
                value={formData.nama_kelas}
                onChange={handleInputChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="Contoh: 3SI1, 3SI2, 4SI1"
                required
              />
              <p className="mt-1 text-sm text-gray-500">
                Masukkan nama kelas sesuai dengan standar penamaan
              </p>
            </div>

            {/* Semester */}
            <div>
              <label htmlFor="semester" className="block text-sm font-medium text-gray-700 mb-2">
                Semester <span className="text-red-500">*</span>
              </label>
              <select
                id="semester"
                name="semester"
                value={formData.semester}
                onChange={handleInputChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                required
              >
                <option value="">Pilih Semester</option>
                {[1, 2, 3, 4, 5, 6, 7, 8].map(sem => (
                  <option key={sem} value={sem}>
                    Semester {sem}
                  </option>
                ))}
              </select>
              <p className="mt-1 text-sm text-gray-500">
                Pilih semester untuk kelas ini
              </p>
            </div>

            {/* Tahun Ajaran */}
            <div>
              <label htmlFor="tahun_ajaran" className="block text-sm font-medium text-gray-700 mb-2">
                Tahun Ajaran <span className="text-red-500">*</span>
              </label>
              <select
                id="tahun_ajaran"
                name="tahun_ajaran"
                value={formData.tahun_ajaran}
                onChange={handleInputChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                required
              >
                <option value="">Pilih Tahun Ajaran</option>
                {generateTahunAjaranOptions().map(tahun => (
                  <option key={tahun} value={tahun}>
                    {tahun}
                  </option>
                ))}
              </select>
              <p className="mt-1 text-sm text-gray-500">
                Pilih tahun ajaran untuk kelas ini
              </p>
            </div>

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
                disabled={loading}
                className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors flex items-center disabled:opacity-50"
              >
                <Save className="w-4 h-4 mr-2" />
                {loading ? 'Memperbarui...' : 'Perbarui Kelas'}
              </button>
            </div>
          </form>
        </div>

        {/* Info Card */}
        <div className="mt-6 bg-blue-50 border border-blue-200 rounded-lg p-4">
          <h3 className="text-sm font-medium text-blue-900 mb-2">Informasi Penting:</h3>
          <ul className="text-sm text-blue-800 space-y-1">
            <li>• Pastikan nama kelas sesuai dengan standar penamaan institusi</li>
            <li>• Semester harus sesuai dengan kurikulum yang berlaku</li>
            <li>• Tahun ajaran menggunakan format YYYY/YYYY (contoh: 2024/2025)</li>
            <li>• Perubahan akan mempengaruhi semua data yang terkait dengan kelas ini</li>
          </ul>
        </div>
      </div>
    </div>
  );
};

export default EditKelas;