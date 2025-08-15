import { useEffect, useState } from 'react';
import { supabase } from '../../supabaseClient';
import Error from '../utility/Error';
import LoadingSpinner from '../utility/LoadingSpinner';

const ITEMS_PER_PAGE = 10;

const CertificatesTable = () => {
  const [certificates, setCertificates] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);

  useEffect(() => {
    const fetchCertificates = async () => {
      setIsLoading(true);
      try {
        const { data, error, count } = await supabase
          .from('certificates')
          .select('*', { count: 'exact' })
          .range(page * ITEMS_PER_PAGE, (page + 1) * ITEMS_PER_PAGE - 1);

        if (error) throw error;

        setCertificates(data);
        setTotalPages(Math.ceil(count / ITEMS_PER_PAGE));
      } catch (err) {
        setError(err.message);
      } finally {
        setIsLoading(false);
      }
    };
    fetchCertificates();
  }, [page]);

  const togglePaidStatus = async (id, currentStatus) => {
    const { error } = await supabase
      .from('certificates')
      .update({ paid: !currentStatus })
      .eq('id', id);

    if (error) {
      console.error('Error updating paid status:', error);
    } else {
      setCertificates(certificates.map(cert => 
        cert.id === id ? { ...cert, paid: !currentStatus } : cert
      ));
    }
  };

  if (isLoading) return <LoadingSpinner />;
  if (error) return <Error message={error} />;

  return (
    <div className="min-h-screen bg-black-primary text-cream p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center mb-6">
            <div className="p-3 rounded-xl bg-blue-500/20 mr-4">
              <svg className="w-6 h-6 text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
            </div>
            <div>
              <h1 className="text-4xl font-bold text-white mb-2">Certificates Management</h1>
              <p className="text-lg text-gray-light">Manage and track game certificates and rewards</p>
            </div>
          </div>
        </div>

        {/* Stats Card */}
        <div className="bg-black-secondary rounded-xl border border-gray-dark p-6 mb-8">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="text-center">
              <div className="text-3xl font-bold text-blue-400 mb-2">{certificates.length}</div>
              <div className="text-sm text-gray-light">Total Certificates</div>
            </div>
            <div className="text-center">
              <div className="text-3xl font-bold text-green-400 mb-2">
                {certificates.filter(cert => cert.paid).length}
              </div>
              <div className="text-sm text-gray-light">Paid Out</div>
            </div>
            <div className="text-center">
              <div className="text-3xl font-bold text-yellow-400 mb-2">
                {certificates.filter(cert => !cert.paid).length}
              </div>
              <div className="text-sm text-gray-light">Pending Payment</div>
            </div>
          </div>
        </div>

        {/* Certificates Table */}
        <div className="bg-black-secondary rounded-xl border border-gray-dark overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-dark">
              <thead className="bg-gray-dark/30">
                <tr>
                  <th className="px-6 py-4 text-left text-xs font-medium text-gray-light uppercase tracking-wider">
                    Player
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-medium text-gray-light uppercase tracking-wider">
                    Score
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-medium text-gray-light uppercase tracking-wider">
                    Game Type
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-medium text-gray-light uppercase tracking-wider">
                    Rewarded By
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-medium text-gray-light uppercase tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="bg-black-secondary divide-y divide-gray-dark">
                {certificates.map(cert => (
                  <tr key={cert.id} className="hover:bg-gray-dark/20 transition-colors">
                    <td className="px-6 py-4 text-sm text-white font-medium whitespace-nowrap">
                      {cert.playerName}
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-light">
                      <span className="px-3 py-1 bg-blue-500/20 text-blue-400 rounded-full text-sm border border-blue-500/30">
                        {cert.score}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-light">
                      {cert.gameType}
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-light">
                      Cafe Owner Name
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <button 
                        onClick={() => togglePaidStatus(cert.id, cert.paid)}
                        className={`px-4 py-2 rounded-lg text-sm font-medium transition-all duration-300 ${
                          cert.paid 
                            ? 'bg-red-500/20 hover:bg-red-500/30 text-red-400 border border-red-500/30 hover:border-red-500/50' 
                            : 'bg-green-500/20 hover:bg-green-500/30 text-green-400 border border-green-500/30 hover:border-green-500/50'
                        }`}
                      >
                        {cert.paid ? 'Mark Unpaid' : 'Mark Paid'}
                      </button>
                    </td>
                  </tr>
                ))}
                {certificates.length === 0 && (
                  <tr>
                    <td colSpan={6} className="px-6 py-6 text-center text-gray-light">
                      No certificates found
                    </td>
                  </tr>
                )}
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
              disabled={page >= totalPages - 1}
              className="px-3 py-2 bg-black-secondary border border-gray-dark rounded-lg text-gray-light hover:text-white hover:border-gray-medium disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-300"
            >
              Next
            </button>
          </div>
        </div>
      )}

      {certificates.length === 0 && (
        <div className="text-center py-12">
          <div className="p-4 rounded-full bg-gray-dark/50 mx-auto mb-4 w-16 h-16 flex items-center justify-center">
            <svg className="w-8 h-8 text-gray-light" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
          </div>
          <p className="text-gray-light text-lg">No certificates found</p>
          <p className="text-gray-medium">Certificates will appear here once games are completed</p>
        </div>
      )}
      </div>
    </div>
  );
};

export default CertificatesTable;
