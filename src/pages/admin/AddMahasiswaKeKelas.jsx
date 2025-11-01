import React, { useState, useEffect } from 'react';
import { ArrowLeft, Plus, Trash2, Search, GraduationCap, Users, Calendar, CheckCircle, XCircle, User } from 'lucide-react';
import { useNavigate, useParams } from 'react-router-dom';
import useAuthStore from '../../store/authStore';
import api from '../../api';

const AddStudentToClass = () => {
  const { classId } = useParams();
  const { user } = useAuthStore();
  const navigate = useNavigate();

  // State management
  const [classData, setClassData] = useState(null);
  const [availableStudents, setAvailableStudents] = useState([]);
  const [studentsInClass, setStudentsInClass] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);

  // Fetch data when component mounts
  useEffect(() => {
    if (classId) {
      fetchData();
    } else {
      setError('ID kelas tidak valid');
      setIsLoading(false);
    }
  }, [classId]);

  const fetchData = async () => {
    try {
      setIsLoading(true);
      setError(null);

      // Fetch class data, all students, and students already in class
      const [classResponse, allStudentsResponse, studentsInClassResponse] = await Promise.allSettled([
        api.get(`/classes/${classId}`),
        api.get('/mahasiswa/allmahasiswa'),
        api.get(`/classes/${classId}/mahasiswa`)
      ]);

      // Handle class data
      if (classResponse.status === 'fulfilled') {
        setClassData(classResponse.value.data);
      } else {
        throw new Error('Failed to fetch class data');
      }

      // Handle all students data
      if (allStudentsResponse.status === 'fulfilled') {
        const allStudents = allStudentsResponse.value.data.data || [];
        
        // Handle students in class data
        let studentsInClassIds = [];
        if (studentsInClassResponse.status === 'fulfilled') {
          const studentsInClass = studentsInClassResponse.value.data.students || [];
          setStudentsInClass(studentsInClass);
          studentsInClassIds = studentsInClass.map(student => student.id);
        }

        // Filter available students (exclude those already in class)
        const available = allStudents.filter(student => 
          !studentsInClassIds.includes(student.id)
        );
        setAvailableStudents(available);
      } else {
        throw new Error('Failed to fetch students data');
      }

    } catch (error) {
      console.error('Error fetching data:', error);
      if (error.response?.status === 404) {
        setError('Kelas tidak ditemukan');
      } else if (error.response?.status === 401) {
        setError('Sesi Anda telah berakhir. Silakan login kembali.');
      } else {
        setError(error.response?.data?.message || 'Gagal memuat data. Silakan coba lagi.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  // Add student to class
  const handleAddStudent = async (studentId) => {
    try {
      setIsSubmitting(true);
      setError(null);
      setSuccess(null);

      const response = await api.post(`/classes/${classId}/tambah-mahasiswa`, {
        mahasiswa_id: studentId
      });

      if (response.data.success !== false) {
        // Move the student from available to assigned
        const studentToMove = availableStudents.find(s => s.id === studentId);
        if (studentToMove) {
          setStudentsInClass(prev => [...prev, studentToMove]);
          setAvailableStudents(prev => prev.filter(s => s.id !== studentId));
        }
        
        setSuccess('Mahasiswa berhasil ditambahkan ke kelas');
        setTimeout(() => setSuccess(null), 3000);
      } else {
        setError(response.data.message || 'Gagal menambahkan mahasiswa');
      }
    } catch (error) {
      console.error('Error adding student:', error);
      setError(error.response?.data?.message || 'Gagal menambahkan mahasiswa ke kelas');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Remove student from class
  const handleRemoveStudent = async (studentId) => {
    try {
      setIsSubmitting(true);
      setError(null);
      setSuccess(null);

      const response = await api.delete(`/classes/${classId}/mahasiswa/${studentId}`);

      if (response.data.success !== false) {
        // Move the student from assigned back to available
        const studentToMove = studentsInClass.find(s => s.id === studentId);
        if (studentToMove) {
          setAvailableStudents(prev => [...prev, studentToMove]);
          setStudentsInClass(prev => prev.filter(s => s.id !== studentId));
        }
        
        setSuccess('Mahasiswa berhasil dihapus dari kelas');
        setTimeout(() => setSuccess(null), 3000);
      } else {
        setError(response.data.message || 'Gagal menghapus mahasiswa');
      }
    } catch (error) {
      console.error('Error removing student:', error);
      setError(error.response?.data?.message || 'Gagal menghapus mahasiswa dari kelas');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Filter students based on search term
  const filteredAvailableStudents = availableStudents.filter(student =>
    !searchTerm ||
    student.nama.toLowerCase().includes(searchTerm.toLowerCase()) ||
    student.npm.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (student.email && student.email.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  const filteredStudentsInClass = studentsInClass.filter(student =>
    !searchTerm ||
    student.nama.toLowerCase().includes(searchTerm.toLowerCase()) ||
    student.npm.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (student.email && student.email.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  if (isLoading) {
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
              onClick={() => navigate('/admin/semua-kelas')}
              className="flex items-center px-4 py-2 text-gray-600 bg-white rounded-lg hover:bg-gray-50 transition-colors shadow"
            >
              <ArrowLeft className="w-4 h-4 mr-2" />
              Kembali
            </button>
            <div>
              <h1 className="text-3xl font-bold text-gray-900">Kelola Mahasiswa Kelas</h1>
              {classData && (
                <p className="text-gray-600 mt-1">
                  {classData.nama_kelas} - Semester {classData.semester} - {classData.tahun_ajaran}
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Class Info Card */}
        {classData && (
          <div className="bg-white rounded-lg shadow p-6 mb-6">
            <div className="flex items-center space-x-4">
              <div className="p-3 bg-blue-100 rounded-lg">
                <GraduationCap className="w-6 h-6 text-blue-600" />
              </div>
              <div className="flex-1">
                <h3 className="text-lg font-semibold text-gray-900">{classData.nama_kelas}</h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-2 text-sm text-gray-600">
                  <div>Semester: <span className="font-medium">{classData.semester}</span></div>
                  <div>Tahun Ajaran: <span className="font-medium">{classData.tahun_ajaran}</span></div>
                  <div>Kapasitas: <span className="font-medium">{studentsInClass.length} mahasiswa</span></div>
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
              placeholder="Cari mahasiswa berdasarkan nama, NPM, atau email..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Available Students */}
          <div className="bg-white rounded-lg shadow overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-200 bg-blue-50">
              <h3 className="text-lg font-semibold text-gray-900 flex items-center">
                <Plus className="w-5 h-5 mr-2 text-blue-600" />
                Mahasiswa Tersedia ({filteredAvailableStudents.length})
              </h3>
              <p className="text-sm text-gray-600 mt-1">Klik untuk menambahkan mahasiswa ke kelas</p>
            </div>
            
            <div className="max-h-96 overflow-y-auto">
              {filteredAvailableStudents.length === 0 ? (
                <div className="p-6 text-center text-gray-500">
                  <User className="w-12 h-12 mx-auto mb-3 text-gray-300" />
                  <p>Tidak ada mahasiswa tersedia</p>
                  <p className="text-sm">
                    {searchTerm ? 'Tidak ada mahasiswa yang cocok dengan pencarian' : 'Semua mahasiswa sudah ditambahkan atau tidak ada mahasiswa terdaftar'}
                  </p>
                </div>
              ) : (
                <div className="p-4 space-y-2">
                  {filteredAvailableStudents.map((student) => (
                    <div
                      key={student.id}
                      className="flex items-center justify-between p-3 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
                    >
                      <div className="flex-1">
                        <h4 className="font-medium text-gray-900">{student.nama}</h4>
                        <div className="flex items-center space-x-4 mt-1 text-sm text-gray-600">
                          <span>NPM: {student.npm}</span>
                          {student.email && <span>Email: {student.email}</span>}
                        </div>
                        <div className="flex items-center space-x-4 mt-1 text-sm text-gray-500">
                          {student.kelas && <span>Kelas: {student.kelas}</span>}
                          <span className="flex items-center">
                            <Calendar className="w-4 h-4 mr-1" />
                            Semester {student.semester} - {student.tahun_ajaran}
                          </span>
                        </div>
                      </div>
                      <button
                        onClick={() => handleAddStudent(student.id)}
                        disabled={isSubmitting}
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

          {/* Students in Class */}
          <div className="bg-white rounded-lg shadow overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-200 bg-green-50">
              <h3 className="text-lg font-semibold text-gray-900 flex items-center">
                <CheckCircle className="w-5 h-5 mr-2 text-green-600" />
                Mahasiswa dalam Kelas ({filteredStudentsInClass.length})
              </h3>
              <p className="text-sm text-gray-600 mt-1">Mahasiswa yang sudah terdaftar dalam kelas ini</p>
            </div>
            
            <div className="max-h-96 overflow-y-auto">
              {filteredStudentsInClass.length === 0 ? (
                <div className="p-6 text-center text-gray-500">
                  <Users className="w-12 h-12 mx-auto mb-3 text-gray-300" />
                  <p>Belum ada mahasiswa dalam kelas</p>
                  <p className="text-sm">
                    {searchTerm ? 'Tidak ada mahasiswa yang cocok dengan pencarian' : 'Tambahkan mahasiswa dari daftar mahasiswa tersedia'}
                  </p>
                </div>
              ) : (
                <div className="p-4 space-y-2">
                  {filteredStudentsInClass.map((student) => (
                    <div
                      key={student.id}
                      className="flex items-center justify-between p-3 border border-green-200 bg-green-50 rounded-lg"
                    >
                      <div className="flex-1">
                        <h4 className="font-medium text-gray-900">{student.nama}</h4>
                        <div className="flex items-center space-x-4 mt-1 text-sm text-gray-600">
                          <span>NPM: {student.npm}</span>
                          {student.email && <span>Email: {student.email}</span>}
                        </div>
                        <div className="flex items-center space-x-4 mt-1 text-sm text-gray-500">
                          {student.kelas && <span>Kelas: {student.kelas}</span>}
                          <span className="flex items-center">
                            <Calendar className="w-4 h-4 mr-1" />
                            Semester {student.semester} - {student.tahun_ajaran}
                          </span>
                        </div>
                      </div>
                      <button
                        onClick={() => handleRemoveStudent(student.id)}
                        disabled={isSubmitting}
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
                <User className="w-6 h-6 text-blue-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Mahasiswa Tersedia</p>
                <p className="text-2xl font-bold text-gray-900">{availableStudents.length}</p>
              </div>
            </div>
          </div>
          
          <div className="bg-white rounded-lg shadow p-4">
            <div className="flex items-center">
              <div className="p-3 bg-green-100 rounded-lg">
                <CheckCircle className="w-6 h-6 text-green-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Mahasiswa dalam Kelas</p>
                <p className="text-2xl font-bold text-gray-900">{studentsInClass.length}</p>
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
                <p className="text-2xl font-bold text-gray-900">{availableStudents.length}</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AddStudentToClass;