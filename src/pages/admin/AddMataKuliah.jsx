import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Save, X } from 'lucide-react';
import useAuthStore from '../../store/authStore';
import api from '../../api';

const AddMataKuliah = () => {
  const [formData, setFormData] = useState({
    kode: '',
    nama: '',
    sks: '',
    semester: '',
    tahun_ajaran: '',
    dosen_id: ''
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [dosenList, setDosenList] = useState([]);
  const [loadingDosen, setLoadingDosen] = useState(false);

  const { logout } = useAuthStore();
  const navigate = useNavigate();

  // Load dosen list when component mounts
  useEffect(() => {
    fetchDosenList();
  }, []);

  const fetchDosenList = async () => {
    try {
      setLoadingDosen(true);
      const response = await api.get('/dosen/alldosen');
      
      if (response.data && response.data.data) {
        setDosenList(response.data.data);
      }
    } catch (err) {
      console.error('Error fetching dosen:', err);
      if (err.response?.status === 401) {
        logout();
        navigate('/login');
      }
    } finally {
      setLoadingDosen(false);
    }
  };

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
    if (!formData.kode || !formData.nama || !formData.sks || !formData.semester || !formData.tahun_ajaran || !formData.dosen_id) {
      setError('Semua field wajib diisi');
      return;
    }

    if (formData.sks < 1 || formData.sks > 6) {
      setError('SKS harus antara 1-6');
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

      // Convert string values to integers where needed
      const submitData = {
        ...formData,
        sks: parseInt(formData.sks),
        semester: parseInt(formData.semester),
        dosen_id: parseInt(formData.dosen_id)
      };

      const response = await api.post('/mata-kuliah/', submitData);
      
      if (response.data && response.data.success) {
        setSuccess('Mata kuliah berhasil ditambahkan!');
        
        // Reset form
        setFormData({
          kode: '',
          nama: '',
          sks: '',
          semester: '',
          tahun_ajaran: '',
          dosen_id: ''
        });

        // Redirect setelah 2 detik
        setTimeout(() => {
          navigate('/admin/semua-matakuliah');
        }, 2000);
      }
      
    } catch (err) {
      console.error('Error creating mata kuliah:', err);
      
      if (err.response?.status === 401) {
        setError('Sesi expired. Silakan login kembali.');
        logout();
        navigate('/login');
      } else {
        setError('Gagal menambah mata kuliah: ' + (err.response?.data?.message || err.message));
      }
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = () => {
    navigate('/admin/semua-matakuliah');
  };

  // Generate tahun ajaran options
  const generateTahunAjaran = () => {
    const currentYear = new Date().getFullYear();
    const options = [];
    
    for (let i = -2; i <= 2; i++) {
      const year = currentYear + i;
      const nextYear = year + 1;
      options.push(`${year}/${nextYear}`);
    }
    
    return options;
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
            <h1 className="text-3xl font-bold text-gray-900">Tambah Mata Kuliah Baru</h1>
            <p className="text-gray-600 mt-1">Tambahkan mata kuliah baru ke sistem</p>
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
            {/* Kode MK */}
            <div>
              <label htmlFor="kode" className="block text-sm font-medium text-gray-700 mb-2">
                Kode Mata Kuliah <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                id="kode"
                name="kode"
                value={formData.kode}
                onChange={handleInputChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="Contoh: TI123, SI456"
                required
              />
              <p className="mt-1 text-sm text-gray-500">
                Masukkan kode mata kuliah yang unik
              </p>
            </div>

            {/* Nama MK */}
            <div>
              <label htmlFor="nama" className="block text-sm font-medium text-gray-700 mb-2">
                Nama Mata Kuliah <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                id="nama"
                name="nama"
                value={formData.nama}
                onChange={handleInputChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="Contoh: Algoritma dan Pemrograman"
                required
              />
              <p className="mt-1 text-sm text-gray-500">
                Masukkan nama mata kuliah lengkap
              </p>
            </div>

            {/* SKS */}
            <div>
              <label htmlFor="sks" className="block text-sm font-medium text-gray-700 mb-2">
                SKS <span className="text-red-500">*</span>
              </label>
              <select
                id="sks"
                name="sks"
                value={formData.sks}
                onChange={handleInputChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                required
              >
                <option value="">Pilih SKS</option>
                {[1, 2, 3, 4, 5, 6].map(sks => (
                  <option key={sks} value={sks}>
                    {sks} SKS
                  </option>
                ))}
              </select>
              <p className="mt-1 text-sm text-gray-500">
                Pilih jumlah SKS untuk mata kuliah ini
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
                Pilih semester untuk mata kuliah ini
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
                {generateTahunAjaran().map(tahun => (
                  <option key={tahun} value={tahun}>
                    {tahun}
                  </option>
                ))}
              </select>
              <p className="mt-1 text-sm text-gray-500">
                Pilih tahun ajaran untuk mata kuliah ini
              </p>
            </div>

            {/* Dosen */}
            <div>
              <label htmlFor="dosen_id" className="block text-sm font-medium text-gray-700 mb-2">
                Dosen Pengampu <span className="text-red-500">*</span>
              </label>
              <select
                id="dosen_id"
                name="dosen_id"
                value={formData.dosen_id}
                onChange={handleInputChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                required
                disabled={loadingDosen}
              >
                <option value="">
                  {loadingDosen ? 'Memuat dosen...' : 'Pilih Dosen'}
                </option>
                {dosenList.map(dosen => (
                  <option key={dosen.id} value={dosen.id}>
                    {dosen.nama} - {dosen.nidn}
                  </option>
                ))}
              </select>
              <p className="mt-1 text-sm text-gray-500">
                Pilih dosen yang akan mengampu mata kuliah ini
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
                {loading ? 'Menyimpan...' : 'Simpan Mata Kuliah'}
              </button>
            </div>
          </form>
        </div>

        {/* Info Card */}
        <div className="mt-6 bg-blue-50 border border-blue-200 rounded-lg p-4">
          <h3 className="text-sm font-medium text-blue-900 mb-2">Informasi Penting:</h3>
          <ul className="text-sm text-blue-800 space-y-1">
            <li>• Kode mata kuliah harus unik dan tidak boleh duplikat</li>
            <li>• SKS harus sesuai dengan standar kurikulum (1-6 SKS)</li>
            <li>• Semester harus sesuai dengan rencana studi yang berlaku</li>
            <li>• Tahun ajaran menentukan periode mata kuliah berlangsung</li>
            <li>• Dosen pengampu akan bertanggung jawab atas mata kuliah ini</li>
            <li>• Setelah mata kuliah dibuat, Anda dapat membuat kelas untuk mata kuliah ini</li>
          </ul>
        </div>
      </div>
    </div>
  );
};

export default AddMataKuliah;