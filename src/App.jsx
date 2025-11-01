import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import useAuthStore from './store/authStore';

// Import komponen halaman dan layout
import Layout from './components/Layout';
import LoginPage from './pages/auth/LoginPage';

//DOSEN
import LecturerDashboard from './pages/dosen/DosenDashboard';
import AddPertemuan from './pages/dosen/AddPertemuan';
import PresensiMataKuliah from './pages/dosen/PresensiMataKuliah';

//ADMIN
import AdminDashboard from './pages/admin/AdminDashboard';
import AddDosen from './pages/admin/AddDosen';
import AllDosen from './pages/admin/AllDosen';
import EditDosen from './pages/admin/EditDosen';
import AddMahasiswa from './pages/admin/AddMahasiswa';
import AllMahasiswa from './pages/admin/AllMahasiswa';
import EditMahasiswa from './pages/admin/EditMahasiswa';
import FaceScan from './pages/admin/FaceScan';
import AllKelas from './pages/admin/AllKelas';
import AddKelas from './pages/admin/AddKelas';
import EditKelas from './pages/admin/EditKelas';
import AddMahasiswaKeKelas from './pages/admin/AddMahasiswaKeKelas';
import AllMahasiswaKelas from './pages/admin/AllMahasiswaKelas';
import AllMatakuliah from './pages/admin/AllMataKuliah';
import AddMatakuliah from './pages/admin/AddMatakuliah';
import EditMatakuliah from './pages/admin/EditMataKuliah';
import AddKelasKeMataKuliah from './pages/admin/AddKelasKeMataKuliah';
import FotoScan from './pages/admin/FotoScan';

// Komponen untuk melindungi rute yang memerlukan autentikasi
const ProtectedRoute = ({ children }) => {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  console.log('ProtectedRoute - isAuthenticated:', isAuthenticated);
  
  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }
  
  return children;
};

// Komponen untuk rute yang hanya bisa diakses guest (belum login)
const GuestRoute = ({ children }) => {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  console.log('GuestRoute - isAuthenticated:', isAuthenticated);
  
  if (isAuthenticated) {
    return <Navigate to="/lecturer-dashboard" replace />;
  }
  
  return children;
};

function App() {
  return (
    <Routes>
      {/* Root route dengan Layout */}
      <Route path="/" element={<Layout />}>
        
        {/* Rute untuk guest (belum login) */}
        <Route 
          path="login" 
          element={
            <GuestRoute>
              <LoginPage />
            </GuestRoute>
          } 
        />
        
        {/* Rute DOSEN */}
        <Route path="lecturer-dashboard" element={<ProtectedRoute><LecturerDashboard/></ProtectedRoute>}/>
        <Route path="dosen/tambah-pertemuan" element={<ProtectedRoute><AddPertemuan/></ProtectedRoute>}/>
        <Route path="dosen/presensi/:subjectCode/:pertemuan/:kelasId" element={<ProtectedRoute><PresensiMataKuliah/></ProtectedRoute>}/>

        {/* Rute ADMIN */}
        <Route path="admin-dashboard" element={<ProtectedRoute><AdminDashboard/></ProtectedRoute>}/>
        {/* Rute ADMIN DOSEN */}
        <Route path="admin/semua-dosen" element={<ProtectedRoute><AllDosen /></ProtectedRoute>}/>
        <Route path="admin/edit-dosen/:id" element={<ProtectedRoute><EditDosen /></ProtectedRoute>}/>
        <Route path="admin/tambah-dosen" element={<ProtectedRoute><AddDosen /></ProtectedRoute>}/>
        {/* Rute ADMIN MAHASISWA */}
        <Route path="admin/semua-mahasiswa" element={<ProtectedRoute><AllMahasiswa/></ProtectedRoute>}/>
        <Route path="admin/tambah-mahasiswa" element={<ProtectedRoute><AddMahasiswa/></ProtectedRoute>}/>
        <Route path="admin/edit-mahasiswa/:id" element={<ProtectedRoute><EditMahasiswa/></ProtectedRoute>}/>
        <Route path="admin/face-scan/:mahasiswaId" element={<ProtectedRoute><FaceScan/></ProtectedRoute>}/>
        <Route path="admin/foto-scan/:mahasiswaId" element={<ProtectedRoute><FotoScan/></ProtectedRoute>}/>
        <Route path="admin/face-scan" element={<ProtectedRoute><FaceScan/></ProtectedRoute>}/>

        {/* Rute ADMIN KELAS */}
        <Route path="admin/semua-kelas" element={<ProtectedRoute><AllKelas/></ProtectedRoute>}/>
        <Route path="admin/tambah-kelas" element={<ProtectedRoute><AddKelas/></ProtectedRoute>}/>
        <Route path="admin/edit-kelas/:id" element={<ProtectedRoute><EditKelas/></ProtectedRoute>}/>
        <Route path="admin/kelas/:classId/mahasiswa" element={<ProtectedRoute><AllMahasiswaKelas/></ProtectedRoute>}/>
        <Route path="admin/kelas/:classId/tambah-mahasiswa" element={<ProtectedRoute><AddMahasiswaKeKelas/></ProtectedRoute>}/>

        {/* Rute ADMIN MATA KULIAH */}
        <Route path="admin/semua-matakuliah" element={<ProtectedRoute><AllMatakuliah/></ProtectedRoute>}/>
        <Route path="admin/tambah-matakuliah" element={<ProtectedRoute><AddMatakuliah/></ProtectedRoute>}/>
        <Route path="admin/edit-matakuliah/:id" element={<ProtectedRoute><EditMatakuliah/></ProtectedRoute>}/>
        <Route path="admin/matakuliah/:mataKuliahId/tambah-kelas" element={<ProtectedRoute><AddKelasKeMataKuliah/></ProtectedRoute>}/>

        {/* Redirect root ke dashboard yang sesuai */}
        <Route index element={<Navigate to="/login" replace />} />
        
        {/* Fallback untuk route yang tidak ditemukan */}
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Route>
    </Routes>
  );
}

export default App;