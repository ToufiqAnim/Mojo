import { useState } from 'react';
import { useAsyncData } from '@/hooks/useAsyncData';
import { userApi } from '@/api/userApi';
import Pagination from '@/components/common/Pagination';
import LoadingSpinner from '@/components/common/LoadingSpinner';
import SEO from '@/components/common/SEO';
import { formatDate } from '@/utils/formatDate';
import { Search, Users, Shield, User } from 'lucide-react';
import { useDebounce } from '@/hooks/useDebounce';

const CustomerListPage = () => {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 400);

  // A new search starts again from page 1 (adjusting state while rendering, not in an effect)
  const [searchedFor, setSearchedFor] = useState(debouncedSearch);
  if (searchedFor !== debouncedSearch) {
    setSearchedFor(debouncedSearch);
    setPage(1);
  }

  const { data, loading } = useAsyncData(async () => {
    // Only buyers belong on this page; admins are not customers
    const params = { page, limit: 20, role: 'customer' };
    if (debouncedSearch) params.search = debouncedSearch;
    const res = await userApi.getAll(params);
    return { users: res.users || res.data?.users || [], pagination: res.pagination || {} };
  }, [page, debouncedSearch]);
  const users = data?.users || [];
  const pagination = data?.pagination || {};

  return (
    <>
      <SEO title="Admin — Customers" />

      <h1 className="text-2xl font-display font-bold text-mojo-gray-900 mb-6">Customers</h1>

      <div className="relative max-w-sm mb-6">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-mojo-gray-400" />
        <input
          type="text"
          placeholder="Search by name or email..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full pl-10 pr-4 py-2.5 rounded-lg border border-mojo-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-mojo-red/30 bg-white"
        />
      </div>

      {loading ? (
        <LoadingSpinner />
      ) : users.length === 0 ? (
        <div className="bg-white rounded-xl border border-mojo-gray-100 p-8 text-center">
          <Users className="w-10 h-10 text-mojo-gray-300 mx-auto mb-3" />
          <p className="text-sm text-mojo-gray-500">No customers found.</p>
        </div>
      ) : (
        <>
          <div className="bg-white rounded-xl border border-mojo-gray-100 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-mojo-gray-50 border-b border-mojo-gray-100">
                  <tr>
                    <th className="text-left px-4 py-3 font-medium text-mojo-gray-600">Customer</th>
                    <th className="text-left px-4 py-3 font-medium text-mojo-gray-600 hidden sm:table-cell">Email</th>
                    <th className="text-center px-4 py-3 font-medium text-mojo-gray-600">Role</th>
                    <th className="text-left px-4 py-3 font-medium text-mojo-gray-600 hidden md:table-cell">Provider</th>
                    <th className="text-left px-4 py-3 font-medium text-mojo-gray-600 hidden lg:table-cell">Joined</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-mojo-gray-100">
                  {users.map((u) => (
                    <tr key={u._id} className="hover:bg-mojo-gray-50/50 transition-colors">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full bg-mojo-red/10 flex items-center justify-center shrink-0">
                            <span className="text-xs font-bold text-mojo-red">{u.name?.charAt(0)?.toUpperCase()}</span>
                          </div>
                          <span className="font-medium text-mojo-gray-800">{u.name}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-mojo-gray-600 hidden sm:table-cell">{u.email}</td>
                      <td className="px-4 py-3 text-center">
                        <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium ${
                          u.role === 'admin' ? 'bg-purple-100 text-purple-700' : 'bg-mojo-gray-100 text-mojo-gray-600'
                        }`}>
                          {u.role === 'admin' ? <Shield className="w-3 h-3" /> : <User className="w-3 h-3" />}
                          {u.role}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-mojo-gray-500 capitalize hidden md:table-cell">{u.authProvider || 'local'}</td>
                      <td className="px-4 py-3 text-mojo-gray-500 hidden lg:table-cell">{formatDate(u.createdAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
          <Pagination page={pagination.page} pages={pagination.pages} onPageChange={setPage} />
        </>
      )}
    </>
  );
};

export default CustomerListPage;
