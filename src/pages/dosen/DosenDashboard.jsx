import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import * as XLSX from 'xlsx';
import api from '../../api';

const LecturerDashboard = () => {
  const navigate = useNavigate();
  
  // State management
  const [filters, setFilters] = useState({
    subject: '',
    class: '',
    date: '',
    pertemuan: ''
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [data, setData] = useState({
    classes: [],
    attendance: [],
    filteredAttendance: [],
    kelasMataKuliah: []
  });
  const [modal, setModal] = useState({
    show: false,
    subject: null,
    availableClasses: []
  });
  
  // New state for collapsible cards - Default semua tertutup
  const [collapsedMeetings, setCollapsedMeetings] = useState({});
  const [collapsedSubjects, setCollapsedSubjects] = useState({});
  const [collapsedClasses, setCollapsedClasses] = useState({});
  
  // Pagination state for each class table
  const [pagination, setPagination] = useState({});

  // Effects
  useEffect(() => {
    fetchAllData();
  }, []);

  useEffect(() => {
    filterAttendanceData();
  }, [data.attendance, filters]);

  // Data fetching
  const fetchAllData = async () => {
    try {
      setLoading(true);
      setError('');
      const [classesRes, attendanceRes, kmkRes] = await Promise.all([
        api.get('/classes/all'),
        api.get('/presensi/list'),
        api.get('/kelas-mata-kuliah/all')
      ]);
      
      setData({
        classes: classesRes.data.classes || [],
        attendance: attendanceRes.data.presensi || [],
        filteredAttendance: attendanceRes.data.presensi || [],
        kelasMataKuliah: kmkRes.data.kelas_mata_kuliah || []
      });
    } catch (err) {
      setError('Gagal memuat data: ' + (err.response?.data?.message || err.message));
    } finally {
      setLoading(false);
    }
  };

  const filterAttendanceData = () => {
    let filtered = [...data.attendance];
    
    if (filters.subject) {
      filtered = filtered.filter(record => 
        record.mata_kuliah.nama.toLowerCase().includes(filters.subject.toLowerCase()) ||
        record.mata_kuliah.kode.toLowerCase().includes(filters.subject.toLowerCase())
      );
    }
    
    if (filters.class) {
      filtered = filtered.filter(record => 
        record.kelas.nama_kelas.toLowerCase().includes(filters.class.toLowerCase())
      );
    }
    
    if (filters.date) {
      filtered = filtered.filter(record => record.tanggal === filters.date);
    }

    if (filters.pertemuan) {
      filtered = filtered.filter(record => 
        record.pertemuan !== undefined && 
        record.pertemuan !== null && 
        record.pertemuan.toString() === filters.pertemuan
      );
    }
    
    setData(prev => ({ ...prev, filteredAttendance: filtered }));
  };

  // Pagination functions
  const getPaginationKey = (subjectName, meetingName, className) => {
    return `${subjectName}-${meetingName}-${className}`;
  };

  const getCurrentPage = (subjectName, meetingName, className) => {
    const key = getPaginationKey(subjectName, meetingName, className);
    return pagination[key] || 1;
  };

  const setCurrentPage = (subjectName, meetingName, className, page) => {
    const key = getPaginationKey(subjectName, meetingName, className);
    setPagination(prev => ({
      ...prev,
      [key]: page
    }));
  };

  const getPaginatedData = (records, currentPage, itemsPerPage = 10) => {
    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    return records.slice(startIndex, endIndex);
  };

  const getTotalPages = (totalItems, itemsPerPage = 10) => {
    return Math.ceil(totalItems / itemsPerPage);
  };

  const handleCreateMeeting = () => {
    navigate('/dosen/tambah-pertemuan');
  };

  // Fixed toggle functions - Default tertutup (true)
  const toggleMeetingCollapse = (subjectKey, meetingKey) => {
    const key = `${subjectKey}-${meetingKey}`;
    setCollapsedMeetings(prev => ({
      ...prev,
      [key]: prev[key] !== undefined ? !prev[key] : false // Jika undefined, buka (false)
    }));
  };

  const toggleSubjectCollapse = (subjectKey) => {
    setCollapsedSubjects(prev => ({
      ...prev,
      [subjectKey]: prev[subjectKey] !== undefined ? !prev[subjectKey] : false // Jika undefined, buka (false)
    }));
  };

  const toggleClassCollapse = (subjectKey, meetingKey, className) => {
    const key = `${subjectKey}-${meetingKey}-${className}`;
    setCollapsedClasses(prev => ({
      ...prev,
      [key]: prev[key] !== undefined ? !prev[key] : false // Jika undefined, buka (false)
    }));
  };

  // Helper functions to check collapsed state - Default tertutup (true)
  const isSubjectCollapsed = (subjectKey) => {
    return collapsedSubjects[subjectKey] !== undefined ? collapsedSubjects[subjectKey] : true;
  };

  const isMeetingCollapsed = (subjectKey, meetingKey) => {
    const key = `${subjectKey}-${meetingKey}`;
    return collapsedMeetings[key] !== undefined ? collapsedMeetings[key] : true;
  };

  const isClassCollapsed = (subjectKey, meetingKey, className) => {
    const key = `${subjectKey}-${meetingKey}-${className}`;
    return collapsedClasses[key] !== undefined ? collapsedClasses[key] : true;
  };

  // Utility functions
  const getUniqueValues = (field) => {
    const values = new Set();
    data.attendance.forEach(record => {
      if (field === 'subjects') {
        values.add(`${record.mata_kuliah.nama} (${record.mata_kuliah.kode})`);
      } else if (field === 'classes') {
        values.add(record.kelas.nama_kelas);
      } else if (field === 'pertemuan') {
        // Tambahkan pengecekan untuk pertemuan undefined/null
        if (record.pertemuan !== undefined && record.pertemuan !== null) {
          values.add(record.pertemuan);
        }
      }
    });
    
    return Array.from(values).sort((a, b) => {
      if (field === 'pertemuan') {
        return parseInt(a) - parseInt(b);
      }
      return a.localeCompare(b);
    });
  };

  const groupBySubjectAndMeeting = () => {
    const grouped = {};
    data.filteredAttendance.forEach(record => {
      const subjectKey = `${record.mata_kuliah.nama} (${record.mata_kuliah.kode})`;
      if (!grouped[subjectKey]) {
        grouped[subjectKey] = {};
      }
      
      const meetingKey = `Pertemuan ${record.pertemuan}`;
      if (!grouped[subjectKey][meetingKey]) {
        grouped[subjectKey][meetingKey] = [];
      }
      
      grouped[subjectKey][meetingKey].push(record);
    });
    return grouped;
  };

  // New function to group by class within meeting
  const groupByClass = (records) => {
    const grouped = {};
    records.forEach(record => {
      const className = record.kelas.nama_kelas;
      if (!grouped[className]) {
        grouped[className] = [];
      }
      grouped[className].push(record);
    });
    return grouped;
  };

  const groupBySubject = () => {
    const grouped = {};
    data.filteredAttendance.forEach(record => {
      const key = `${record.mata_kuliah.nama} (${record.mata_kuliah.kode})`;
      if (!grouped[key]) grouped[key] = [];
      grouped[key].push(record);
    });
    return grouped;
  };

  const getStatistics = (records = data.filteredAttendance) => ({
    total: records.length,
    hadir: records.filter(r => r.status_kehadiran === 'Hadir').length,
    alpha: records.filter(r => r.status_kehadiran === 'Alpha').length,
    izinSakit: records.filter(r => ['Izin', 'Sakit'].includes(r.status_kehadiran)).length
  });

  // Export to Excel function
  const handleExportToExcel = () => {
    try {
      const wb = XLSX.utils.book_new();
      
      // Group data by subject only (not by meeting)
      const dataBySubject = {};
      
      data.filteredAttendance.forEach(record => {
        const subjectKey = record.mata_kuliah.kode; // Gunakan kode mata kuliah sebagai key
        const subjectName = record.mata_kuliah.nama;
        
        if (!dataBySubject[subjectKey]) {
          dataBySubject[subjectKey] = {
            name: subjectName,
            code: subjectKey,
            records: []
          };
        }
        
        dataBySubject[subjectKey].records.push(record);
      });

      // Create sheet for each subject
      Object.entries(dataBySubject).forEach(([subjectCode, subjectData]) => {
        // Sort records by pertemuan and then by nama mahasiswa
        const sortedRecords = subjectData.records.sort((a, b) => {
          if (a.pertemuan !== b.pertemuan) {
            return (a.pertemuan || 0) - (b.pertemuan || 0);
          }
          return a.mahasiswa.nama.localeCompare(b.mahasiswa.nama);
        });

        // Prepare sheet data
        const sheetData = sortedRecords.map((record, index) => ({
          'No': index + 1,
          'NPM': record.mahasiswa.npm,
          'Nama Mahasiswa': record.mahasiswa.nama,
          'Kelas': record.kelas.nama_kelas,
          'Mata Kuliah': `${record.mata_kuliah.nama} (${record.mata_kuliah.kode})`,
          'Pertemuan': record.pertemuan || 'N/A',
          'Tanggal': record.tanggal ? new Date(record.tanggal).toLocaleDateString('id-ID') : 'N/A',
          'Hari': record.hari || 'N/A',
          'Jadwal': record.jadwal || 'N/A',
          'Waktu Presensi': record.waktu_presensi ? 
            new Date(record.waktu_presensi).toLocaleString('id-ID') : 'Belum absen',
          'Status Presensi': record.status_presensi === 'Present' ? 'Hadir' : 'Tidak Hadir',
          'Status Kehadiran': record.status_kehadiran || 'N/A'
        }));

        // Clean sheet name - gunakan kode mata kuliah dan batasi karakter
        let cleanSheetName = subjectCode.replace(/[\\\/\?\*\[\]:]/g, '').trim();
        
        // Pastikan nama sheet tidak melebihi 31 karakter
        if (cleanSheetName.length > 31) {
          cleanSheetName = cleanSheetName.substring(0, 31);
        }
        
        // Pastikan nama sheet tidak kosong
        if (!cleanSheetName) {
          cleanSheetName = `Sheet_${Object.keys(dataBySubject).indexOf(subjectCode) + 1}`;
        }

        // Check for duplicate sheet names dan tambahkan suffix jika perlu
        let finalSheetName = cleanSheetName;
        let counter = 1;
        while (wb.SheetNames.includes(finalSheetName)) {
          const suffix = `_${counter}`;
          const maxLength = 31 - suffix.length;
          finalSheetName = cleanSheetName.substring(0, maxLength) + suffix;
          counter++;
        }

        // Create worksheet
        const ws = XLSX.utils.json_to_sheet(sheetData);
        
        // Set column widths for better readability
        const colWidths = [
          { wch: 5 },   // No
          { wch: 12 },  // NPM
          { wch: 25 },  // Nama Mahasiswa
          { wch: 10 },  // Kelas
          { wch: 30 },  // Mata Kuliah
          { wch: 10 },  // Pertemuan
          { wch: 12 },  // Tanggal
          { wch: 10 },  // Hari
          { wch: 15 },  // Jadwal
          { wch: 20 },  // Waktu Presensi
          { wch: 15 },  // Status Presensi
          { wch: 15 }   // Status Kehadiran
        ];
        ws['!cols'] = colWidths;

        // Add worksheet to workbook
        XLSX.utils.book_append_sheet(wb, ws, finalSheetName);
      });

      // If no data to export
      if (Object.keys(dataBySubject).length === 0) {
        const emptyData = [{ 
          'Pesan': 'Tidak ada data untuk diekspor',
          'Info': 'Silakan periksa filter atau pastikan data presensi tersedia'
        }];
        const ws = XLSX.utils.json_to_sheet(emptyData);
        XLSX.utils.book_append_sheet(wb, ws, 'Info');
      }

      // Create summary sheet if there are multiple subjects
      if (Object.keys(dataBySubject).length > 1) {
        const summaryData = Object.entries(dataBySubject).map(([ subjectCode, subjectData], index) => {
          const stats = getStatistics(subjectData.records);
          return {
            'No': index + 1,
            'Kode Mata Kuliah': subjectCode,
            'Nama Mata Kuliah': subjectData.name,
            'Total Presensi': stats.total,
            'Hadir': stats.hadir,
            'Alpha': stats.alpha,
            'Izin/Sakit': stats.izinSakit,
            'Persentase Kehadiran': stats.total > 0 ? 
              `${((stats.hadir / stats.total) * 100).toFixed(1)}%` : '0%'
          };
        });

        const summaryWs = XLSX.utils.json_to_sheet(summaryData);
        summaryWs['!cols'] = [
          { wch: 5 },   // No
          { wch: 15 },  // Kode
          { wch: 30 },  // Nama Mata Kuliah
          { wch: 12 },  // Total
          { wch: 8 },   // Hadir
          { wch: 8 },   // Alpha
          { wch: 12 },  // Izin/Sakit
          { wch: 18 }   // Persentase
        ];
        
        // Insert summary sheet at the beginning
        const sheetNames = wb.SheetNames;
        wb.SheetNames = ['Ringkasan', ...sheetNames];
        wb.Sheets['Ringkasan'] = summaryWs;
      }

      // Generate filename with current date and filter info
      let filename = 'Data_Presensi';
      
      // Add filter info to filename
      const activeFilters = [];
      if (filters.subject) activeFilters.push('MK');
      if (filters.class) activeFilters.push('Kelas');
      if (filters.pertemuan) activeFilters.push('Pertemuan');
      if (filters.date) activeFilters.push('Tanggal');
      
      if (activeFilters.length > 0) {
        filename += `_${activeFilters.join('_')}`;
      }
      
      filename += `_${new Date().toISOString().split('T')[0]}.xlsx`;

      // Write file
      XLSX.writeFile(wb, filename);
      
      // Show success message (optional)
      console.log(`File ${filename} berhasil diekspor`);

    } catch (error) {
      console.error('Error exporting to Excel:', error);
      setError(`Gagal mengekspor data ke Excel: ${error.message}`);
    }
  };

  const handleOpenClassSelector = (subjectData, pertemuan = null) => {
    const subjectCode = subjectData?.[0]?.mata_kuliah?.kode;
    const subjectName = subjectData?.[0]?.mata_kuliah?.nama;
    
    if (!subjectCode) {
      setError(`Kode mata kuliah tidak ditemukan untuk ${subjectName || 'mata kuliah ini'}.`);
      return;
    }

    // Jika pertemuan tidak diberikan, ambil dari data pertama
    const meetingNumber = pertemuan || subjectData?.[0]?.pertemuan;
    
    if (!meetingNumber) {
      setError(`Nomor pertemuan tidak ditemukan.`);
      return;
    }

    // PERBAIKAN: Ambil kelas yang sudah memiliki data presensi untuk pertemuan ini
    // Filter berdasarkan mata kuliah dan pertemuan yang sudah ada di data presensi
    const classesWithAttendance = subjectData
      .filter(record => record.pertemuan === meetingNumber)
      .reduce((acc, record) => {
        const classId = record.kelas.id;
        const className = record.kelas.nama_kelas;
        
        if (!acc.find(cls => cls.id === classId)) {
          // Cari kelas_mata_kuliah_id dari data kelasMataKuliah
          const kmk = data.kelasMataKuliah.find(k => 
            k.mata_kuliah.kode === subjectCode && 
            k.kelas.id === classId
          );
          
          if (kmk) {
            acc.push({
              id: classId,
              nama_kelas: className,
              kelas_mata_kuliah_id: kmk.id
            });
          }
        }
        return acc;
      }, []);
    
    if (classesWithAttendance.length === 0) {
      setError(`Tidak ada data presensi untuk mata kuliah ${subjectName} pertemuan ${meetingNumber}.`);
      return;
    }

    if (classesWithAttendance.length === 1) {
      // Langsung navigate jika hanya ada 1 kelas
      navigate(`/dosen/presensi/${subjectCode}/${meetingNumber}/${classesWithAttendance[0].kelas_mata_kuliah_id}`);
      return;
    }

    // Tampilkan modal jika ada lebih dari 1 kelas
    setModal({
      show: true,
      subject: { 
        code: subjectCode, 
        name: subjectName, 
        data: subjectData,
        pertemuan: meetingNumber 
      },
      availableClasses: classesWithAttendance
    });
  };

  const handleClassSelection = (selectedClass) => {
    navigate(`/dosen/presensi/${modal.subject.code}/${modal.subject.pertemuan}/${selectedClass.kelas_mata_kuliah_id}`);
    setModal({ show: false, subject: null, availableClasses: [] });
  };

  // Event handlers
  const handleFilterChange = (field, value) => {
    setFilters(prev => ({ ...prev, [field]: value }));
  };

  const handleClearFilters = () => {
    setFilters({ subject: '', class: '', date: '', pertemuan: '' });
  };

  const handleUpdateKehadiran = async (presensiId, newStatus) => {
    // Simpan state lama jika update gagal
    const originalAttendance = [...data.attendance];

    // 1. Update UI secara optimis untuk responsivitas
    const updatedAttendance = data.attendance.map(record =>
      record.id === presensiId
        ? { ...record, status_kehadiran: newStatus }
        : record
    );
    setData(prev => ({ ...prev, attendance: updatedAttendance, filteredAttendance: updatedAttendance }));

    try {
      // 2. Kirim perubahan ke backend
      await api.put(`/presensi/update/${presensiId}`, {
        status_kehadiran: newStatus
      });
      
      // Jika berhasil, tidak perlu melakukan apa-apa lagi karena UI sudah diupdate.
      // Anda bisa menambahkan notifikasi sukses di sini jika mau.

    } catch (err) {
      // 3. Jika gagal, kembalikan data ke state semula dan tampilkan error
      console.error('Gagal memperbarui status presensi:', err);
      setError('Gagal memperbarui status. Perubahan dibatalkan.');
      setData(prev => ({ 
          ...prev, 
          attendance: originalAttendance, 
          filteredAttendance: originalAttendance 
      }));
    }
  };

  // Updated Pagination Component
  const PaginationControls = ({ currentPage, totalPages, onPageChange, className }) => {
    if (totalPages <= 1) return null;

    const getPageNumbers = () => {
      const pages = [];
      const maxVisiblePages = 5;
      
      if (totalPages <= maxVisiblePages) {
        for (let i = 1; i <= totalPages; i++) {
          pages.push(i);
        }
      } else {
        if (currentPage <= 3) {
          for (let i = 1; i <= 4; i++) {
            pages.push(i);
          }
          pages.push('...');
          pages.push(totalPages);
        } else if (currentPage >= totalPages - 2) {
          pages.push(1);
          pages.push('...');
          for (let i = totalPages - 3; i <= totalPages; i++) {
            pages.push(i);
          }
        } else {
          pages.push(1);
          pages.push('...');
          for (let i = currentPage - 1; i <= currentPage + 1; i++) {
            pages.push(i);
          }
          pages.push('...');
          pages.push(totalPages);
        }
      }
      
      return pages;
    };

    return (
      <div className={`flex items-center justify-between mt-4 ${className}`}>
        <div className="text-sm text-gray-700">
          Halaman {currentPage} dari {totalPages}
        </div>
        
        <div className="flex gap-1">
          <button
            onClick={() => onPageChange(currentPage - 1)}
            disabled={currentPage === 1}
            className="px-3 py-1 text-sm border border-gray-300 rounded-md hover:bg-gray-100 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Previous
          </button>
          
          {getPageNumbers().map((page, index) => (
            <button
              key={index}
              onClick={() => typeof page === 'number' ? onPageChange(page) : null}
              disabled={page === '...'}
              className={`px-3 py-1 text-sm border border-gray-300 rounded-md ${
                page === currentPage 
                  ? 'bg-blue-500 text-white border-blue-500' 
                  : page === '...' 
                    ? 'cursor-default' 
                    : 'hover:bg-gray-100'
              }`}
            >
              {page}
            </button>
          ))}
          
          <button
            onClick={() => onPageChange(currentPage + 1)}
            disabled={currentPage === totalPages}
            className="px-3 py-1 text-sm border border-gray-300 rounded-md hover:bg-gray-100 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Next
          </button>
        </div>
      </div>
    );
  };

  // New ClassTable component for better organization and pagination
  const ClassTable = ({ records, subjectName, meetingName, className }) => {
    const currentPage = getCurrentPage(subjectName, meetingName, className);
    const totalPages = getTotalPages(records.length);
    const paginatedRecords = getPaginatedData(records, currentPage);
    const classStats = getStatistics(records);
    const classCollapsed = isClassCollapsed(subjectName, meetingName, className);
    
    return (
      <div className="border border-gray-200 rounded-lg mb-4">
        {/* Class Header - Collapsible */}
        <div 
          className="bg-gray-50 p-4 border-b border-gray-200 cursor-pointer hover:bg-gray-100 transition-colors"
          onClick={() => toggleClassCollapse(subjectName, meetingName, className)}
        >
          <div className="flex justify-between items-center">
            <div className="flex items-center gap-3">
              <span className="text-lg font-medium">
                {classCollapsed ? '▶' : '▼'}
              </span>
              <div>
                <h4 className="text-lg font-semibold text-gray-900">Kelas {className}</h4>
                <p className="text-sm text-gray-600">Total {records.length} mahasiswa</p>
              </div>
            </div>
            
            <div className="flex gap-4">
              <div className="text-center">
                <div className="text-lg font-bold text-blue-600">{classStats.total}</div>
                <div className="text-xs text-gray-600">Total</div>
              </div>
              <div className="text-center">
                <div className="text-lg font-bold text-green-600">{classStats.hadir}</div>
                <div className="text-xs text-gray-600">Hadir</div>
              </div>
              <div className="text-center">
                <div className="text-lg font-bold text-red-600">{classStats.alpha}</div>
                <div className="text-xs text-gray-600">Alpha</div>
              </div>
              <div className="text-center">
                <div className="text-lg font-bold text-yellow-600">{classStats.izinSakit}</div>
                <div className="text-xs text-gray-600">Izin/Sakit</div>
              </div>
            </div>
          </div>
        </div>

        {/* Class Table Content */}
        {!classCollapsed && (
          <div className="p-4">
            <div className="overflow-x-auto">
              <table className="min-w-full table-auto border-collapse">
                <thead className="bg-gray-50">
                  <tr>
                    {['No', 'NPM', 'Nama Mahasiswa', 'Tanggal', 'Hari', 'Jadwal', 'Waktu Presensi', 'Status Presensi', 'Status Kehadiran'].map(header => (
                      <th key={header} className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider border-b">
                        {header}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {paginatedRecords.map((record, index) => {
                    // Calculate the row number based on current page and index
                    const rowNumber = (currentPage - 1) * 10 + index + 1;
                    
                    return (
                      <tr key={record.id} className={index % 2 === 0 ? 'bg-white' : 'bg-gray-50'}>
                        <td className="px-4 py-3 text-sm text-gray-900 font-medium">{rowNumber}</td>
                        <td className="px-4 py-3 text-sm text-gray-900">{record.mahasiswa.npm}</td>
                        <td className="px-4 py-3 text-sm text-gray-900">{record.mahasiswa.nama}</td>
                        <td className="px-4 py-3 text-sm text-gray-900">{new Date(record.tanggal).toLocaleDateString('id-ID')}</td>
                        <td className="px-4 py-3 text-sm text-gray-900">{record.hari}</td>
                        <td className="px-4 py-3 text-sm text-gray-900">{record.jadwal}</td>
                        <td className="px-4 py-3 text-sm text-gray-900">
                          {record.waktu_presensi ? new Date(record.waktu_presensi).toLocaleString('id-ID') : 'Belum absen'}
                        </td>
                        <td className="px-4 py-3 text-sm">
                          <span className={`px-2 py-1 text-xs font-medium rounded-full ${
                            record.status_presensi === 'Present' 
                              ? 'bg-green-100 text-green-800' 
                              : 'bg-red-100 text-red-800'
                          }`}>
                            {record.status_presensi === 'Present' ? 'Hadir' : 'Tidak Hadir'}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-sm">
                          <select
                            value={record.status_kehadiran}
                            onChange={(e) => handleUpdateKehadiran(record.id, e.target.value)}
                            className="text-sm border border-gray-300 rounded-md px-2 py-1 focus:outline-none focus:ring-2 focus:ring-blue-500"
                          >
                            <option value="Alpha">Alpha</option>
                            <option value="Izin">Izin</option>
                            <option value="Sakit">Sakit</option>
                            <option value="Hadir">Hadir</option>
                          </select>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Pagination for this class */}
            <PaginationControls
              currentPage={currentPage}
              totalPages={totalPages}
              onPageChange={(page) => setCurrentPage(subjectName, meetingName, className, page)}
            />
          </div>
        )}
      </div>
    );
  };

  // Updated AttendanceTable with improved class separation
  const AttendanceTable = ({ data: tableData, meetingTitle = null, subjectName = '', meetingName = '' }) => {
    if (!tableData || tableData.length === 0) {
      return (
        <div className="text-center py-8 text-gray-500">
          {loading ? 'Memuat data...' : 'Tidak ada data presensi yang ditemukan'}
        </div>
      );
    }

    // Group data by class if we're in the card view (have subjectName and meetingName)
    if (subjectName && meetingName) {
      const classesByName = groupByClass(tableData);
      
      return (
        <div className="space-y-4">
          {Object.entries(classesByName).map(([className, classRecords]) => (
            <ClassTable
              key={className}
              records={classRecords}
              subjectName={subjectName}
              meetingName={meetingName}
              className={className}
            />
          ))}
        </div>
      );
    }

    // Original table for filtered view (when filters are applied)
    const stats = getStatistics(tableData);
    
    return (
      <div className="bg-white rounded-lg shadow-sm border border-gray-200">
        {meetingTitle && (
          <div className="px-6 py-4 border-b border-gray-200">
            <div className="flex justify-between items-center">
              <h3 className="text-lg font-semibold text-gray-900">{meetingTitle}</h3>
              <div className="flex gap-4 text-sm text-gray-600">
                Total: {stats.total} | 
                Hadir: {stats.hadir} | 
                Alpha: {stats.alpha} | 
                Izin/Sakit: {stats.izinSakit}
              </div>
            </div>
          </div>
        )}
        
        <div className="overflow-x-auto">
          <table className="min-w-full table-auto">
            <thead className="bg-gray-50">
              <tr>
                {['No', 'NPM', 'Nama Mahasiswa', 'Kelas', 'Mata Kuliah', 'Pertemuan', 'Tanggal', 'Hari', 'Jadwal', 'Waktu Presensi', 'Status Presensi', 'Status Kehadiran'].map(header => (
                  <th key={header} className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider border-b">
                    {header}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {tableData.length > 0 ? (
                tableData.map((record, index) => (
                  <tr key={record.id} className={index % 2 === 0 ? 'bg-white' : 'bg-gray-50'}>
                    <td className="px-4 py-3 text-sm text-gray-900 font-medium">{index + 1}</td>
                    <td className="px-4 py-3 text-sm text-gray-900">{record.mahasiswa.npm}</td>
                    <td className="px-4 py-3 text-sm text-gray-900">{record.mahasiswa.nama}</td>
                    <td className="px-4 py-3 text-sm text-gray-900">{record.kelas.nama_kelas}</td>
                    <td className="px-4 py-3 text-sm text-gray-900">{record.mata_kuliah.kode}</td>
                    <td className="px-4 py-3 text-sm">
                      <span className="px-2 py-1 text-xs font-medium bg-blue-100 text-blue-800 rounded-full">
                        {record.pertemuan}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-900">{new Date(record.tanggal).toLocaleDateString('id-ID')}</td>
                    <td className="px-4 py-3 text-sm text-gray-900">{record.hari}</td>
                    <td className="px-4 py-3 text-sm text-gray-900">{record.jadwal}</td>
                    <td className="px-4 py-3 text-sm text-gray-900">
                      {record.waktu_presensi ? new Date(record.waktu_presensi).toLocaleString('id-ID') : 'Belum absen'}
                    </td>
                    <td className="px-4 py-3 text-sm">
                      <span className={`px-2 py-1 text-xs font-medium rounded-full ${
                        record.status_presensi === 'Present' 
                          ? 'bg-green-100 text-green-800' 
                          : 'bg-red-100 text-red-800'
                      }`}>
                        {record.status_presensi === 'Present' ? 'Hadir' : 'Tidak Hadir'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-sm">
                      <select
                        value={record.status_kehadiran}
                        onChange={(e) => handleUpdateKehadiran(record.id, e.target.value)}
                        className="text-sm border border-gray-300 rounded-md px-2 py-1 focus:outline-none focus:ring-2 focus:ring-blue-500"
                      >
                        <option value="Alpha">Alpha</option>
                        <option value="Izin">Izin</option>
                        <option value="Sakit">Sakit</option>
                        <option value="Hadir">Hadir</option>
                      </select>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="12" className="px-4 py-8 text-center text-gray-500">
                    {loading ? 'Memuat data...' : 'Tidak ada data presensi yang ditemukan'}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    );
  };

// Continue from where it was cut off
  const shouldShowFiltered = filters.subject || filters.class || filters.date || filters.pertemuan;

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Memuat data...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 py-8">
        {/* Header */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 mb-8">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Dashboard Dosen</h1>
              <p className="text-gray-600 mt-1">Kelola presensi dan pertemuan mata kuliah</p>
            </div>
            <div className="flex gap-3">
              <button
                onClick={handleCreateMeeting}
                className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors"
              >
                Tambah Pertemuan
              </button>
              <button
                onClick={handleExportToExcel}
                className="px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 transition-colors"
              >
                Export Excel
              </button>
            </div>
          </div>
        </div>

        {/* Error Message */}
        {error && (
          <div className="bg-red-50 border border-red-200 rounded-md p-4 mb-6">
            <div className="flex items-center">
              <div className="text-red-400 mr-3">⚠</div>
              <div className="text-red-700">{error}</div>
              <button
                onClick={() => setError('')}
                className="ml-auto text-red-400 hover:text-red-600"
              >
                ✕
              </button>
            </div>
          </div>
        )}

        {/* Filters */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 mb-8">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Filter Data</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Mata Kuliah</label>
              <select
                value={filters.subject}
                onChange={(e) => handleFilterChange('subject', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="">Semua Mata Kuliah</option>
                {getUniqueValues('subjects').map(subject => (
                  <option key={subject} value={subject}>{subject}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Kelas</label>
              <select
                value={filters.class}
                onChange={(e) => handleFilterChange('class', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="">Semua Kelas</option>
                {getUniqueValues('classes').map(cls => (
                  <option key={cls} value={cls}>{cls}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Tanggal</label>
              <input
                type="date"
                value={filters.date}
                onChange={(e) => handleFilterChange('date', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Pertemuan</label>
              <select
                value={filters.pertemuan}
                onChange={(e) => handleFilterChange('pertemuan', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="">Semua Pertemuan</option>
                {getUniqueValues('pertemuan').map(pertemuan => (
                  <option key={pertemuan} value={pertemuan}>Pertemuan {pertemuan}</option>
                ))}
              </select>
            </div>
          </div>

          <button
            onClick={handleClearFilters}
            className="px-4 py-2 bg-gray-600 text-white rounded-md hover:bg-gray-700 transition-colors"
          >
            Clear Filters
          </button>
        </div>

        {/* Main Content */}
        {shouldShowFiltered ? (
          /* Filtered View */
          <div className="space-y-6">
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
              <h2 className="text-lg font-semibold text-gray-900 mb-4">Hasil Filter</h2>
              <AttendanceTable
                data={data.filteredAttendance.map((record, index) => ({
                  ...record,
                  displayIndex: index + 1 // Add display index for filtered results
                }))}
                meetingTitle="Data Presensi Terfilter"
              />
            </div>
          </div>
        ) : (
          /* Card View - Grouped by Subject and Meeting */
          <div className="space-y-6">
            {Object.entries(groupBySubjectAndMeeting()).length === 0 ? (
              <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-8 text-center">
                <div className="text-gray-500 text-lg">Tidak ada data presensi yang tersedia</div>
                <p className="text-gray-400 mt-2">Mulai dengan membuat pertemuan baru</p>
              </div>
            ) : (
              Object.entries(groupBySubjectAndMeeting()).map(([subjectName, meetings]) => (
                <div key={subjectName} className="bg-white rounded-lg shadow-sm border border-gray-200">
                  {/* Subject Header */}
                  <div
                    className="p-6 border-b border-gray-200 cursor-pointer hover:bg-gray-50 transition-colors"
                    onClick={() => toggleSubjectCollapse(subjectName)}
                  >
                    <div className="flex justify-between items-center">
                      <div className="flex items-center gap-3">
                        <span className="text-xl">
                          {isSubjectCollapsed(subjectName) ? '▶' : '▼'}
                        </span>
                        <div>
                          <h2 className="text-xl font-bold text-gray-900">{subjectName}</h2>
                          <p className="text-gray-600">
                            {Object.keys(meetings).length} pertemuan tersedia
                          </p>
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="text-2xl font-bold text-blue-600">
                          {Object.values(meetings).reduce((acc, records) => acc + records.length, 0)}
                        </div>
                        <div className="text-sm text-gray-600">Total Presensi</div>
                      </div>
                    </div>
                  </div>

                  {/* Subject Content */}
                  {!isSubjectCollapsed(subjectName) && (
                    <div className="p-6 space-y-6">
                      {Object.entries(meetings).map(([meetingName, records]) => {
                        const meetingStats = getStatistics(records);
                        const meetingCollapsed = isMeetingCollapsed(subjectName, meetingName);
                        
                        return (
                          <div key={meetingName} className="border border-gray-200 rounded-lg">
                            {/* Meeting Header */}
                            <div
                              className="bg-gray-50 p-4 border-b border-gray-200 cursor-pointer hover:bg-gray-100 transition-colors"
                              onClick={() => toggleMeetingCollapse(subjectName, meetingName)}
                            >
                              <div className="flex justify-between items-center">
                                <div className="flex items-center gap-3">
                                  <span className="text-lg">
                                    {meetingCollapsed ? '▶' : '▼'}
                                  </span>
                                  <div>
                                    <h3 className="text-lg font-semibold text-gray-900">
                                      {meetingName}
                                    </h3>
                                    <p className="text-sm text-gray-600">
                                      {records[0]?.tanggal ? new Date(records[0].tanggal).toLocaleDateString('id-ID') : 'Tanggal tidak tersedia'} - {records[0]?.hari || 'Hari tidak tersedia'}
                                    </p>
                                  </div>
                                </div>
                                
                                <div className="flex items-center gap-6">
                                  <div className="flex gap-4 text-sm">
                                    <div className="text-center">
                                      <div className="text-lg font-bold text-blue-600">{meetingStats.total}</div>
                                      <div className="text-xs text-gray-600">Total</div>
                                    </div>
                                    <div className="text-center">
                                      <div className="text-lg font-bold text-green-600">{meetingStats.hadir}</div>
                                      <div className="text-xs text-gray-600">Hadir</div>
                                    </div>
                                    <div className="text-center">
                                      <div className="text-lg font-bold text-red-600">{meetingStats.alpha}</div>
                                      <div className="text-xs text-gray-600">Alpha</div>
                                    </div>
                                    <div className="text-center">
                                      <div className="text-lg font-bold text-yellow-600">{meetingStats.izinSakit}</div>
                                      <div className="text-xs text-gray-600">Izin/Sakit</div>
                                    </div>
                                  </div>
                                  
                                  <button
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      handleOpenClassSelector(records, records[0]?.pertemuan);
                                    }}
                                    className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors text-sm"
                                  >
                                    Buka Presensi
                                  </button>
                                </div>
                              </div>
                            </div>

                            {/* Meeting Content */}
                            {!meetingCollapsed && (
                              <div className="p-4">
                                <AttendanceTable
                                  data={records}
                                  subjectName={subjectName}
                                  meetingName={meetingName}
                                />
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        )}

        {/* Class Selection Modal */}
        {modal.show && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg p-6 w-full max-w-md mx-4">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">
                Pilih Kelas untuk {modal.subject?.name}
              </h3>
              <p className="text-sm text-gray-600 mb-4">
                Pertemuan {modal.subject?.pertemuan}
              </p>
              
              <div className="space-y-2 mb-6">
                {modal.availableClasses.map(cls => (
                  <button
                    key={cls.id}
                    onClick={() => handleClassSelection(cls)}
                    className="w-full text-left px-4 py-3 border border-gray-200 rounded-md hover:bg-gray-50 transition-colors"
                  >
                    <div className="font-medium text-gray-900">Kelas {cls.nama_kelas}</div>
                  </button>
                ))}
              </div>
              
              <div className="flex justify-end gap-3">
                <button
                  onClick={() => setModal({ show: false, subject: null, availableClasses: [] })}
                  className="px-4 py-2 text-gray-600 border border-gray-300 rounded-md hover:bg-gray-50"
                >
                  Batal
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default LecturerDashboard;