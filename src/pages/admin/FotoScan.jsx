import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../../api';

const FotoScan = () => {
    const { mahasiswaId } = useParams();
    const navigate = useNavigate();

    const [mahasiswa, setMahasiswa] = useState(null);
    const [photos, setPhotos] = useState([]);
    const [loading, setLoading] = useState(true);
    const [isDeleting, setIsDeleting] = useState(false);
    const [error, setError] = useState('');
    const [imageErrors, setImageErrors] = useState({}); // Track failed images

    useEffect(() => {
        const fetchData = async () => {
            if (!mahasiswaId) {
                setError('ID Mahasiswa tidak valid.');
                setLoading(false);
                return;
            }

            try {
                setLoading(true);
                // 1. Ambil data mahasiswa
                const mahasiswaRes = await api.get(`/mahasiswa/${mahasiswaId}`);
                if (mahasiswaRes.data?.data) {
                    setMahasiswa(mahasiswaRes.data.data);
                } else {
                    throw new Error('Data mahasiswa tidak ditemukan');
                }

                // 2. Ambil daftar URL foto
                const photosRes = await api.get(`/face-scan/photos/${mahasiswaId}`);
                if (photosRes.data?.status === 'success') {
                    const photoList = photosRes.data.photos || [];
                    console.log('Photos received:', photoList); // Debug log
                    setPhotos(photoList);
                } else {
                    throw new Error(photosRes.data.message || 'Gagal mengambil data foto');
                }

            } catch (err) {
                console.error('Error fetching data:', err);
                setError(err.message || 'Terjadi kesalahan saat memuat data.');
            } finally {
                setLoading(false);
            }
        };

        fetchData();
    }, [mahasiswaId]);

        const handleDeleteData = async () => {
        const confirmation = window.confirm(
            `Apakah Anda yakin ingin menghapus semua data wajah untuk ${mahasiswa?.nama}? Tindakan ini akan menghapus foto dan data embedding secara permanen.`
        );

        if (confirmation) {
            setIsDeleting(true);
            setError('');
            try {
                const response = await api.delete(`/face-scan/delete-face-data/${mahasiswaId}`);
                
                alert(response.data.message); // Tampilkan pesan sukses
                navigate('/admin/semua-mahasiswa'); // Arahkan kembali ke daftar mahasiswa

            } catch (err) {
                const errorMessage = err.response?.data?.message || 'Gagal menghapus data.';
                console.error('Deletion error:', errorMessage);
                setError(errorMessage);
            } finally {
                setIsDeleting(false);
            }
        }
    };

    // Handle image load errors
    const handleImageError = (index, photoUrl) => {
        console.error(`Failed to load image ${index}:`, photoUrl);
        setImageErrors(prev => ({
            ...prev,
            [index]: true
        }));
    };

    // Handle image load success
    const handleImageLoad = (index) => {
        console.log(`Successfully loaded image ${index}`);
        setImageErrors(prev => ({
            ...prev,
            [index]: false
        }));
    };

    if (loading) {
        return (
            <div className="min-h-screen bg-gray-100 flex items-center justify-center">
                <div className="text-center">
                    <div className="animate-spin rounded-full h-24 w-24 border-b-2 border-blue-600 mx-auto"></div>
                    <p className="mt-4 text-gray-600">Memuat galeri foto...</p>
                </div>
            </div>
        );
    }

    if (error) {
        return (
            <div className="min-h-screen bg-gray-100 flex items-center justify-center p-4">
                <div className="text-center bg-white p-8 rounded-lg shadow-md">
                    <div className="bg-red-100 border border-red-400 text-red-700 px-6 py-4 rounded-lg">
                        <h2 className="text-lg font-semibold mb-2">Error</h2>
                        <p>{error}</p>
                        <button
                            onClick={() => navigate(-1)}
                            className="mt-4 px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
                        >
                            Kembali
                        </button>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-gray-100 p-4">
            <div className="max-w-6xl mx-auto">
                {/* Header */}
                <div className="bg-white rounded-lg shadow-md p-6 mb-6">
                    <div className="flex justify-between items-start">
                        <div>
                            <h1 className="text-2xl font-bold text-gray-900">Galeri Foto Wajah Mahasiswa</h1>
                            {mahasiswa && (
                                <div className="mt-2 text-gray-600">
                                    <p><strong>Nama:</strong> {mahasiswa.nama}</p>
                                    <p><strong>NPM:</strong> {mahasiswa.npm}</p>
                                </div>
                            )}
                        </div>
                        <button
                            onClick={() => navigate(-1)}
                            className="px-4 py-2 text-gray-600 hover:text-gray-800"
                        >
                            ← Kembali
                        </button>
                    </div>

                    {photos.length > 0 && (
                        <div className="mt-4 border-t pt-4">
                            <button
                                onClick={handleDeleteData}
                                disabled={isDeleting}
                                className="w-full px-4 py-2 bg-red-600 text-white font-semibold rounded-lg hover:bg-red-700 disabled:bg-red-300 disabled:cursor-not-allowed"
                            >
                                {isDeleting ? 'Menghapus...' : 'Hapus Semua Data Wajah'}
                            </button>
                        </div>
                    )}
                </div>

                {/* Photo Grid */}
                {photos.length > 0 ? (
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
                        {photos.map((photo, index) => (
                            <div key={index} className="bg-white rounded-lg shadow-md overflow-hidden transform hover:scale-105 transition-transform duration-300">
                                {imageErrors[index] ? (
                                    // Show error placeholder
                                    <div className="w-full h-48 bg-red-100 flex items-center justify-center">
                                        <div className="text-center p-4">
                                            <div className="text-red-500 text-2xl mb-2">❌</div>
                                            <p className="text-red-600 text-xs">Gagal memuat foto</p>
                                            <p className="text-red-500 text-xs mt-1">{photo.filename}</p>
                                        </div>
                                    </div>
                                ) : (
                                    <img
                                        src={photo.url}
                                        alt={`Foto ${mahasiswa?.nama || 'mahasiswa'} - ${index + 1}`}
                                        className="w-full h-48 object-cover"
                                        loading="lazy"
                                        onError={() => handleImageError(index, photo.url)}
                                        onLoad={() => handleImageLoad(index)}
                                    />
                                )}
                                <div className="p-2">
                                    <p className="text-xs text-gray-600 truncate" title={photo.filename}>
                                        {photo.filename}
                                    </p>
                                    {imageErrors[index] && (
                                        <button
                                            onClick={() => {
                                                setImageErrors(prev => ({ ...prev, [index]: false }));
                                                // Force reload image
                                                const img = document.querySelector(`img[alt*="${index + 1}"]`);
                                                if (img) {
                                                    img.src = photo.url + '?t=' + Date.now();
                                                }
                                            }}
                                            className="text-xs text-blue-600 hover:text-blue-800 mt-1"
                                        >
                                            Coba lagi
                                        </button>
                                    )}
                                </div>
                            </div>
                        ))}
                    </div>
                ) : (
                    <div className="bg-white rounded-lg shadow-md p-12 text-center">
                        <h3 className="text-xl font-semibold text-gray-700">Belum Ada Foto</h3>
                        <p className="text-gray-500 mt-2">Tidak ada foto yang tersimpan untuk mahasiswa ini.</p>
                        <button
                            onClick={() => navigate(`/admin/face-scan/${mahasiswaId}`)}
                            className="mt-6 px-5 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                        >
                            Mulai Scan Wajah
                        </button>
                    </div>
                )}
            </div>
        </div>
    );
};

export default FotoScan;