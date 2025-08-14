import { useEffect, useState } from 'react';
import { FaCalendarAlt, FaCheckCircle, FaTimesCircle, FaTrophy } from 'react-icons/fa';
import { useAuthStore } from '../../stores/authStore';

const ITEMS_PER_PAGE = 10;

const WinnerList = () => {
    const [certificates, setCertificates] = useState([]);
    const [error, setError] = useState(null);
    const [page, setPage] = useState(0);

    useEffect(() => {
        fetchCertificates();
    }, []);

    const fetchCertificates = async () => {
        try {
            const token = useAuthStore.getState().session?.access_token;
            if (!token) {
                setError('Authentication required to fetch winners.');
                return;
            }

            const response = await fetch('/api/winners', {
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json',
                },
            });

            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(errorData.error || 'Failed to fetch winners from backend.');
            }

            const data = await response.json();
            setCertificates(data);
        } catch (error) {
            setError('Error fetching certificates: ' + error.message);
        }
    };

    const formatBoolean = (value) => {
        return value ? (
            <span className="inline-flex items-center px-2 py-1 bg-green-500/20 text-green-400 rounded-full text-xs border border-green-500/30">
                <FaCheckCircle className="w-3 h-3 mr-1" />
                Yes
            </span>
        ) : (
            <span className="inline-flex items-center px-2 py-1 bg-red-500/20 text-red-400 rounded-full text-xs border border-red-500/30">
                <FaTimesCircle className="w-3 h-3 mr-1" />
                No
            </span>
        );
    };

    const totalPages = Math.ceil(certificates.length / ITEMS_PER_PAGE);
    const paginatedCertificates = certificates.slice(page * ITEMS_PER_PAGE, (page + 1) * ITEMS_PER_PAGE);

    return (
        <div className="min-h-screen bg-black-primary text-cream p-6">
            <div className="max-w-7xl mx-auto">
                {/* Header */}
                <div className="mb-8">
                    <div className="flex items-center mb-6">
                        <div className="p-3 rounded-xl bg-yellow-500/20 mr-4">
                            <FaTrophy className="text-2xl text-yellow-400" />
                        </div>
                        <div>
                            <h1 className="text-4xl font-bold text-white mb-2">Winner Certificates</h1>
                            <p className="text-lg text-gray-light">Track and manage game winners and their prizes</p>
                        </div>
                    </div>
                </div>

                {/* Stats Card */}
                <div className="bg-black-secondary rounded-xl border border-gray-dark p-6 mb-8">
                    <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                        <div className="text-center">
                            <div className="text-3xl font-bold text-yellow-400 mb-2">{certificates.length}</div>
                            <div className="text-sm text-gray-light">Total Winners</div>
                        </div>
                        <div className="text-center">
                            <div className="text-3xl font-bold text-green-400 mb-2">
                                {certificates.filter(cert => cert.hasWonCoffee).length}
                            </div>
                            <div className="text-sm text-gray-light">Coffee Winners</div>
                        </div>
                        <div className="text-center">
                            <div className="text-3xl font-bold text-purple-400 mb-2">
                                {certificates.filter(cert => cert.hasWonPrize).length}
                            </div>
                            <div className="text-sm text-gray-light">Prize Winners</div>
                        </div>
                        <div className="text-center">
                            <div className="text-3xl font-bold text-blue-400 mb-2">
                                {certificates.filter(cert => cert.paid).length}
                            </div>
                            <div className="text-sm text-gray-light">Paid Out</div>
                        </div>
                    </div>
                </div>
                
                {error && (
                    <div className="mb-6 p-4 bg-red-500/20 text-red-400 rounded-xl border border-red-500/30">
                        <div className="flex items-center">
                            <FaTimesCircle className="w-5 h-5 mr-2" />
                            {error}
                        </div>
                    </div>
                )}

                {/* Winners Table */}
                <div className="bg-black-secondary rounded-xl border border-gray-dark overflow-hidden">
                    <div className="overflow-x-auto">
                        <table className="min-w-full divide-y divide-gray-dark">
                            <thead className="bg-gray-dark/30">
                                <tr>
                                    <th className="px-6 py-4 text-left text-xs font-medium text-gray-light uppercase tracking-wider">Player Name</th>
                                    <th className="px-6 py-4 text-left text-xs font-medium text-gray-light uppercase tracking-wider">Game Type</th>
                                    <th className="px-6 py-4 text-left text-xs font-medium text-gray-light uppercase tracking-wider">Score</th>
                                    <th className="px-6 py-4 text-left text-xs font-medium text-gray-light uppercase tracking-wider">Coffee Won</th>
                                    <th className="px-6 py-4 text-left text-xs font-medium text-gray-light uppercase tracking-wider">Prize Won</th>
                                    <th className="px-6 py-4 text-left text-xs font-medium text-gray-light uppercase tracking-wider">Paid</th>
                                    <th className="px-6 py-4 text-left text-xs font-medium text-gray-light uppercase tracking-wider">Date</th>
                                </tr>
                            </thead>
                            <tbody className="bg-black-secondary divide-y divide-gray-dark">
                                {paginatedCertificates.map(cert => (
                                    <tr key={cert.id} className="hover:bg-gray-dark/20 transition-colors">
                                        <td className="px-6 py-4 whitespace-nowrap">
                                            <div className="flex items-center">
                                                <div className="w-8 h-8 rounded-full bg-yellow-500/20 flex items-center justify-center mr-3">
                                                    <FaTrophy className="text-yellow-400 w-4 h-4" />
                                                </div>
                                                <div className="font-medium text-white">{cert.playerName}</div>
                                            </div>
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap text-gray-light">{cert.gameType}</td>
                                        <td className="px-6 py-4 whitespace-nowrap">
                                            <span className="px-3 py-1 bg-blue-500/20 text-blue-400 rounded-full text-sm border border-blue-500/30">
                                                {cert.score}
                                            </span>
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap">
                                            {formatBoolean(cert.hasWonCoffee)}
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap">
                                            {formatBoolean(cert.hasWonPrize)}
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap">
                                            {formatBoolean(cert.paid)}
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap text-gray-light">
                                            <div className="flex items-center">
                                                <FaCalendarAlt className="w-4 h-4 mr-2 text-gray-medium" />
                                                {new Date(cert.created_at).toLocaleDateString('en-GB', {
                                                    day: '2-digit',
                                                    month: 'short',
                                                    year: 'numeric'
                                                })}
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>

                {/* Pagination */}
                {totalPages > 1 && (
                    <div className="mt-6 flex justify-center">
                        <div className="flex items-center space-x-2">
                            <button
                                onClick={() => setPage(Math.max(0, page - 1))}
                                disabled={page === 0}
                                className="px-3 py-2 bg-black-secondary border border-gray-dark rounded-lg text-gray-light hover:text-white hover:border-gray-medium disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-300"
                            >
                                Previous
                            </button>
                            
                            <span className="px-3 py-2 text-gray-light">
                                Page {page + 1} of {totalPages}
                            </span>
                            
                            <button
                                onClick={() => setPage(Math.min(totalPages - 1, page + 1))}
                                disabled={page === totalPages - 1}
                                className="px-3 py-2 bg-black-secondary border border-gray-dark rounded-lg text-gray-light hover:text-white hover:border-gray-medium disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-300"
                            >
                                Next
                            </button>
                        </div>
                    </div>
                )}

                {certificates.length === 0 && !error && (
                    <div className="text-center py-12">
                        <div className="p-4 rounded-full bg-gray-dark/50 mx-auto mb-4 w-16 h-16 flex items-center justify-center">
                            <FaTrophy className="text-2xl text-gray-light" />
                        </div>
                        <p className="text-gray-light text-lg">No winners found</p>
                        <p className="text-gray-medium">Winners will appear here once games are completed</p>
                    </div>
                )}
            </div>
        </div>
    );
};

export default WinnerList;
