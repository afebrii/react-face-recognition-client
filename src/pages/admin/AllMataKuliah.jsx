import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Pencil, Trash2, Plus, Search, Filter, Eye, BookOpen, ChevronLeft, ChevronRight } from 'lucide-react';
import useAuthStore from '../../store/authStore';
import api from '../../api';

const AllMataKuliah = () => {
  const [mataKuliahList, setMataKuliahList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [filterSemester, setFilterSemester] = useState('');
  const [filterSks, setFilterSks] = useState('');
  const [filterTahunAjaran, setFilterTahunAjaran] = useState('');
  const [deleteConfirm, setDeleteConfirm] = useState(null);
  const [dosenList, setDosenList] = useState([]);
  
  // Pagination states
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);
  
  const { logout } = useAuthStore();
  const navigate = useNavigate();

  // Fetch dosen list
  const fetchDosenList = async () => {
    try {
      const response = await api.get('/dosen/alldosen');
      
      if (response.data && response.data.data) {
        setDosenList(response.data.data);
      }
    } catch (err) {
      console.error('Error fetching dosen:', err);
    }
  };

  const fetchMataKuliah = async () => {
    try {
      setLoading(true);
      setError('');

      const response = await api.get('/mata-kuliah/all');
      
      if (response.data && response.data.mata_kuliah) {
        setMataKuliahList(response.data.mata_kuliah);
      } else {
        setMataKuliahList([]);
      }
      
    } catch (err) {
      console.error('Error fetching mata kuliah:', err);
      
      if (err.response?.status === 401) {
        setError('Sesi expired. Silakan login kembali.');
        logout();
        navigate('/login');
      } else {
        setError('Gagal mengambil data mata kuliah: ' + (err.response?.data?.message || err.message));
      }
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id) => {
    try {
      setError('');
      
      await api.delete(`/mata-kuliah/${id}`);
      
      // Remove from local state
      setMataKuliahList(prev => prev.filter(mk => mk.id !== id));
      setDeleteConfirm(null);
      
      // Adjust current page if necessary
      const newTotalPages = Math.ceil((filteredMataKuliah.length - 1) / itemsPerPage);
      if (currentPage > newTotalPages && newTotalPages > 0) {
        setCurrentPage(newTotalPages);
      }
      
    } catch (err) {
      console.error('Error deleting mata kuliah:', err);
      
      if (err.response?.status === 401) {
        setError('Sesi expired. Silakan login kembali.');
        logout();
        navigate('/login');
      } else {
        setError('Gagal menghapus mata kuliah: ' + (err.response?.data?.message || err.message));
      }
    }
  };

  const handleEdit = (mataKuliah) => {
    navigate(`/admin/edit-matakuliah/${mataKuliah.id}`);
  };

  const handleViewClasses = (mataKuliah) => {
    navigate(`/admin/matakuliah/${mataKuliah.id}/tambah-kelas`);
  };

  // Get dosen name by ID
  const getDosenName = (dosenId) => {
    const dosen = dosenList.find(d => d.id === dosenId);
    return dosen ? dosen.nama : '-';
  };

  useEffect(() => {
    fetchDosenList();
    fetchMataKuliah();
  }, []);

  // Filter mata kuliah berdasarkan pencarian dan filter
  const filteredMataKuliah = mataKuliahList.filter(mk => {
    const dosenName = getDosenName(mk.dosen_id);
    
    const matchSearch = !searchTerm || 
      (mk.nama && mk.nama.toLowerCase().includes(searchTerm.toLowerCase())) ||
      (mk.kode && mk.kode.toLowerCase().includes(searchTerm.toLowerCase())) ||
      (mk.semester && mk.semester.toString().includes(searchTerm)) ||
      (mk.sks && mk.sks.toString().includes(searchTerm)) ||
      (mk.tahun_ajaran && mk.tahun_ajaran.toLowerCase().includes(searchTerm.toLowerCase())) ||
      (dosenName && dosenName.toLowerCase().includes(searchTerm.toLowerCase()));
    
    const matchSemester = !filterSemester || 
      mk.semester?.toString() === filterSemester;
    
    const matchSks = !filterSks || 
      mk.sks?.toString() === filterSks;
    
    const matchTahunAjaran = !filterTahunAjaran || 
      mk.tahun_ajaran === filterTahunAjaran;
    
    return matchSearch && matchSemester && matchSks && matchTahunAjaran;
  });

  // Pagination logic
  const totalPages = Math.ceil(filteredMataKuliah.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const currentItems = filteredMataKuliah.slice(startIndex, endIndex);

  // Reset to first page when search/filter changes
  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, filterSemester, filterSks, filterTahunAjaran]);

  // Pagination handlers
  const goToPage = (page) => {
    setCurrentPage(page);
  };

  const goToPrevious = () => {
    if (currentPage > 1) {
      setCurrentPage(currentPage - 1);
    }
  };

  const goToNext = () => {
    if (currentPage < totalPages) {
      setCurrentPage(currentPage + 1);
    }
  };

  const handleItemsPerPageChange = (newItemsPerPage) => {
    setItemsPerPage(newItemsPerPage);
    setCurrentPage(1); // Reset to first page
  };

  // Generate page numbers for pagination
  const getPageNumbers = () => {
    const pages = [];
    const maxVisiblePages = 5;
    
    if (totalPages <= maxVisiblePages) {
      for (let i = 1; i <= totalPages; i++) {
        pages.push(i);
      }
    } else {
      if (currentPage <= 3) {
        for (let i = 1; i <= 5; i++) {
          pages.push(i);
        }
      } else if (currentPage >= totalPages - 2) {
        for (let i = totalPages - 4; i <= totalPages; i++) {
          pages.push(i);
        }
      } else {
        for (let i = currentPage - 2; i <= currentPage + 2; i++) {
          pages.push(i);
        }
      }
    }
    
    return pages;
  };

  // Get unique values for filters
  const uniqueSemesters = [...new Set(mataKuliahList.map(mk => mk.semester).filter(Boolean))].sort();
  const uniqueSks = [...new Set(mataKuliahList.map(mk => mk.sks).filter(Boolean))].sort();
  const uniqueTahunAjaran = [...new Set(mataKuliahList.map(mk => mk.tahun_ajaran).filter(Boolean))].sort();

  return (
    <div className="min-h-screen bg-gray-100 p-8">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex justify-between items-center mb-6">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Data Mata Kuliah</h1>
            <p className="text-gray-600 mt-1">Kelola semua data mata kuliah</p>
          </div>
          <div className="flex space-x-4">
            <button
              onClick={() => navigate('/admin/tambah-matakuliah')}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors flex items-center"
            >
              <Plus className="w-4 h-4 mr-2" />
              Tambah Mata Kuliah
            </button>
            <button
              onClick={() => navigate('/admin-dashboard')}
              className="px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition-colors"
            >
              Dashboard
            </button>
          </div>
        </div>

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

        {/* Search and Filter */}
<div className="bg-white rounded-lg shadow p-6 mb-6">
  <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
    <div className="relative">
      <Search className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
      <input
        type="text"
        placeholder="Cari nama, kode, semester, tahun ajaran, atau dosen..."
        value={searchTerm}
        onChange={(e) => setSearchTerm(e.target.value)}
        className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
      />
    </div>
    
    <div className="relative">
      <Filter className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
      <select
        value={filterSemester}
        onChange={(e) => setFilterSemester(e.target.value)}
        className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
      >
        <option value="">Semua Semester</option>
        {uniqueSemesters.map(semester => (
          <option key={semester} value={semester}>
            Semester {semester}
          </option>
        ))}
      </select>
    </div>
    
    <div className="relative">
      <Filter className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
      <select
        value={filterTahunAjaran}
        onChange={(e) => setFilterTahunAjaran(e.target.value)}
        className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
      >
        <option value="">Semua Tahun Ajaran</option>
        {uniqueTahunAjaran.map(tahun => (
          <option key={tahun} value={tahun}>
            {tahun}
          </option>
        ))}
      </select>
    </div>
    
    <div className="flex items-center space-x-2">
      <label className="text-sm text-gray-600 whitespace-nowrap">Tampilkan:</label>
      <select
        value={itemsPerPage}
        onChange={(e) => handleItemsPerPageChange(Number(e.target.value))}
        className="px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
      >
        <option value={5}>5</option>
        <option value={10}>10</option>
        <option value={25}>25</option>
        <option value={50}>50</option>
        <option value={100}>100</option>
      </select>
      <span className="text-sm text-gray-600 whitespace-nowrap">per halaman</span>
    </div>
    
    <button
      onClick={() => {
        setSearchTerm('');
        setFilterSemester('');
        setFilterTahunAjaran('');
      }}
      className="px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition-colors whitespace-nowrap"
    >
      Reset Filter
    </button>
  </div>
</div>


        {/* Statistics */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
          <div className="bg-white rounded-lg shadow p-4">
            <div className="flex items-center">
              <div className="p-3 bg-blue-100 rounded-lg">
                <BookOpen className="w-6 h-6 text-blue-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Total Mata Kuliah</p>
                <p className="text-2xl font-bold text-gray-900">{mataKuliahList.length}</p>
              </div>
            </div>
          </div>
          
          <div className="bg-white rounded-lg shadow p-4">
            <div className="flex items-center">
              <div className="p-3 bg-green-100 rounded-lg">
                <svg className="w-6 h-6 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Hasil Filter</p>
                <p className="text-2xl font-bold text-gray-900">{filteredMataKuliah.length}</p>
              </div>
            </div>
          </div>
          
          <div className="bg-white rounded-lg shadow p-4">
            <div className="flex items-center">
              <div className="p-3 bg-purple-100 rounded-lg">
                <svg className="w-6 h-6 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.746 0 3.332.477 4.5 1.253v13C19.832 18.477 18.246 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
                </svg>
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Total SKS</p>
                <p className="text-2xl font-bold text-gray-900">
                  {mataKuliahList.reduce((total, mk) => total + (mk.sks || 0), 0)}
                </p>
              </div>
            </div>
          </div>
          
          <div className="bg-white rounded-lg shadow p-4">
            <div className="flex items-center">
              <div className="p-3 bg-orange-100 rounded-lg">
                <svg className="w-6 h-6 text-orange-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.746 0 3.332.477 4.5 1.253v13C19.832 18.477 18.246 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
                </svg>
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Halaman Saat Ini</p>
                <p className="text-2xl font-bold text-gray-900">{currentPage} dari {totalPages}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Table */}
        <div className="bg-white rounded-lg shadow overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-200">
            <div className="flex justify-between items-center">
              <h2 className="text-lg font-semibold text-gray-900">
                Daftar Mata Kuliah ({filteredMataKuliah.length} total, menampilkan {startIndex + 1}-{Math.min(endIndex, filteredMataKuliah.length)})
              </h2>
              <button
                onClick={fetchMataKuliah}
                disabled={loading}
                className="px-4 py-2 text-sm bg-blue-100 text-blue-700 rounded-lg hover:bg-blue-200 transition-colors disabled:opacity-50"
              >
                {loading ? 'Memuat...' : 'Refresh'}
              </button>
            </div>
          </div>
          
          {loading ? (
            <div className="p-8 text-center">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
              <p className="mt-4 text-gray-600">Memuat data mata kuliah...</p>
            </div>
          ) : filteredMataKuliah.length === 0 ? (
            <div className="p-8 text-center text-gray-500">
              <BookOpen className="w-12 h-12 text-gray-400 mx-auto mb-4" />
              <p>Tidak ada data mata kuliah yang ditemukan</p>
              <button
                onClick={() => navigate('/admin/tambah-matakuliah')}
                className="mt-4 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
              >
                Tambah Mata Kuliah Pertama
              </button>
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        No
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Kode MK
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Nama Mata Kuliah
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        SKS
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Semester
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Tahun Ajaran
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Dosen Pengampu
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Dibuat
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Aksi
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {currentItems.map((mk, index) => (
                      <tr key={mk.id} className="hover:bg-gray-50">
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                          {startIndex + index + 1}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                          {mk.kode || '-'}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                          <div className="max-w-xs truncate">
                            {mk.nama || '-'}
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                          {mk.sks || '-'} SKS
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                          Semester {mk.semester || '-'}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                          {mk.tahun_ajaran || '-'}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                          <div className="max-w-xs truncate">
                            {getDosenName(mk.dosen_id)}
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                          {mk.created_at ? new Date(mk.created_at).toLocaleDateString('id-ID') : '-'}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                          <div className="flex space-x-2">
                            <button
                              onClick={() => handleViewClasses(mk)}
                              className="text-purple-600 hover:text-purple-900 transition-colors"
                              title="Tambah Kelas"
                            >
                              <BookOpen className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => handleEdit(mk)}
                              className="text-green-600 hover:text-green-900 transition-colors"
                              title="Edit"
                            >
                              <Pencil className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => setDeleteConfirm(mk)}
                              className="text-red-600 hover:text-red-900 transition-colors"
                              title="Hapus"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Pagination */}
              {totalPages > 1 && (
                <div className="px-6 py-4 border-t border-gray-200">
                  <div className="flex items-center justify-between">
                    <div className="text-sm text-gray-500">
                      Menampilkan {startIndex + 1} - {Math.min(endIndex, filteredMataKuliah.length)} dari {filteredMataKuliah.length} data
                    </div>
                    
                    <div className="flex items-center space-x-2">
                      {/* Previous Button */}
                      <button
                        onClick={goToPrevious}
                        disabled={currentPage === 1}
                        className="px-3 py-2 border border-gray-300 rounded-lg text-sm font-medium text-gray-500 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed flex items-center"
                      >
                        <ChevronLeft className="w-4 h-4 mr-1" />
                        Previous
                      </button>
                      
                      {/* Page Numbers */}
                      <div className="flex space-x-1">
                        {currentPage > 3 && totalPages > 5 && (
                          <>
                            <button
                              onClick={() => goToPage(1)}
                              className="px-3 py-2 border border-gray-300 rounded-lg text-sm font-medium text-gray-500 hover:bg-gray-50"
                            >
                              1
                            </button>
                            {currentPage > 4 && (
                              <span className="px-3 py-2 text-gray-500">...</span>
                            )}
                          </>
                        )}
                        
                        {getPageNumbers().map(page => (
                          <button
                            key={page}
                            onClick={() => goToPage(page)}
                            className={`px-3 py-2 border rounded-lg text-sm font-medium ${
                              currentPage === page
                                ? 'bg-blue-600 text-white border-blue-600'
                                : 'border-gray-300 text-gray-500 hover:bg-gray-50'
                            }`}
                          >
                            {page}
                          </button>
                        ))}
                        
                        {currentPage < totalPages - 2 && totalPages > 5 && (
                          <>
                            {currentPage < totalPages - 3 && (
                              <span className="px-3 py-2 text-gray-500">...</span>
                            )}
                            <button
                              onClick={() => goToPage(totalPages)}
                              className="px-3 py-2 border border-gray-300 rounded-lg text-sm font-medium text-gray-500 hover:bg-gray-50"
                            >
                              {totalPages}
                            </button>
                          </>
                        )}
                      </div>
                      
                      {/* Next Button */}
                      <button
                        onClick={goToNext}
                        disabled={currentPage === totalPages}
                        className="px-3 py-2 border border-gray-300 rounded-lg text-sm font-medium text-gray-500 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed flex items-center"
                      >
                        Next
                        <ChevronRight className="w-4 h-4 ml-1" />
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        {/* Delete Confirmation Modal */}
        {deleteConfirm && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">
                Konfirmasi Hapus
              </h3>
              <p className="text-gray-600 mb-6">
                Apakah Anda yakin ingin menghapus mata kuliah <strong>{deleteConfirm.nama}</strong> 
                dengan kode <strong>{deleteConfirm.kode}</strong>? 
                Tindakan ini tidak dapat dibatalkan.
              </p>
              <div className="flex justify-end space-x-3">
                <button
                  onClick={() => setDeleteConfirm(null)}
                  className="px-4 py-2 text-gray-600 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
                >
                  Batal
                </button>
                <button
                  onClick={() => handleDelete(deleteConfirm.id)}
                  className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
                >
                  Hapus
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default AllMataKuliah;