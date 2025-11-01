import React, { useState, useEffect } from 'react';
import { ArrowLeft, Plus, Trash2, Search, Book, Users, Calendar, CheckCircle, XCircle } from 'lucide-react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../../api';

const AddKelasKeMataKuliah = () => {
  const { mataKuliahId } = useParams(); // Get mata kuliah ID from URL params
  const navigate = useNavigate();
  
  const [mataKuliah, setMataKuliah] = useState(null);
  const [availableKelas, setAvailableKelas] = useState([]);
  const [assignedKelas, setAssignedKelas] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Fetch all data needed for the page
  const fetchAllData = async () => {
    try {
      setLoading(true);
      setError('');
      
      // PERBAIKAN: Gunakan endpoint yang benar
      const response = await api.get(`/mata-kuliah/${mataKuliahId}/manage-kelas`);
      
      if (response.data.success) {
        setMataKuliah(response.data.mata_kuliah);
        setAssignedKelas(response.data.assigned_kelas);
        setAvailableKelas(response.data.available_kelas);
      } else {
        setError(response.data.message || 'Gagal mengambil data');
      }
    } catch (err) {
      console.error('Error fetching data:', err);
      if (err.response?.status === 404) {
        setError('Mata kuliah tidak ditemukan');
      } else if (err.response?.status === 401) {
        setError('Sesi Anda telah berakhir. Silakan login kembali.');
        // Redirect to login if needed
        // navigate('/login');
      } else {
        setError(err.response?.data?.message || 'Gagal mengambil data');
      }
    } finally {
      setLoading(false);
    }
  };

  // Add class to mata kuliah
  const handleAddKelas = async (kelasId) => {
    try {
      setSubmitting(true);
      setError('');
      setSuccess('');
      
      const response = await api.post(`/mata-kuliah/${mataKuliahId}/kelas/${kelasId}`);
      
      if (response.data.success) {
        // Move the class from available to assigned
        const kelasToMove = availableKelas.find(k => k.id === kelasId);
        if (kelasToMove) {
          setAssignedKelas(prev => [...prev, kelasToMove]);
          setAvailableKelas(prev => prev.filter(k => k.id !== kelasId));
        }
        
        setSuccess('Kelas berhasil ditambahkan ke mata kuliah');
        setTimeout(() => setSuccess(''), 3000);
      } else {
        setError(response.data.message || 'Gagal menambahkan kelas');
      }
    } catch (err) {
      console.error('Error adding class:', err);
      setError(err.response?.data?.message || 'Gagal menambahkan kelas');
    } finally {
      setSubmitting(false);
    }
  };

  // Remove class from mata kuliah
  const handleRemoveKelas = async (kelasId) => {
    try {
      setSubmitting(true);
      setError('');
      setSuccess('');
      
      const response = await api.delete(`/mata-kuliah/${mataKuliahId}/kelas/${kelasId}`);
      
      if (response.data.success) {
        // Move the class from assigned back to available
        const kelasToMove = assignedKelas.find(k => k.id === kelasId);
        if (kelasToMove) {
          setAvailableKelas(prev => [...prev, kelasToMove]);
          setAssignedKelas(prev => prev.filter(k => k.id !== kelasId));
        }
        
        setSuccess('Kelas berhasil dihapus dari mata kuliah');
        setTimeout(() => setSuccess(''), 3000);
      } else {
        setError(response.data.message || 'Gagal menghapus kelas');
      }
    } catch (err) {
      console.error('Error removing class:', err);
      setError(err.response?.data?.message || 'Gagal menghapus kelas');
    } finally {
      setSubmitting(false);
    }
  };

  useEffect(() => {
    if (mataKuliahId) {
      fetchAllData();
    } else {
      setError('ID mata kuliah tidak valid');
      setLoading(false);
    }
  }, [mataKuliahId]);

  // Filter classes based on search term
  const filteredAvailableKelas = availableKelas.filter(k => 
    !searchTerm || 
    k.nama_kelas.toLowerCase().includes(searchTerm.toLowerCase()) ||
    k.semester?.toString().includes(searchTerm) ||
    k.tahun_ajaran?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const filteredAssignedKelas = assignedKelas.filter(k =>
    !searchTerm ||
    k.nama_kelas.toLowerCase().includes(searchTerm.toLowerCase()) ||
    k.semester?.toString().includes(searchTerm) ||
    k.tahun_ajaran?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-100 p-8">
        <div className="max-w-6xl mx-auto">
          <div className="bg-white rounded-lg shadow p-8 text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
            <p className="mt-4 text-gray-600">Memuat data...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-100 p-8">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center space-x-4">
            <button
              onClick={() => navigate('/admin/semua-matakuliah')}
              className="flex items-center px-4 py-2 text-gray-600 bg-white rounded-lg hover:bg-gray-50 transition-colors shadow"
            >
              <ArrowLeft className="w-4 h-4 mr-2" />
              Kembali
            </button>
            <div>
              <h1 className="text-3xl font-bold text-gray-900">Kelola Kelas Mata Kuliah</h1>
              {mataKuliah && (
                <p className="text-gray-600 mt-1">
                  {mataKuliah.kode} - {mataKuliah.nama}
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Mata Kuliah Info Card */}
        {mataKuliah && (
          <div className="bg-white rounded-lg shadow p-6 mb-6">
            <div className="flex items-center space-x-4">
              <div className="p-3 bg-blue-100 rounded-lg">
                <Book className="w-6 h-6 text-blue-600" />
              </div>
              <div className="flex-1">
                <h3 className="text-lg font-semibold text-gray-900">{mataKuliah.nama}</h3>
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mt-2 text-sm text-gray-600">
                  <div>Kode: <span className="font-medium">{mataKuliah.kode}</span></div>
                  <div>SKS: <span className="font-medium">{mataKuliah.sks}</span></div>
                  <div>Semester: <span className="font-medium">{mataKuliah.semester}</span></div>
                  <div>Tahun Ajaran: <span className="font-medium">{mataKuliah.tahun_ajaran}</span></div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Success Message */}
        {success && (
          <div className="mb-6 p-4 bg-green-100 border border-green-400 text-green-700 rounded-lg">
            <div className="flex items-center">
              <CheckCircle className="w-5 h-5 mr-2" />
              {success}
            </div>
          </div>
        )}

        {/* Error Message */}
        {error && (
          <div className="mb-6 p-4 bg-red-100 border border-red-400 text-red-700 rounded-lg">
            <div className="flex items-center">
              <XCircle className="w-5 h-5 mr-2" />
              {error}
              {error.includes('Sesi Anda telah berakhir') && (
                <button
                  onClick={() => navigate('/login')}
                  className="ml-2 underline hover:no-underline"
                >
                  Login
                </button>
              )}
            </div>
          </div>
        )}

        {/* Search */}
        <div className="bg-white rounded-lg shadow p-4 mb-6">
          <div className="relative">
            <Search className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
            <input
              type="text"
              placeholder="Cari kelas berdasarkan nama, semester, atau tahun ajaran..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Available Classes */}
          <div className="bg-white rounded-lg shadow overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-200 bg-blue-50">
              <h3 className="text-lg font-semibold text-gray-900 flex items-center">
                <Plus className="w-5 h-5 mr-2 text-blue-600" />
                Kelas Tersedia ({filteredAvailableKelas.length})
              </h3>
              <p className="text-sm text-gray-600 mt-1">Klik untuk menambahkan kelas ke mata kuliah</p>
            </div>
            
            <div className="max-h-96 overflow-y-auto">
              {filteredAvailableKelas.length === 0 ? (
                <div className="p-6 text-center text-gray-500">
                  <Users className="w-12 h-12 mx-auto mb-3 text-gray-300" />
                  <p>Tidak ada kelas tersedia</p>
                  <p className="text-sm">
                    {searchTerm ? 'Tidak ada kelas yang cocok dengan pencarian' : 'Semua kelas sudah ditambahkan atau tidak ada kelas yang dibuat'}
                  </p>
                </div>
              ) : (
                <div className="p-4 space-y-2">
                  {filteredAvailableKelas.map((kelas) => (
                    <div
                      key={kelas.id}
                      className="flex items-center justify-between p-3 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
                    >
                      <div className="flex-1">
                        <h4 className="font-medium text-gray-900">{kelas.nama_kelas}</h4>
                        <div className="flex items-center space-x-4 mt-1 text-sm text-gray-600">
                          <span className="flex items-center">
                            <Calendar className="w-4 h-4 mr-1" />
                            Semester {kelas.semester}
                          </span>
                          <span>{kelas.tahun_ajaran}</span>
                        </div>
                      </div>
                      <button
                        onClick={() => handleAddKelas(kelas.id)}
                        disabled={submitting}
                        className="flex items-center px-3 py-2 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        <Plus className="w-4 h-4 mr-1" />
                        Tambah
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Assigned Classes */}
          <div className="bg-white rounded-lg shadow overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-200 bg-green-50">
              <h3 className="text-lg font-semibold text-gray-900 flex items-center">
                <CheckCircle className="w-5 h-5 mr-2 text-green-600" />
                Kelas Terdaftar ({filteredAssignedKelas.length})
              </h3>
              <p className="text-sm text-gray-600 mt-1">Kelas yang sudah terdaftar pada mata kuliah ini</p>
            </div>
            
            <div className="max-h-96 overflow-y-auto">
              {filteredAssignedKelas.length === 0 ? (
                <div className="p-6 text-center text-gray-500">
                  <Users className="w-12 h-12 mx-auto mb-3 text-gray-300" />
                  <p>Belum ada kelas terdaftar</p>
                  <p className="text-sm">
                    {searchTerm ? 'Tidak ada kelas yang cocok dengan pencarian' : 'Tambahkan kelas dari daftar kelas tersedia'}
                  </p>
                </div>
              ) : (
                <div className="p-4 space-y-2">
                  {filteredAssignedKelas.map((kelas) => (
                    <div
                      key={kelas.id}
                      className="flex items-center justify-between p-3 border border-green-200 bg-green-50 rounded-lg"
                    >
                      <div className="flex-1">
                        <h4 className="font-medium text-gray-900">{kelas.nama_kelas}</h4>
                        <div className="flex items-center space-x-4 mt-1 text-sm text-gray-600">
                          <span className="flex items-center">
                            <Calendar className="w-4 h-4 mr-1" />
                            Semester {kelas.semester}
                          </span>
                          <span>{kelas.tahun_ajaran}</span>
                        </div>
                      </div>
                      <button
                        onClick={() => handleRemoveKelas(kelas.id)}
                        disabled={submitting}
                        className="flex items-center px-3 py-2 text-sm bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        <Trash2 className="w-4 h-4 mr-1" />
                        Hapus
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Statistics */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-6">
          <div className="bg-white rounded-lg shadow p-4">
            <div className="flex items-center">
              <div className="p-3 bg-blue-100 rounded-lg">
                <Users className="w-6 h-6 text-blue-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Total Kelas Tersedia</p>
                <p className="text-2xl font-bold text-gray-900">{availableKelas.length}</p>
              </div>
            </div>
          </div>
          
          <div className="bg-white rounded-lg shadow p-4">
            <div className="flex items-center">
              <div className="p-3 bg-green-100 rounded-lg">
                <CheckCircle className="w-6 h-6 text-green-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Kelas Terdaftar</p>
                <p className="text-2xl font-bold text-gray-900">{assignedKelas.length}</p>
              </div>
            </div>
          </div>
          
          <div className="bg-white rounded-lg shadow p-4">
            <div className="flex items-center">
              <div className="p-3 bg-orange-100 rounded-lg">
                <Plus className="w-6 h-6 text-orange-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Belum Terdaftar</p>
                <p className="text-2xl font-bold text-gray-900">{availableKelas.length}</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AddKelasKeMataKuliah;