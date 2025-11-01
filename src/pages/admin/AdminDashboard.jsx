import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import useAuthStore from '../../store/authStore';
import api from '../../api';

const AdminDashboard = () => {
  const { user, logout } = useAuthStore();
  const navigate = useNavigate();
  
  // State untuk menyimpan data dari database
  const [dashboardData, setDashboardData] = useState({
    totalDosen: 0,
    totalMahasiswa: 0,
    totalKelas: 0,
    totalMataKuliah: 0,
    totalFaceScan: 0,
    mahasiswaWithFace: 0,
    mahasiswaWithoutFace: 0,
    isLoading: true,
    error: null
  });

  // Fetch data dari backend
  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        setDashboardData(prev => ({ ...prev, isLoading: true, error: null }));
        
        // Fetch data secara paralel
        const [dosenResponse, mahasiswaResponse, kelasResponse, mataKuliahResponse] = await Promise.allSettled([
          api.get('/dosen/alldosen'),
          api.get('/mahasiswa/allmahasiswa'),
          api.get('/classes/all'),
          api.get('/mata-kuliah/all')
        ]);

        // Process hasil dari masing-masing request
        const totalDosen = dosenResponse.status === 'fulfilled' ? 
          (dosenResponse.value.data.total || dosenResponse.value.data.data?.length || 0) : 0;
        
        const totalMahasiswa = mahasiswaResponse.status === 'fulfilled' ? 
          (mahasiswaResponse.value.data.total || mahasiswaResponse.value.data.data?.length || 0) : 0;

        // PERBAIKAN: Menangani response dari /api/classes/all yang mengembalikan {classes: [...]}
        const totalKelas = kelasResponse.status === 'fulfilled' ? 
          (kelasResponse.value.data.total || kelasResponse.value.data.classes?.length || 0) : 0;

        const totalMataKuliah = mataKuliahResponse.status === 'fulfilled' ? 
          (mataKuliahResponse.value.data.total || mataKuliahResponse.value.data.mata_kuliah?.length || 0) : 0;

        // Hitung data face scan dari data mahasiswa
        let totalFaceScan = 0;
        let mahasiswaWithFace = 0;
        let mahasiswaWithoutFace = 0;

        if (mahasiswaResponse.status === 'fulfilled' && mahasiswaResponse.value.data.data) {
          const mahasiswaData = mahasiswaResponse.value.data.data;
          mahasiswaData.forEach(mahasiswa => {
            if (mahasiswa.selected_wajah_id) {
              mahasiswaWithFace++;
              totalFaceScan++;
            } else {
              mahasiswaWithoutFace++;
            }
          });
        }

        setDashboardData({
          totalDosen,
          totalMahasiswa,
          totalKelas,
          totalMataKuliah,
          totalFaceScan,
          mahasiswaWithFace,
          mahasiswaWithoutFace,
          isLoading: false,
          error: null
        });

        // Log untuk debugging
        console.log('Dashboard data loaded:', {
          totalDosen,
          totalMahasiswa,
          totalKelas,
          totalMataKuliah,
          kelasResponse: kelasResponse.status === 'fulfilled' ? kelasResponse.value.data : null
        });

        // Log errors jika ada yang gagal
        if (dosenResponse.status === 'rejected') {
          console.error('Failed to fetch dosen data:', dosenResponse.reason);
        }
        if (mahasiswaResponse.status === 'rejected') {
          console.error('Failed to fetch mahasiswa data:', mahasiswaResponse.reason);
        }
        if (kelasResponse.status === 'rejected') {
          console.error('Failed to fetch kelas data:', kelasResponse.reason);
        }
        if (mataKuliahResponse.status === 'rejected') {
          console.error('Failed to fetch mata kuliah data:', mataKuliahResponse.reason);
        }

      } catch (error) {
        console.error('Error fetching dashboard data:', error);
        setDashboardData(prev => ({
          ...prev,
          isLoading: false,
          error: 'Gagal memuat data dashboard'
        }));
      }
    };

    fetchDashboardData();
  }, []);

  const handleNavigation = (path) => {
    navigate(path);
  };

  const handleRefresh = () => {
    window.location.reload();
  };

  return (
    <div className="min-h-screen bg-gray-50 p-4 lg:p-8">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center mb-8">
          <div className="mb-4 sm:mb-0">
            <h1 className="text-2xl lg:text-3xl font-bold text-gray-900">Admin Dashboard</h1>
            <p className="text-gray-600 mt-2">
              Selamat datang, <span className="font-semibold">{user?.email || 'admin@example.com'}</span>
            </p>
          </div>
        </div>

        {/* Error Message */}
        {dashboardData.error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 text-red-700 rounded-lg">
            <div className="flex items-center">
              <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z" />
              </svg>
              {dashboardData.error}
            </div>
          </div>
        )}

        {/* Quick Stats */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          {/* Total Dosen */}
          <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600 font-medium">Total Dosen</p>
                <p className="text-2xl font-bold text-gray-900 mt-1">
                  {dashboardData.isLoading ? (
                    <span className="animate-pulse bg-gray-200 rounded w-8 h-8 block"></span>
                  ) : (
                    dashboardData.totalDosen
                  )}
                </p>
              </div>
              <div className="p-3 bg-blue-50 rounded-lg">
                <svg className="w-6 h-6 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                </svg>
              </div>
            </div>
          </div>

          {/* Total Mahasiswa */}
          <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600 font-medium">Total Mahasiswa</p>
                <p className="text-2xl font-bold text-gray-900 mt-1">
                  {dashboardData.isLoading ? (
                    <span className="animate-pulse bg-gray-200 rounded w-8 h-8 block"></span>
                  ) : (
                    dashboardData.totalMahasiswa
                  )}
                </p>
              </div>
              <div className="p-3 bg-green-50 rounded-lg">
                <svg className="w-6 h-6 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197m13.5-9a2.5 2.5 0 11-5 0 2.5 2.5 0 015 0z" />
                </svg>
              </div>
            </div>
          </div>

          {/* Total Kelas */}
          <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600 font-medium">Total Kelas</p>
                <p className="text-2xl font-bold text-gray-900 mt-1">
                  {dashboardData.isLoading ? (
                    <span className="animate-pulse bg-gray-200 rounded w-8 h-8 block"></span>
                  ) : (
                    dashboardData.totalKelas
                  )}
                </p>
              </div>
              <div className="p-3 bg-orange-50 rounded-lg">
                <svg className="w-6 h-6 text-orange-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                </svg>
              </div>
            </div>
          </div>

          {/* Total Mata Kuliah */}
          <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600 font-medium">Total Mata Kuliah</p>
                <p className="text-2xl font-bold text-gray-900 mt-1">
                  {dashboardData.isLoading ? (
                    <span className="animate-pulse bg-gray-200 rounded w-8 h-8 block"></span>
                  ) : (
                    dashboardData.totalMataKuliah
                  )}
                </p>
              </div>
              <div className="p-3 bg-purple-50 rounded-lg">
                <svg className="w-6 h-6 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.746 0 3.332.477 4.5 1.253v13C19.832 18.477 18.246 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
                </svg>
              </div>
            </div>
          </div>
        </div>

        {/* Management Cards */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-100">
          <div className="px-6 py-4 border-b border-gray-200">
            <h2 className="text-lg font-semibold text-gray-900">Menu Manajemen</h2>
          </div>
          
          <div className="p-6">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              {/* Card untuk Dosen */}
              <div
                onClick={() => handleNavigation('/admin/semua-dosen')}
                className="group bg-gradient-to-br from-blue-50 to-blue-100 p-6 rounded-xl border border-blue-200 cursor-pointer hover:shadow-lg transition-all duration-200 hover:scale-105"
              >
                <div className="flex items-center mb-4">
                  <div className="p-3 bg-blue-600 rounded-lg group-hover:bg-blue-700 transition-colors">
                    <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                    </svg>
                  </div>
                  <div className="ml-4">
                    <h3 className="text-lg font-semibold text-gray-900">Manajemen Dosen</h3>
                    <p className="text-sm text-blue-600 font-medium">{dashboardData.totalDosen} dosen terdaftar</p>
                  </div>
                </div>
                <p className="text-gray-700 text-sm">
                  Kelola data dosen, tambah dosen baru, atau edit informasi dosen yang ada.
                </p>
              </div>

              {/* Card untuk Mahasiswa */}
              <div
                onClick={() => handleNavigation('/admin/semua-mahasiswa')}
                className="group bg-gradient-to-br from-green-50 to-green-100 p-6 rounded-xl border border-green-200 cursor-pointer hover:shadow-lg transition-all duration-200 hover:scale-105"
              >
                <div className="flex items-center mb-4">
                  <div className="p-3 bg-green-600 rounded-lg group-hover:bg-green-700 transition-colors">
                    <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197m13.5-9a2.5 2.5 0 11-5 0 2.5 2.5 0 015 0z" />
                    </svg>
                  </div>
                  <div className="ml-4">
                    <h3 className="text-lg font-semibold text-gray-900">Manajemen Mahasiswa</h3>
                    <p className="text-sm text-green-600 font-medium">{dashboardData.totalMahasiswa} mahasiswa terdaftar</p>
                  </div>
                </div>
                <p className="text-gray-700 text-sm">
                  Kelola data mahasiswa, status aktif, dan informasi akademik mahasiswa.
                </p>
              </div>

              {/* Card untuk Kelas */}
              <div
                onClick={() => handleNavigation('/admin/semua-kelas')}
                className="group bg-gradient-to-br from-orange-50 to-orange-100 p-6 rounded-xl border border-orange-200 cursor-pointer hover:shadow-lg transition-all duration-200 hover:scale-105"
              >
                <div className="flex items-center mb-4">
                  <div className="p-3 bg-orange-600 rounded-lg group-hover:bg-orange-700 transition-colors">
                    <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                    </svg>
                  </div>
                  <div className="ml-4">
                    <h3 className="text-lg font-semibold text-gray-900">Manajemen Kelas</h3>
                    <p className="text-sm text-orange-600 font-medium">{dashboardData.totalKelas} kelas terdaftar</p>
                  </div>
                </div>
                <p className="text-gray-700 text-sm">
                  Kelola data kelas, semester, dan tahun ajaran yang tersedia.
                </p>
              </div>

              {/* Card untuk Mata Kuliah */}
              <div
                onClick={() => handleNavigation('/admin/semua-matakuliah')}
                className="group bg-gradient-to-br from-purple-50 to-purple-100 p-6 rounded-xl border border-purple-200 cursor-pointer hover:shadow-lg transition-all duration-200 hover:scale-105"
              >
                <div className="flex items-center mb-4">
                  <div className="p-3 bg-purple-600 rounded-lg group-hover:bg-purple-700 transition-colors">
                    <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.746 0 3.332.477 4.5 1.253v13C19.832 18.477 18.246 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
                    </svg>
                  </div>
                  <div className="ml-4">
                    <h3 className="text-lg font-semibold text-gray-900">Manajemen Mata Kuliah</h3>
                    <p className="text-sm text-purple-600 font-medium">{dashboardData.totalMataKuliah} mata kuliah terdaftar</p>
                  </div>
                </div>
                <p className="text-gray-700 text-sm">
                  Kelola data mata kuliah, SKS, dan semester yang tersedia.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Recent Activities */}
        <div className="mt-8 bg-white rounded-xl shadow-sm border border-gray-100">
          <div className="px-6 py-4 border-b border-gray-200">
            <h2 className="text-lg font-semibold text-gray-900">Aktivitas Terbaru</h2>
          </div>
          <div className="p-6">
            {dashboardData.isLoading ? (
              <div className="animate-pulse space-y-4">
                {[1, 2, 3].map((item) => (
                  <div key={item} className="flex items-center space-x-4">
                    <div className="w-10 h-10 bg-gray-200 rounded-full"></div>
                    <div className="flex-1 space-y-2">
                      <div className="h-4 bg-gray-200 rounded w-3/4"></div>
                      <div className="h-3 bg-gray-200 rounded w-1/2"></div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="space-y-4">
                <div className="flex items-center space-x-4 p-3 bg-green-50 rounded-lg">
                  <div className="p-2 bg-green-100 rounded-full">
                    <svg className="w-5 h-5 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                  </div>
                  <div className="flex-1">
                    <p className="text-sm text-gray-900 font-medium">
                      Dashboard berhasil dimuat
                    </p>
                    <p className="text-xs text-gray-500">
                      <strong>{dashboardData.totalDosen}</strong> dosen, <strong>{dashboardData.totalMahasiswa}</strong> mahasiswa, <strong>{dashboardData.totalKelas}</strong> kelas, <strong>{dashboardData.totalMataKuliah}</strong> mata kuliah
                    </p>
                  </div>
                </div>

                <div className="flex items-center space-x-4 p-3 bg-orange-50 rounded-lg">
                  <div className="p-2 bg-orange-100 rounded-full">
                    <svg className="w-5 h-5 text-orange-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                    </svg>
                  </div>
                  <div className="flex-1">
                    <p className="text-sm text-gray-900 font-medium">
                      Sistem Manajemen Kelas
                    </p>
                    <p className="text-xs text-gray-500">
                      <strong>{dashboardData.totalKelas}</strong> kelas tersedia untuk tahun ajaran ini
                    </p>
                  </div>
                </div>

                <div className="flex items-center space-x-4 p-3 bg-purple-50 rounded-lg">
                  <div className="p-2 bg-purple-100 rounded-full">
                    <svg className="w-5 h-5 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.746 0 3.332.477 4.5 1.253v13C19.832 18.477 18.246 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
                    </svg>
                  </div>
                  <div className="flex-1">
                    <p className="text-sm text-gray-900 font-medium">
                      Sistem Mata Kuliah
                    </p>
                    <p className="text-xs text-gray-500">
                      <strong>{dashboardData.totalMataKuliah}</strong> mata kuliah tersedia untuk tahun ajaran ini
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;